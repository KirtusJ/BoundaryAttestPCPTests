import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { AckLedger } from './ack-ledger.mjs';
import { ObservationLedger } from './observation-ledger.mjs';
import { createExecutorClaim, createExecutorReceipt, createAcknowledgmentClaim, syntheticGrant, syntheticInput, syntheticExecution, syntheticAcknowledgment, syntheticOutput, executorReceiptDigest } from '../../dist/examples/grantex-external-executor-v0.1/run.js';
const keys=generateKeyPairSync('ed25519',{privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const grant=syntheticGrant(),input=syntheticInput(),A=syntheticExecution('A','g1'),B=syntheticExecution('B','g1'),ack=syntheticAcknowledgment();
const sign=c=>createExecutorReceipt(c,keys.privateKey,keys.publicKey);
const unknown=(execution=A,overrides={})=>sign(createExecutorClaim({grant,input,execution,outcome:'unknown',...overrides}));
const ackClaim=(priorReceipt,execution=A,acknowledgment=ack)=>createAcknowledgmentClaim({priorReceipt,execution,acknowledgment});
const ackReceipt=(...args)=>sign(ackClaim(...args));
const txt=JSON.stringify;
function withDb(fn,Class=AckLedger) {
  const dir=mkdtempSync(join(tmpdir(),'d11-ack-'));const path=join(dir,'evidence.sqlite');
  const db=new Class(path);
  try {db.register('local',A,keys.publicKey,grant,input);db.register('local',B,keys.publicKey,grant,input);fn(db,path);}
  finally {db.close();rmSync(dir,{recursive:true,force:true});}
}
const admit=(db,p)=>db.admit('local',A,txt(p));
const admitAck=(db,a,expected=ack,execution=A)=>db.admitAcknowledgment('local',execution,txt(a),expected);
const counts=(observations=0,envelopes=0,acknowledgments=0,state='UNKNOWN')=>({state,observations,envelopes,acknowledgments});
test('out-of-order acknowledgment is not admitted until exact prior envelope arrives; ack does not settle outcome',()=>withDb(db=>{
  const p=unknown(),a=ackReceipt(p);
  assert.deepEqual(admitAck(db,a),{accepted:false,reason:'prior_envelope_not_admitted'});
  assert.deepEqual(db.counts('local',A),counts());
  assert.deepEqual(admit(db,p),{accepted:true,replay:false,envelopeReplay:false,...counts(1,1)});
  assert.deepEqual(admitAck(db,a),{accepted:true,replay:false,...counts(1,1,1)});
  assert.deepEqual(admitAck(db,a),{accepted:true,replay:true,...counts(1,1,1)});
}));
test('canonical signed-claim replay preserves separately referenced envelope aliases',()=>withDb(db=>{
  const p=unknown(),alias=structuredClone(p);alias.signature+='\n';
  assert.notEqual(executorReceiptDigest(p),executorReceiptDigest(alias));
  admit(db,p);const a=ackReceipt(alias);
  assert.deepEqual(admitAck(db,a),{accepted:false,reason:'prior_envelope_not_admitted'});
  assert.deepEqual(admit(db,alias),{accepted:true,replay:true,envelopeReplay:false,...counts(1,2)});
  assert.deepEqual(admit(db,alias),{accepted:true,replay:true,envelopeReplay:true,...counts(1,2)});
  assert.deepEqual(admitAck(db,a),{accepted:true,replay:false,...counts(1,2,1)});
  assert.deepEqual(admitAck(db,ackReceipt(p)),{accepted:true,replay:false,...counts(1,2,2)});
}));
test('JSON formatting differences preserve canonical envelope identity',()=>withDb(db=>{
  const p=unknown();admit(db,p);
  assert.deepEqual(db.admit('local',A,JSON.stringify(p,null,2)),{accepted:true,replay:true,envelopeReplay:true,...counts(1,1)});
  assert.deepEqual(admitAck(db,ackReceipt(p)),{accepted:true,replay:false,...counts(1,1,1)});
}));
test('valid signature cannot substitute wrong prior grant or invalid prior profile',()=>withDb(db=>{
  const badGrant=unknown(A,{grant:{...grant,audience:'https://wrong.example'}});
  assert.deepEqual(admit(db,badGrant),{accepted:false,reason:'grant_digest_mismatch'});
  assert.deepEqual(admitAck(db,ackReceipt(badGrant)),{accepted:false,reason:'prior_envelope_not_admitted'});
  const c=unknown().claim;c.executor_assertion.profile='wrong-profile';const wrong=sign(c);
  assert.deepEqual(admit(db,wrong),{accepted:false,reason:'invalid_executor_claim'});
  assert.deepEqual(admitAck(db,ackReceipt(wrong)),{accepted:false,reason:'prior_envelope_not_admitted'});
  assert.deepEqual(db.counts('local',A),counts());
}));
test('acknowledgment cannot use prior admitted under different tuple',()=>withDb(db=>{
  const p=unknown(B);db.admit('local',B,txt(p));
  assert.deepEqual(admitAck(db,ackReceipt(p)),{accepted:false,reason:'prior_envelope_not_admitted'});
  assert.deepEqual(admitAck(db,ackReceipt(p,B),ack,B),{accepted:true,replay:false,...counts(1,1,1)});
}));
test('wrong expected acknowledgment and invalid signature do not persist',()=>withDb(db=>{
  const p=unknown();admit(db,p);const a=ackReceipt(p);
  assert.deepEqual(admitAck(db,a,{...ack,acknowledgment:'different'}),{accepted:false,reason:'acknowledgment_digest_mismatch'});
  a.claim.timestamp='2099-01-01T00:00:00Z';assert.deepEqual(admitAck(db,a),{accepted:false,reason:'invalid_signature'});
  assert.deepEqual(db.counts('local',A),counts(1,1));
}));
test('retained acknowledgment does not overwrite unknown or conflicting known outcome projection',()=>withDb(db=>{
  const p=unknown();admit(db,p);admitAck(db,ackReceipt(p));
  const o=syntheticOutput(),success=sign(createExecutorClaim({grant,input,execution:A,output:o,outcome:'succeeded'}));
  assert.equal(db.admit('local',A,txt(success),o).state,'REPORTED_SUCCEEDED');
  const f={error:'synthetic error'},failure=sign(createExecutorClaim({grant,input,execution:A,output:f,outcome:'failed'}));
  assert.deepEqual(db.admit('local',A,txt(failure),f),{accepted:true,replay:false,envelopeReplay:false,...counts(3,3,1,'DISPUTED')});
  assert.deepEqual(admitAck(db,ackReceipt(p)),{accepted:true,replay:true,...counts(3,3,1,'DISPUTED')});
}));
test('prior envelope survives reopening; distinct acknowledgment claims and replay remain distinct',()=>withDb((db,path)=>{
  const p=unknown();admit(db,p);const a=ackReceipt(p);admitAck(db,a);
  const other=new AckLedger(path);try {
    assert.deepEqual(admitAck(other,a),{accepted:true,replay:true,...counts(1,1,1)});
    const alt={...ack,acknowledgment:'other'};assert.deepEqual(admitAck(other,ackReceipt(p,A,alt),alt),{accepted:true,replay:false,...counts(1,1,2)});
  }finally{other.close();}
}));
function crash(path,kind,when,receipt) {
  const url=new URL('./ack-ledger.mjs',import.meta.url).href;
  const code=`import {AckLedger} from ${JSON.stringify(url)};
  const [path,kind,when,receipt,ack]=process.argv.slice(1);const d=new AckLedger(path);const exec=d.db.exec.bind(d.db);
  d.db.exec=sql=>{if(sql==='COMMIT'&&when==='before')process.kill(process.pid,'SIGKILL');const r=exec(sql);if(sql==='COMMIT'&&when==='after')process.kill(process.pid,'SIGKILL');return r};
  const a={attempt_id:'A',generation:'g1'};if(kind==='prior')d.admit('local',a,receipt);else d.admitAcknowledgment('local',a,receipt,JSON.parse(ack));`;
  const r=spawnSync(process.execPath,['--input-type=module','-e',code,path,kind,when,txt(receipt),txt(ack)],{encoding:'utf8',timeout:10000});
  assert.equal(r.signal,'SIGKILL',r.stderr);assert.equal(r.status,null);
}
for(const kind of ['prior','ack'])for(const when of ['before','after'])test(`SIGKILL ${when} commit of ${kind}: reopen and retry`,()=>withDb((db,path)=>{
  const p=unknown(),a=ackReceipt(p);if(kind==='ack')admit(db,p);
  crash(path,kind,when,kind==='prior'?p:a);
  const committed=when==='after';const n=kind==='prior'?(committed?1:0):1;const k=kind==='ack'&&committed?1:0;
  const other=new AckLedger(path);try{
    assert.deepEqual(other.counts('local',A),counts(n,n,k));
    const retry=kind==='prior'?admit(other,p):admitAck(other,a);
    assert.equal(retry.accepted,true);assert.equal(retry.replay,committed);
    assert.deepEqual(other.counts('local',A),counts(1,1,kind==='ack'?1:0));
  }finally{other.close();}
}));
test('legacy observation-only database refuses implicit migration',()=>withDb((db,path)=>{
  db.admit('local',A,txt(unknown()));assert.throws(()=>new AckLedger(path),/explicit envelope migration required/);
},ObservationLedger));
