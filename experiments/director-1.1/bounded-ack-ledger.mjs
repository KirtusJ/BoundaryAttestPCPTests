// Experimental relying-party resource policy. Not a change to signature or receipt validity.
// New database or explicitly migrated data only; legacy import is a trusted local decision.
import { createHash, createPublicKey } from 'node:crypto';
import { AckLedger } from './ack-ledger.mjs';
import { jcsCanonicalBytes } from '../../dist/src/jcs.js';
import { verifyInteropV02Receipt } from '../../dist/src/interopV02.js';
import { executorReceiptDigest, validateGrantexExecutorReceipt, validateExecutorAcknowledgmentReceipt } from '../../dist/examples/grantex-external-executor-v0.1/run.js';
const digest = v => createHash('sha256').update(jcsCanonicalBytes(v)).digest('hex');
const nonempty = v => typeof v === 'string' && v.length > 0;
function identity(ns, ex) {
  if (![ns, ex?.generation, ex?.attempt_id].every(nonempty)) throw new TypeError('explicit full identity required');
  return [ns, ex.generation, ex.attempt_id];
}
export const LIMITS = Object.freeze({ receiptBytes:16384, observations:8, canonicalEnvelopes:1, legacyEnvelopes:2, acknowledgments:8 });
const POLICY = 'd11-bounded-admission-v1';
const reject = reason => ({accepted:false,reason});
function canonicalSignature(value) {
  if (typeof value !== 'string') return false;
  const bytes = Buffer.from(value, 'base64');
  return bytes.length === 64 && bytes.toString('base64') === value;
}
function ingress(receiptText, legacyImport) {
  if (typeof receiptText !== 'string') return reject('invalid_receipt_text');
  if (Buffer.byteLength(receiptText,'utf8') > LIMITS.receiptBytes) return reject('receipt_byte_limit');
  let r; try { r = JSON.parse(receiptText); } catch { return reject('invalid_json'); }
  if (!r || typeof r !== 'object' || Array.isArray(r) || typeof r.signature !== 'string') return reject('invalid_receipt');
  if (!canonicalSignature(r.signature) && legacyImport !== true) return reject('noncanonical_signature_encoding');
  return null;
}
export class BoundedAckLedger extends AckLedger {
  constructor(path) {
    super(path);
    try {
      this.db.exec('BEGIN IMMEDIATE');
      this.db.exec(`CREATE TABLE IF NOT EXISTS admission_policy (id TEXT PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS capacity_holds (
          ns TEXT NOT NULL, generation TEXT NOT NULL, attempt TEXT NOT NULL,
          reason TEXT NOT NULL, first_claim_digest TEXT NOT NULL, first_envelope_digest TEXT NOT NULL,
          PRIMARY KEY(ns,generation,attempt,reason),
          FOREIGN KEY(ns,generation,attempt) REFERENCES attempts(ns,generation,attempt));`);
      const rows=this.db.prepare('SELECT id FROM admission_policy').all();
      if (rows.length===0) {
        if (this.db.prepare('SELECT 1 FROM attempts LIMIT 1').get()) throw new Error('explicit bounded-policy migration required');
        this.db.prepare('INSERT INTO admission_policy VALUES(?)').run(POLICY);
      } else if (rows.length!==1 || rows[0].id!==POLICY) throw new Error('incompatible admission policy');
      this.db.exec('COMMIT');
    } catch (e) { if(this.db.isTransaction)this.db.exec('ROLLBACK'); this.close(); throw e; }
  }
  register(ns, execution, publicKey, grant, input) {
    if(createPublicKey(publicKey).asymmetricKeyType!=='ed25519')throw new TypeError('Ed25519 expected key required');
    return super.register(ns,execution,publicKey,grant,input);
  }
  tx(fn) {
    this.db.exec('BEGIN IMMEDIATE');
    try { const result=fn(); this.db.exec(result.accepted || result.capacityRecorded ? 'COMMIT':'ROLLBACK'); return result; }
    catch(e){if(this.db.isTransaction)this.db.exec('ROLLBACK');throw e;}
  }
  capacity(id,reason,claimDigest,envelopeDigest) {
    this.db.prepare('INSERT INTO capacity_holds VALUES(?,?,?,?,?,?) ON CONFLICT(ns,generation,attempt,reason) DO NOTHING')
      .run(...id,reason,claimDigest,envelopeDigest);
    return {accepted:false,reason,capacityRecorded:true};
  }
  relianceStatus(ns,execution) {
    const id=identity(ns,execution);
    if(!this.context(id))return null;
    const holds=this.db.prepare('SELECT reason,first_claim_digest,first_envelope_digest FROM capacity_holds WHERE ns=? AND generation=? AND attempt=? ORDER BY reason').all(...id);
    return {state:holds.length?'HOLD_CAPACITY':'UNASSESSED',holds};
  }
  admit(ns, execution, receiptText, expectedOutput, {legacyImport=false}={}) {
    const bad=ingress(receiptText,legacyImport); if(bad)return bad;
    const id=identity(ns,execution);
    return this.tx(()=>{
      const row=this.context(id);
      if (!row) return {accepted:false,reason:'unregistered_attempt'};
      const check=validateGrantexExecutorReceipt(receiptText,row.public_key,{grant:JSON.parse(row.grant_json),input:JSON.parse(row.input_json),execution,output:expectedOutput});
      if (!check.ok) return {accepted:false,reason:check.reason};
      const receipt=JSON.parse(receiptText), claim=receipt.claim, assertion=claim.executor_assertion;
      if (!nonempty(claim.event_id)) return {accepted:false,reason:'invalid_event_id'};
      const key=digest([row.key_id,claim]);
      const envelope=executorReceiptDigest(receipt);
      const exists=this.db.prepare('SELECT 1 FROM observations WHERE ns=? AND generation=? AND attempt=? AND claim_digest=?').get(...id,key);
      if (!exists && this.status(ns,execution).observations>=LIMITS.observations) return this.capacity(id,'observation_capacity',key,envelope);
      const known=this.db.prepare('SELECT 1 FROM envelopes WHERE ns=? AND generation=? AND attempt=? AND envelope_digest=?').get(...id,envelope);
      if(!known) {
        const canonical=canonicalSignature(receipt.signature);
        const sameKind=this.db.prepare('SELECT receipt_text FROM envelopes WHERE ns=? AND generation=? AND attempt=? AND claim_digest=?').all(...id,key)
          .filter(v=>canonicalSignature(JSON.parse(v.receipt_text).signature)===canonical).length;
        if(sameKind >= (canonical?LIMITS.canonicalEnvelopes:LIMITS.legacyEnvelopes)) return this.capacity(id,canonical?'canonical_envelope_capacity':'legacy_envelope_capacity',key,envelope);
      }
      const a=this.db.prepare('INSERT INTO observations VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(ns,generation,attempt,claim_digest) DO NOTHING')
        .run(...id,key,assertion.outcome,assertion.output?.digest??null,claim.event_id,receiptText);
      const b=this.db.prepare('INSERT INTO envelopes VALUES(?,?,?,?,?,?) ON CONFLICT(ns,generation,attempt,envelope_digest) DO NOTHING')
        .run(...id,envelope,key,receiptText);
      return {accepted:true,replay:Number(a.changes)===0,envelopeReplay:Number(b.changes)===0,...this.counts(ns,execution)};
    });
  }
  admitAcknowledgment(ns, execution, receiptText, expectedAcknowledgment, {legacyImport=false}={}) {
    const bad=ingress(receiptText,legacyImport); if(bad)return bad;
    const id=identity(ns,execution);
    return this.tx(()=>{
      const row=this.context(id);
      if (!row) return {accepted:false,reason:'unregistered_attempt'};
      const sig=verifyInteropV02Receipt(receiptText,row.public_key);
      if (!sig.ok) return {accepted:false,reason:sig.reason};
      const receipt=JSON.parse(receiptText), claim=receipt.claim;
      const prior=claim.executor_acknowledgment?.prior_receipt?.digest;
      if (!nonempty(claim.event_id)||typeof prior!=='string'||!/^sha256:[0-9a-f]{64}$/.test(prior)) return {accepted:false,reason:'invalid_acknowledgment_reference'};
      const stored=this.db.prepare('SELECT receipt_text FROM envelopes WHERE ns=? AND generation=? AND attempt=? AND envelope_digest=?').get(...id,prior);
      if (!stored) return {accepted:false,reason:'prior_envelope_not_admitted'};
      const priorReceipt=JSON.parse(stored.receipt_text);
      // Recheck prior against the registered grant/input/attempt; unknown must claim no output.
      const priorCheck=validateGrantexExecutorReceipt(stored.receipt_text,row.public_key,{grant:JSON.parse(row.grant_json),input:JSON.parse(row.input_json),execution});
      if (!priorCheck.ok) return {accepted:false,reason:'invalid_admitted_prior:'+priorCheck.reason};
      const check=validateExecutorAcknowledgmentReceipt(receiptText,row.public_key,{priorReceipt,execution,acknowledgment:expectedAcknowledgment});
      if (!check.ok) return {accepted:false,reason:check.reason};
      const key=digest([row.key_id,claim]);
      const exists=this.db.prepare('SELECT 1 FROM acknowledgments WHERE ns=? AND generation=? AND attempt=? AND claim_digest=?').get(...id,key);
      if(!exists && this.counts(ns,execution).acknowledgments>=LIMITS.acknowledgments)return this.capacity(id,'acknowledgment_capacity',key,executorReceiptDigest(receipt));
      const a=this.db.prepare('INSERT INTO acknowledgments VALUES(?,?,?,?,?,?) ON CONFLICT(ns,generation,attempt,claim_digest) DO NOTHING').run(...id,key,prior,receiptText);
      return {accepted:true,replay:Number(a.changes)===0,...this.counts(ns,execution)};
    });
  }
}
