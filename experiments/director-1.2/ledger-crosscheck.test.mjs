// Director 1.2, cycle 03. Target: Director 1.1 AckLedger at dfd12f4a.
// Local synthetic evidence only; registration and expected artifacts are trusted inputs.
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { AckLedger } from '../director-1.1/ack-ledger.mjs';
import { verifyInteropV02Receipt } from '../../dist/src/interopV02.js';
import { createExecutorClaim, createExecutorReceipt, createAcknowledgmentClaim, syntheticGrant, syntheticInput, syntheticExecution, syntheticAcknowledgment, syntheticOutput, validateExecutorAcknowledgmentReceipt } from '../../dist/examples/grantex-external-executor-v0.1/run.js';

const makeKeys=()=>generateKeyPairSync('ed25519',{privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const keys=makeKeys(), otherKeys=makeKeys();
const grant=syntheticGrant(),input=syntheticInput(),A=syntheticExecution('director12-A','g1'),B=syntheticExecution('director12-B','g1'),ack=syntheticAcknowledgment(),out=syntheticOutput();
const txt=JSON.stringify;
const sign=(claim,k=keys)=>createExecutorReceipt(claim,k.privateKey,k.publicKey);
const prior=(execution=A,overrides={})=>createExecutorClaim({grant,input,execution,outcome:'unknown',...overrides});
const ackFor=(p,execution=A,expected=ack,k=keys)=>sign(createAcknowledgmentClaim({priorReceipt:p,execution,acknowledgment:expected}),k);
const state=(observations=0,envelopes=0,acknowledgments=0,s='UNKNOWN')=>({state:s,observations,envelopes,acknowledgments});
function withDb(fn){
  const dir=mkdtempSync(join(tmpdir(),'d12-ledger-'));const path=join(dir,'evidence.sqlite');const db=new AckLedger(path);
  try{db.register('test',A,keys.publicKey,grant,input);fn(db,path);}
  finally{db.close();rmSync(dir,{recursive:true,force:true});}
}
const admit=(db,p,execution=A,output=undefined)=>db.admit('test',execution,txt(p),output);
const admitAck=(db,a,execution=A,expected=ack)=>db.admitAcknowledgment('test',execution,txt(a),expected);
const counts=db=>db.counts('test',A);
const assertSignatures=(p,a)=>{assert.deepEqual(verifyInteropV02Receipt(txt(p),keys.publicKey),{ok:true});assert.deepEqual(verifyInteropV02Receipt(txt(a),keys.publicKey),{ok:true});};
const adverse=[
  ['wrong prior grant digest','grant_digest_mismatch',c=>c.executor_assertion.grant.digest='sha256:'+'0'.repeat(64)],
  ['wrong prior input digest','input_digest_mismatch',c=>c.executor_assertion.input.digest='sha256:'+'0'.repeat(64)],
  ['invalid prior authority enum','invalid_authority_checks',c=>c.executor_assertion.authority_checks.caps='invalid'],
  ['embedded synthetic grant token','grant_reference_must_not_include_token',c=>c.executor_assertion.grant.token='synthetic-test-only'],
];
for(const [name,reason,mutate] of adverse)test(name+': linkage accepts but ledger rejects without persistence',()=>withDb(db=>{
  const c=prior();mutate(c);const p=sign(c),a=ackFor(p);assertSignatures(p,a);
  assert.deepEqual(validateExecutorAcknowledgmentReceipt(txt(a),keys.publicKey,{priorReceipt:p,execution:A,acknowledgment:ack}),{ok:true});
  assert.deepEqual(admit(db,p),{accepted:false,reason});
  assert.deepEqual(admitAck(db,a),{accepted:false,reason:'prior_envelope_not_admitted'});
  assert.deepEqual(counts(db),state());
  const positive=sign(prior());assert.equal(admit(db,positive).accepted,true);assert.equal(admitAck(db,ackFor(positive)).accepted,true);assert.deepEqual(counts(db),state(1,1,1));
}));
test('registered non-default attempt rejects default fixture receipt and acknowledgment',()=>withDb(db=>{
  const p=sign(prior(syntheticExecution())),a=ackFor(p,A);
  assertSignatures(p,a);
  assert.deepEqual(admit(db,p),{accepted:false,reason:'execution_binding_mismatch'});
  assert.deepEqual(admitAck(db,a),{accepted:false,reason:'prior_envelope_not_admitted'});
  assert.deepEqual(counts(db),state());
}));
test('unregistered attempt and missing execution context cannot acquire default context',()=>withDb(db=>{
  const p=sign(prior(B));assert.deepEqual(admit(db,p,B),{accepted:false,reason:'unregistered_attempt'});
  assert.deepEqual(admitAck(db,ackFor(p,B),B),{accepted:false,reason:'unregistered_attempt'});
  assert.throws(()=>db.admit('test',undefined,txt(p)),/explicit full identity/);
  assert.deepEqual(counts(db),state());
}));
test('unregistered signer cannot supply validly signed prior or acknowledgment for registered attempt',()=>withDb(db=>{
  const p=sign(prior(),otherKeys),a=ackFor(p,A,ack,otherKeys);
  assert.deepEqual(verifyInteropV02Receipt(txt(p),otherKeys.publicKey),{ok:true});assert.deepEqual(verifyInteropV02Receipt(txt(a),otherKeys.publicKey),{ok:true});
  assert.deepEqual(admit(db,p),{accepted:false,reason:'public_key_id_mismatch'});
  assert.deepEqual(admitAck(db,a),{accepted:false,reason:'public_key_id_mismatch'});
  assert.deepEqual(counts(db),state());
}));
test('duplicate registered context cannot be silently replaced through registration API',()=>withDb(db=>{
  assert.throws(()=>db.register('test',A,otherKeys.publicKey,{...grant,audience:'other'},input),/UNIQUE constraint failed/);
  assert.throws(()=>db.register('other-namespace',A,keys.publicKey,grant,input),/UNIQUE constraint failed/);
  const p=sign(prior());assert.equal(admit(db,p).accepted,true);assert.equal(admitAck(db,ackFor(p)).accepted,true);assert.deepEqual(counts(db),state(1,1,1));
}));
test('known reported success requires supplied output; later invalid replay cannot mutate evidence',()=>withDb(db=>{
  const p=sign(prior(A,{outcome:'succeeded',output:out}));
  assert.deepEqual(admit(db,p),{accepted:false,reason:'output_digest_mismatch'});
  assert.deepEqual(counts(db),state());
  assert.equal(admit(db,p,A,out).accepted,true);
  assert.deepEqual(admit(db,p,A,{different:true}),{accepted:false,reason:'output_digest_mismatch'});
  assert.deepEqual(counts(db),state(1,1,0,'REPORTED_SUCCEEDED'));
}));
test('missing acknowledgment artifact throws and rolls back; retry succeeds',()=>withDb(db=>{
  const p=sign(prior());admit(db,p);const a=ackFor(p);
  assert.throws(()=>db.admitAcknowledgment('test',A,txt(a),undefined),/unsupported non-JSON value/);
  assert.equal(db.db.isTransaction,false);assert.deepEqual(counts(db),state(1,1));
  assert.equal(admitAck(db,a).accepted,true);assert.deepEqual(counts(db),state(1,1,1));
}));
test('negative authority-check result can be authentic reported evidence, not authorization',()=>withDb(db=>{
  const p=sign(prior(A,{outcome:'succeeded',output:out,revocationResult:'failed'}));
  assert.deepEqual(verifyInteropV02Receipt(txt(p),keys.publicKey),{ok:true});
  assert.equal(admit(db,p,A,out).accepted,true);
  assert.deepEqual(counts(db),state(1,1,0,'REPORTED_SUCCEEDED'));
}));
test('same failure outcome with absent versus present output projects DISPUTED under current policy',()=>withDb(db=>{
  const c=prior(A,{outcome:'failed',output:out});delete c.executor_assertion.output;
  assert.equal(admit(db,sign(c)).state,'REPORTED_FAILED');
  const withOutput=sign(prior(A,{outcome:'failed',output:out}));
  assert.equal(admit(db,withOutput,A,out).state,'DISPUTED');
  assert.deepEqual(counts(db),state(2,2,0,'DISPUTED'));
}));
test('signed chronology mismatch in acknowledgment claim timestamp is retained, not rejected',()=>withDb(db=>{
  const p=sign(prior());admit(db,p);
  const c=createAcknowledgmentClaim({priorReceipt:p,execution:A,acknowledgment:ack});
  c.timestamp='2026-11-26T00:00:00.000Z'; // earlier than prior, while signed observed_at is later
  const a=sign(c);assertSignatures(p,a);assert.equal(admitAck(db,a).accepted,true);
  assert.deepEqual(counts(db),state(1,1,1));
}));
