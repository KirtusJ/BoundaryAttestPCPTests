// Integration experiment: new database or explicitly migrated data only.
// Acknowledgments are evidence, not proof of success or external settlement.
import { createHash } from 'node:crypto';
import { ObservationLedger } from './observation-ledger.mjs';
import { jcsCanonicalBytes } from '../../dist/src/jcs.js';
import { verifyInteropV02Receipt } from '../../dist/src/interopV02.js';
import { executorReceiptDigest, validateGrantexExecutorReceipt, validateExecutorAcknowledgmentReceipt } from '../../dist/examples/grantex-external-executor-v0.1/run.js';
const digest = v => createHash('sha256').update(jcsCanonicalBytes(v)).digest('hex');
const nonempty = v => typeof v === 'string' && v.length > 0;
function identity(ns, ex) {
  if (![ns, ex?.generation, ex?.attempt_id].every(nonempty)) throw new TypeError('explicit full identity required');
  return [ns, ex.generation, ex.attempt_id];
}
export class AckLedger extends ObservationLedger {
  constructor(path) {
    super(path);
    this.db.exec(`CREATE TABLE IF NOT EXISTS envelopes (
      ns TEXT NOT NULL, generation TEXT NOT NULL, attempt TEXT NOT NULL,
      envelope_digest TEXT NOT NULL, claim_digest TEXT NOT NULL, receipt_text TEXT NOT NULL,
      PRIMARY KEY(ns,generation,attempt,envelope_digest),
      FOREIGN KEY(ns,generation,attempt,claim_digest) REFERENCES observations(ns,generation,attempt,claim_digest));
    CREATE TABLE IF NOT EXISTS acknowledgments (
      ns TEXT NOT NULL, generation TEXT NOT NULL, attempt TEXT NOT NULL,
      claim_digest TEXT NOT NULL, prior_digest TEXT NOT NULL, receipt_text TEXT NOT NULL,
      PRIMARY KEY(ns,generation,attempt,claim_digest),
      FOREIGN KEY(ns,generation,attempt,prior_digest) REFERENCES envelopes(ns,generation,attempt,envelope_digest));`);
    // Refuse silent upgrade of a cycle-02 database missing envelope linkage.
    if (this.db.prepare(`SELECT 1 FROM observations o WHERE NOT EXISTS (
      SELECT 1 FROM envelopes e WHERE e.ns=o.ns AND e.generation=o.generation AND e.attempt=o.attempt AND e.claim_digest=o.claim_digest) LIMIT 1`).get()) {
      this.close(); throw new Error('explicit envelope migration required');
    }
  }
  tx(fn) {
    this.db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); this.db.exec(result.accepted ? 'COMMIT' : 'ROLLBACK'); return result; }
    catch (error) { if (this.db.isTransaction) this.db.exec('ROLLBACK'); throw error; }
  }
  context(id) { return this.db.prepare('SELECT * FROM attempts WHERE ns=? AND generation=? AND attempt=?').get(...id); }
  counts(ns, execution) {
    const id=identity(ns,execution);
    const where=' WHERE ns=? AND generation=? AND attempt=?';
    return { ...this.status(ns,execution),
      envelopes:this.db.prepare('SELECT COUNT(*) n FROM envelopes'+where).get(...id).n,
      acknowledgments:this.db.prepare('SELECT COUNT(*) n FROM acknowledgments'+where).get(...id).n };
  }
  admit(ns, execution, receiptText, expectedOutput) {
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
      const a=this.db.prepare('INSERT INTO observations VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(ns,generation,attempt,claim_digest) DO NOTHING')
        .run(...id,key,assertion.outcome,assertion.output?.digest??null,claim.event_id,receiptText);
      const b=this.db.prepare('INSERT INTO envelopes VALUES(?,?,?,?,?,?) ON CONFLICT(ns,generation,attempt,envelope_digest) DO NOTHING')
        .run(...id,envelope,key,receiptText);
      return {accepted:true,replay:Number(a.changes)===0,envelopeReplay:Number(b.changes)===0,...this.counts(ns,execution)};
    });
  }
  admitAcknowledgment(ns, execution, receiptText, expectedAcknowledgment) {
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
      const a=this.db.prepare('INSERT INTO acknowledgments VALUES(?,?,?,?,?,?) ON CONFLICT(ns,generation,attempt,claim_digest) DO NOTHING').run(...id,key,prior,receiptText);
      return {accepted:true,replay:Number(a.changes)===0,...this.counts(ns,execution)};
    });
  }
}
