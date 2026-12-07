// Synthetic relying-party review-note gate: never grants execution authority.
// Requires trusted local registration, expected artifact provenance and exclusive API use.
import { createHash } from 'node:crypto';
import { BoundedAckLedger } from './bounded-ack-ledger.mjs';
import { jcsCanonicalBytes } from '../../dist/src/jcs.js';
import { validateGrantexExecutorReceipt } from '../../dist/examples/grantex-external-executor-v0.1/run.js';
const POLICY='d11-reported-output-review-v1';
export const NOTE_LIMIT=4;
const digest=v=>'sha256:'+createHash('sha256').update(jcsCanonicalBytes(v)).digest('hex');
const validId=x=>typeof x==='string'&&x.length>0;
const isRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const idFor=(ns,e)=>{
  if(![ns,e?.generation,e?.attempt_id].every(validId))throw new TypeError('explicit registered identity required');
  return [ns,e.generation,e.attempt_id];
};
const where=' WHERE ns=? AND generation=? AND attempt=?';
export class RelianceNoteGate {
  #ledger;
  constructor(path){
    this.#ledger=new BoundedAckLedger(path);
    try{this.#ledger.db.exec(`CREATE TABLE IF NOT EXISTS reliance_notes (
      ns TEXT NOT NULL, generation TEXT NOT NULL, attempt TEXT NOT NULL,
      basis TEXT NOT NULL, policy TEXT NOT NULL, output_digest TEXT NOT NULL,
      PRIMARY KEY(ns,generation,attempt,basis),
      FOREIGN KEY(ns,generation,attempt) REFERENCES attempts(ns,generation,attempt))`);}
    catch(e){this.close();throw e;}
  }
  close(){this.#ledger.close();}
  register(...args){return this.#ledger.register(...args);}
  admit(...args){return this.#ledger.admit(...args);}
  admitAcknowledgment(...args){return this.#ledger.admitAcknowledgment(...args);}
  // Same transaction/connection protects current read and local note write.
  #tx(fn){const db=this.#ledger.db;db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e;}}
  #review(ns,execution,expectedOutput){
    const id=idFor(ns,execution),db=this.#ledger.db;
    const context=this.#ledger.context(id);
    if(!context)return {state:'HOLD_UNREGISTERED',basis:null};
    const observations=db.prepare('SELECT claim_digest,outcome,output_digest,event_id,receipt_text FROM observations'+where+' ORDER BY claim_digest').all(...id).map(r=>({...r}));
    const envelopes=db.prepare('SELECT envelope_digest,claim_digest,receipt_text FROM envelopes'+where+' ORDER BY envelope_digest').all(...id).map(r=>({...r}));
    const acknowledgments=db.prepare('SELECT claim_digest,prior_digest,receipt_text FROM acknowledgments'+where+' ORDER BY claim_digest').all(...id).map(r=>({...r}));
    const holds=this.#ledger.relianceStatus(ns,execution).holds.map(r=>({...r}));
    const projection=this.#ledger.status(ns,execution).state;
    let outputDigest=null;
    try{if(isRecord(expectedOutput))outputDigest=digest(expectedOutput);}catch{/* invalid artifact */}
    // Commit exact current admitted evidence, registered context and requested artifact.
    // Receipt texts are retained DB texts, not a claim about original transport bytes.
    const basis=digest({policy:POLICY,admissionPolicy:db.prepare('SELECT id FROM admission_policy ORDER BY id').all().map(r=>r.id),identity:id,context:{...context},observations,envelopes,acknowledgments,holds,outputDigest});
    const result={basis,outputDigest,projection};
    if(holds.length)return {...result,state:'HOLD_CAPACITY'};
    if(projection==='DISPUTED')return {...result,state:'HOLD_DISPUTED'};
    if(projection==='UNKNOWN')return {...result,state:'HOLD_UNKNOWN'};
    if(projection!=='REPORTED_SUCCEEDED')return {...result,state:'HOLD_NOT_REPORTED_SUCCEEDED'};
    if(outputDigest===null)return {...result,state:'HOLD_EXPECTED_ARTIFACT'};
    const expected={grant:JSON.parse(context.grant_json),input:JSON.parse(context.input_json),execution,output:expectedOutput};
    for(const o of observations){
      const check=validateGrantexExecutorReceipt(o.receipt_text,context.public_key,expected);
      if(!check.ok)return {...result,state:'HOLD_RECHECK',reason:check.reason};
      const c=JSON.parse(o.receipt_text).claim;
      if(o.claim_digest!==digest([context.key_id,c]).slice(7)||o.outcome!==c.executor_assertion.outcome||o.output_digest!==(c.executor_assertion.output?.digest??null)||o.event_id!==c.event_id)return {...result,state:'HOLD_RECHECK',reason:'stored_projection_mismatch'};
      if(o.outcome==='succeeded'&&o.output_digest!==outputDigest)return {...result,state:'HOLD_RECHECK',reason:'output_digest_mismatch'};
    }
    return {...result,state:'SUPPORTED_REPORTED_OUTPUT'};
  }
  review(ns,execution,expectedOutput){return this.#tx(()=>this.#review(ns,execution,expectedOutput));}
  record(ns,execution,expectedOutput,expectedBasis){
    return this.#tx(()=>{
      const current=this.#review(ns,execution,expectedOutput);
      if(typeof expectedBasis!=='string'||current.basis!==expectedBasis)return {recorded:false,reason:'stale_or_missing_basis',current};
      if(current.state!=='SUPPORTED_REPORTED_OUTPUT')return {recorded:false,reason:current.state,current};
      const db=this.#ledger.db,id=idFor(ns,execution);
      if(db.prepare('SELECT 1 FROM reliance_notes'+where+' AND basis=?').get(...id,current.basis))return {recorded:true,replay:true,current};
      if(db.prepare('SELECT COUNT(*) n FROM reliance_notes'+where).get(...id).n>=NOTE_LIMIT)return {recorded:false,reason:'review_note_capacity',current};
      db.prepare('INSERT INTO reliance_notes VALUES(?,?,?,?,?,?)').run(...id,current.basis,POLICY,current.outputDigest);
      return {recorded:true,replay:false,current};
    });
  }
  readback(ns,execution,expectedOutput,basis){
    return this.#tx(()=>{
      const id=idFor(ns,execution),db=this.#ledger.db;
      const row=db.prepare('SELECT basis,policy,output_digest FROM reliance_notes'+where+' AND basis=?').get(...id,basis);
      if(!row)return null;
      const current=this.#review(ns,execution,expectedOutput);
      return {historical:{...row},current,applicable:current.basis===basis&&current.state==='SUPPORTED_REPORTED_OUTPUT'};
    });
  }
}
