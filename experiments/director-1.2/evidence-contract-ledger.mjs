// Experimental API and signed-clock policy on top of the pinned bounded ledger.
// No migration, authorization, independent-clock or external-effect guarantee.
import { BoundedAckLedger } from '../director-1.1/bounded-ack-ledger.mjs';
import { jcsCanonicalBytes } from '../../dist/src/jcs.js';
import { verifyInteropV02Receipt } from '../../dist/src/interopV02.js';
import { validateGrantexExecutorReceipt, validateExecutorAcknowledgmentReceipt } from '../../dist/examples/grantex-external-executor-v0.1/run.js';
export const CONTRACT = 'd12-artifact-clock-contract-v1';
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const reject=(reason,disposition)=>({accepted:false,reason,disposition});
function artifact(value,kind){
  if(value===undefined)return reject('expected_'+kind+'_unavailable','HOLD_DEPENDENCY');
  if(!record(value))return reject('invalid_expected_'+kind,'INVALID_EXPECTATION');
  try{jcsCanonicalBytes(value);}catch{return reject('invalid_expected_'+kind,'INVALID_EXPECTATION');}
  return null;
}
function clock(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value))return null;
  const t=Date.parse(value);
  return Number.isFinite(t)&&new Date(t).toISOString()===value?t:null;
}
// Chosen policy: prior timestamp = prior record time, observed_at = acknowledgment
// observation time, top-level acknowledgment timestamp = acknowledgment record time.
// These are signer assertions, not established wall-clock facts.
export function checkAcknowledgmentClock(prior,claim){
  const p=clock(prior?.timestamp),o=clock(claim?.executor_acknowledgment?.acknowledgment?.observed_at),r=clock(claim?.timestamp);
  if([p,o,r].includes(null))return reject('noncanonical_or_invalid_asserted_timestamp','HOLD_CLOCK_POLICY');
  if(p>o||o>r)return reject('inconsistent_asserted_chronology','HOLD_CLOCK_POLICY');
  return null;
}
export class EvidenceContractLedger extends BoundedAckLedger {
  #guard=null;
  // The pinned parent calls this.tx after ingress/identity validation, then performs
  // its contextual checks and write in fn. Add policy inside that same transaction.
  // Synchronous, exclusive use is stipulated; this is not a host-enforced fence.
  tx(fn){const guard=this.#guard;return super.tx(()=>guard?.()??fn());}
  #withGuard(guard,invoke){
    if(this.#guard!==null)throw new Error('nested admission not supported');
    this.#guard=guard;try{return invoke();}finally{this.#guard=null;}
  }
  #authenticated(ns,ex,text){
    const id=[ns,ex.generation,ex.attempt_id],row=this.context(id);
    if(!row||!verifyInteropV02Receipt(text,row.public_key).ok)return null;
    return {id,row,receipt:JSON.parse(text)};
  }
  admit(ns,ex,text,expectedOutput,options){
    return this.#withGuard(()=>{
      const a=this.#authenticated(ns,ex,text);if(!a)return null;
      const c=a.receipt.claim,assertion=c.executor_assertion;
      if(!record(assertion)||c.action_type!=='grantex.external_executor_action'||c.receipt_role!=='server_attested'||assertion.profile!=='boundaryattest.grantex-executor.v0.1')return null;
      const needs=assertion.outcome==='succeeded'||(assertion.outcome==='failed'&&Object.hasOwn(assertion,'output'));
      // A dependency hold does not assert that all other receipt fields are valid.
      return needs?artifact(expectedOutput,'output'):null;
    },()=>super.admit(ns,ex,text,expectedOutput,options));
  }
  admitAcknowledgment(ns,ex,text,expectedAcknowledgment,options){
    return this.#withGuard(()=>{
      const a=this.#authenticated(ns,ex,text);if(!a)return null;
      const c=a.receipt.claim,claim=c.executor_acknowledgment;
      if(c.action_type!=='grantex.external_executor_acknowledgment'||c.receipt_role!=='server_attested'||claim?.profile!=='boundaryattest.grantex-executor-ack.v0.1')return null;
      const prior=claim?.prior_receipt?.digest;
      if(typeof prior!=='string'||!/^sha256:[0-9a-f]{64}$/.test(prior))return null;
      const stored=this.db.prepare('SELECT receipt_text FROM envelopes WHERE ns=? AND generation=? AND attempt=? AND envelope_digest=?').get(...a.id,prior);
      if(!stored)return null; // Parent preserves missing-prior result.
      const {row}=a,priorReceipt=JSON.parse(stored.receipt_text);
      if(!validateGrantexExecutorReceipt(stored.receipt_text,row.public_key,{grant:JSON.parse(row.grant_json),input:JSON.parse(row.input_json),execution:ex}).ok)return null;
      const unavailable=artifact(expectedAcknowledgment,'acknowledgment');if(unavailable)return unavailable;
      // Only assess chronology after successful fixture linkage and artifact match.
      const check=validateExecutorAcknowledgmentReceipt(text,row.public_key,{priorReceipt,execution:ex,acknowledgment:expectedAcknowledgment});
      return check.ok?checkAcknowledgmentClock(priorReceipt.claim,c):null;
    },()=>super.admitAcknowledgment(ns,ex,text,expectedAcknowledgment,options));
  }
}
