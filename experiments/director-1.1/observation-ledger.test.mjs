import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { ObservationLedger } from './observation-ledger.mjs';
import { createExecutorClaim, createExecutorReceipt, syntheticGrant, syntheticInput, syntheticOutput, syntheticExecution, validateGrantexExecutorReceipt, executorReceiptDigest } from '../../dist/examples/grantex-external-executor-v0.1/run.js';

const keys = generateKeyPairSync('ed25519', {privateKeyEncoding:{type:'pkcs8',format:'pem'}, publicKeyEncoding:{type:'spki',format:'pem'}});
const grant = syntheticGrant(), input = syntheticInput(), output = syntheticOutput();
const A = syntheticExecution('A','g1'), B = syntheticExecution('B','g1');
const claim = (execution=A, outcome='succeeded', result=output) => createExecutorClaim({grant,input,output:result,execution,outcome});
const signed = (c) => createExecutorReceipt(c,keys.privateKey,keys.publicKey);
const encode = (c) => JSON.stringify(signed(c));
function withDb(fn) {
  const dir = mkdtempSync(join(tmpdir(),'d11-ledger-'));
  const path = join(dir,'evidence.sqlite');
  const db = new ObservationLedger(path);
  try { db.register('local',A,keys.publicKey,grant,input); db.register('local',B,keys.publicKey,grant,input); fn(db,path); }
  finally { db.close(); rmSync(dir,{recursive:true,force:true}); }
}

test('witness: signature encoding alias has different envelope digest but verifies the same signed claim',()=>{
  const original = signed(claim()); const alias = structuredClone(original); alias.signature += '\n';
  assert.notEqual(executorReceiptDigest(original),executorReceiptDigest(alias));
  for(const r of [original,alias]) assert.deepEqual(validateGrantexExecutorReceipt(JSON.stringify(r),keys.publicKey,{grant,input,output,execution:A}),{ok:true});
  assert.deepEqual(original.claim,alias.claim);
});
test('witness: same attempt/outcome event ID is reused for different signed observations',()=>{
  const first=claim(); const second=claim(A,'succeeded',{...output,provider_request_id:'distinct'});
  assert.equal(first.event_id,second.event_id); assert.notDeepEqual(first.executor_assertion.output,second.executor_assertion.output);
  for(const [c,o] of [[first,output],[second,{...output,provider_request_id:'distinct'}]]) assert.deepEqual(validateGrantexExecutorReceipt(encode(c),keys.publicKey,{grant,input,output:o,execution:A}),{ok:true});
});
test('legitimate first observation, exact replay, and signature spelling alias',()=>withDb(db=>{
  const receipt=signed(claim()); const text=JSON.stringify(receipt);
  assert.deepEqual(db.status('local',A),{state:'UNKNOWN',observations:0});
  assert.deepEqual(db.admit('local',A,text,output),{accepted:true,replay:false,state:'REPORTED_SUCCEEDED',observations:1});
  assert.deepEqual(db.admit('local',A,text,output),{accepted:true,replay:true,state:'REPORTED_SUCCEEDED',observations:1});
  receipt.signature+='\n';
  assert.deepEqual(db.admit('local',A,JSON.stringify(receipt),output),{accepted:true,replay:true,state:'REPORTED_SUCCEEDED',observations:1});
}));
test('different attempt rejected; valid fresh B observation accepted',()=>withDb(db=>{
  assert.deepEqual(db.admit('local',B,encode(claim(A)),output),{accepted:false,reason:'execution_binding_mismatch'});
  assert.deepEqual(db.status('local',B),{state:'UNKNOWN',observations:0});
  assert.deepEqual(db.admit('local',B,encode(claim(B)),output),{accepted:true,replay:false,state:'REPORTED_SUCCEEDED',observations:1});
}));
test('unregistered namespace rejected and same signer tuple cannot be assigned to another namespace',()=>withDb(db=>{
  assert.throws(()=>db.register('other',A,keys.publicKey,grant,input),/UNIQUE/);
  assert.deepEqual(db.admit('other',A,encode(claim()),output),{accepted:false,reason:'unregistered_attempt'});
}));
test('unknown observation retained; later attributable known claim changes evidence projection, not effect status',()=>withDb(db=>{
  const unknown=encode(claim(A,'unknown'));
  assert.deepEqual(db.admit('local',A,unknown),{accepted:true,replay:false,state:'UNKNOWN',observations:1});
  assert.deepEqual(db.admit('local',A,encode(claim()),output),{accepted:true,replay:false,state:'REPORTED_SUCCEEDED',observations:2});
  assert.deepEqual(db.admit('local',A,unknown),{accepted:true,replay:true,state:'REPORTED_SUCCEEDED',observations:2});
}));
test('conflicting signed outputs preserved despite same event ID; original and conflicting observations replay idempotently',()=>withDb(db=>{
  const o2={...output,provider_request_id:'other'};
  const first=encode(claim()); const second=encode(claim(A,'succeeded',o2));
  assert.equal(db.admit('local',A,first,output).state,'REPORTED_SUCCEEDED');
  assert.deepEqual(db.admit('local',A,second,o2),{accepted:true,replay:false,state:'DISPUTED',observations:2});
  assert.deepEqual(db.admit('local',A,first,output),{accepted:true,replay:true,state:'DISPUTED',observations:2});
}));
test('conflicting failed versus succeeded reports preserved; changed expected output rejected',()=>withDb(db=>{
  const f={error:'synthetic failure'};
  assert.equal(db.admit('local',A,encode(claim()),output).state,'REPORTED_SUCCEEDED');
  const receipt=encode(claim(A,'failed',f));
  assert.deepEqual(db.admit('local',A,receipt,output),{accepted:false,reason:'output_digest_mismatch'});
  assert.deepEqual(db.admit('local',A,receipt,f),{accepted:true,replay:false,state:'DISPUTED',observations:2});
}));
test('persisted replay protection and disputed evidence visible to a second connection and after reopening',()=>withDb((db,path)=>{
  const first=encode(claim());
  db.admit('local',A,first,output);
  const second=new ObservationLedger(path);
  try { assert.deepEqual(second.admit('local',A,first,output),{accepted:true,replay:true,state:'REPORTED_SUCCEEDED',observations:1});
    const f={error:'synthetic failure'}; second.admit('local',A,encode(claim(A,'failed',f)),f); }
  finally {second.close();}
  const reopened=new ObservationLedger(path);
  try { assert.deepEqual(reopened.status('local',A),{state:'DISPUTED',observations:2}); }
  finally {reopened.close();}
}));
test('tampered receipt is rejected before any persistent admission',()=>withDb(db=>{
  const r=signed(claim());r.claim.timestamp='2099-01-01T00:00:00Z';
  assert.deepEqual(db.admit('local',A,JSON.stringify(r),output),{accepted:false,reason:'invalid_signature'});
  assert.deepEqual(db.status('local',A),{state:'UNKNOWN',observations:0});
}));

import { spawn } from 'node:child_process';

function worker(path, receipt, expectedOutput) {
  const moduleUrl = new URL('./observation-ledger.mjs', import.meta.url).href;
  const script = `import { ObservationLedger } from ${JSON.stringify(moduleUrl)};
    const [path,receipt,output]=process.argv.slice(1);
    const ledger=new ObservationLedger(path);
    try { console.log(JSON.stringify(ledger.admit('local',{attempt_id:'A',generation:'g1'},receipt,JSON.parse(output)))); }
    finally { ledger.close(); }`;
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,['--input-type=module','-e',script,path,receipt,JSON.stringify(expectedOutput)],{stdio:['ignore','pipe','pipe']});
    let out='',err=''; child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>err+=x);
    child.on('error',reject);child.on('close',code=>{if(code!==0)reject(new Error(err));else {try{resolve(JSON.parse(out));}catch(e){reject(e);}}});
  });
}
test('concurrent processes admit an identical observation once and retain both conflicting claims',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'d11-race-'));const path=join(dir,'evidence.sqlite');
  const db=new ObservationLedger(path);
  try {
    db.register('local',A,keys.publicKey,grant,input);
    const receipt=encode(claim());
    const results=await Promise.all(Array.from({length:4},()=>worker(path,receipt,output)));
    assert.equal(results.filter(r=>r.accepted&&!r.replay).length,1);
    assert.equal(results.filter(r=>r.accepted&&r.replay).length,3);
    assert.deepEqual(db.status('local',A),{state:'REPORTED_SUCCEEDED',observations:1});
    const f={error:'synthetic failure'},o2={...output,provider_request_id:'other'};
    const next=await Promise.all([worker(path,encode(claim(A,'failed',f)),f),worker(path,encode(claim(A,'succeeded',o2)),o2)]);
    assert.equal(next.filter(r=>r.accepted&&!r.replay).length,2);
    assert.deepEqual(db.status('local',A),{state:'DISPUTED',observations:3});
  } finally {db.close();rmSync(dir,{recursive:true,force:true});}
});
