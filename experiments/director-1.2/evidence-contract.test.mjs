import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { BoundedAckLedger, LIMITS } from '../director-1.1/bounded-ack-ledger.mjs';
import { RelianceNoteGate } from '../director-1.1/reliance-note-gate.mjs';
import { EvidenceContractLedger } from './evidence-contract-ledger.mjs';
import { jcsCanonicalBytes } from '../../dist/src/jcs.js';
import { verifyInteropV02Receipt } from '../../dist/src/interopV02.js';
import { createExecutorClaim, createExecutorReceipt, createAcknowledgmentClaim, syntheticGrant, syntheticInput, syntheticExecution, syntheticAcknowledgment } from '../../dist/examples/grantex-external-executor-v0.1/run.js';
const keys=generateKeyPairSync('ed25519',{privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const grant=syntheticGrant(),input=syntheticInput(),ex=syntheticExecution('d12-clock','g1'),ack=syntheticAcknowledgment(),out={result:'reported success'};
const sign=c=>createExecutorReceipt(c,keys.privateKey,keys.publicKey),txt=JSON.stringify;
const claim=(outcome='unknown',output=undefined)=>createExecutorClaim({grant,input,execution:ex,outcome,output});
const prior=()=>sign(claim());
const ackClaim=p=>createAcknowledgmentClaim({priorReceipt:p,execution:ex,acknowledgment:ack});
const admit=(d,p,expected)=>d.admit('local',ex,txt(p),expected);
const admitAck=(d,a,expected)=>d.admitAcknowledgment('local',ex,txt(a),expected);
const state=d=>d.counts('local',ex);
function withDb(Class,fn){const dir=mkdtempSync(join(tmpdir(),'d12-contract-')),path=join(dir,'ledger.sqlite'),d=new Class(path);try{d.register('local',ex,keys.publicKey,grant,input);return fn(d,path);}finally{d.close();rmSync(dir,{recursive:true,force:true});}}
function pair(d,mutate=()=>{}){const p=prior();assert(admit(d,p).accepted);const c=ackClaim(p);mutate(c);const a=sign(c);assert(verifyInteropV02Receipt(txt(a),keys.publicKey).ok);return {p,a};}
function expectHold(d,a,reason,disposition='HOLD_CLOCK_POLICY'){const before=state(d);assert.deepEqual(admitAck(d,a,ack),{accepted:false,reason,disposition});assert.deepEqual(state(d),before);assert.equal(d.db.isTransaction,false);}
test('canonical chronology and exact replay survive new contract',()=>withDb(EvidenceContractLedger,d=>{const {a}=pair(d);assert(admitAck(d,a,ack).accepted);assert.equal(admitAck(d,a,ack).replay,true);assert.equal(state(d).acknowledgments,1);}));
for(const [label,mutation,reason] of [
 ['recorded before prior',c=>c.timestamp='2026-11-26T00:00:00.000Z','inconsistent_asserted_chronology'],
 ['recorded between prior and observation',c=>c.timestamp='2026-11-27T20:16:00.000Z','inconsistent_asserted_chronology'],
 ['unparseable record time',c=>c.timestamp='not-a-time','noncanonical_or_invalid_asserted_timestamp'],
 ['equivalent offset representation',c=>c.executor_acknowledgment.acknowledgment.observed_at='2026-11-27T15:17:00.000-05:00','noncanonical_or_invalid_asserted_timestamp'],
 ['calendar rollover',c=>{c.timestamp='2026-12-02T00:00:00.000Z';c.executor_acknowledgment.acknowledgment.observed_at='2026-11-31T00:00:00.000Z';},'noncanonical_or_invalid_asserted_timestamp'],
])test(label+': baseline accepts signed linkage, candidate holds without mutation',()=>{
  withDb(BoundedAckLedger,d=>{const {a}=pair(d,mutation);assert(admitAck(d,a,ack).accepted);});
  withDb(EvidenceContractLedger,d=>{const {p,a}=pair(d,mutation);expectHold(d,a,reason);assert(admitAck(d,sign(ackClaim(p)),ack).accepted);});
});
test('existing earlier-observation rejection remains intact',()=>withDb(EvidenceContractLedger,d=>{const {a}=pair(d,c=>c.executor_acknowledgment.acknowledgment.observed_at='2026-11-26T00:00:00.000Z');assert.deepEqual(admitAck(d,a,ack),{accepted:false,reason:'acknowledgment_precedes_prior_receipt'});assert.equal(state(d).acknowledgments,0);}));
test('equal asserted times allowed by the non-strict policy',()=>withDb(EvidenceContractLedger,d=>{const {a}=pair(d,c=>{c.timestamp='2026-11-27T20:15:01.000Z';c.executor_acknowledgment.acknowledgment.observed_at=c.timestamp;});assert(admitAck(d,a,ack).accepted);}));
test('missing expected acknowledgment becomes a typed dependency hold; retry passes',()=>withDb(EvidenceContractLedger,d=>{const {a}=pair(d);assert.deepEqual(admitAck(d,a,undefined),{accepted:false,reason:'expected_acknowledgment_unavailable',disposition:'HOLD_DEPENDENCY'});assert.equal(state(d).acknowledgments,0);assert.equal(d.db.isTransaction,false);assert(admitAck(d,a,ack).accepted);}));
test('malformed expected acknowledgment is distinct from missing and mismatched',()=>withDb(EvidenceContractLedger,d=>{const {a}=pair(d);const cyclic={};cyclic.self=cyclic;for(const x of [null,[],cyclic,{n:NaN}])assert.deepEqual(admitAck(d,a,x),{accepted:false,reason:'invalid_expected_acknowledgment',disposition:'INVALID_EXPECTATION'});assert.deepEqual(admitAck(d,a,{other:true}),{accepted:false,reason:'acknowledgment_digest_mismatch'});assert.equal(state(d).acknowledgments,0);assert(admitAck(d,a,ack).accepted);}));
test('missing and malformed expected success output are typed, genuine mismatch still rejected',()=>withDb(EvidenceContractLedger,d=>{const r=sign(claim('succeeded',out));assert.deepEqual(admit(d,r),{accepted:false,reason:'expected_output_unavailable',disposition:'HOLD_DEPENDENCY'});assert.deepEqual(admit(d,r,{n:NaN}),{accepted:false,reason:'invalid_expected_output',disposition:'INVALID_EXPECTATION'});assert.deepEqual(admit(d,r,{other:true}),{accepted:false,reason:'output_digest_mismatch'});assert.equal(state(d).observations,0);assert(admit(d,r,out).accepted);}));
test('claimed failed output requires expectation, unknown and failure without output do not',()=>withDb(EvidenceContractLedger,d=>{const r=sign(claim('failed',out));assert.deepEqual(admit(d,r),{accepted:false,reason:'expected_output_unavailable',disposition:'HOLD_DEPENDENCY'});assert(admit(d,r,out).accepted);const f=claim('failed',out);delete f.executor_assertion.output;assert(admit(d,sign(f)).accepted);assert(admit(d,prior()).accepted);}));
test('bad signature or missing prior cannot be converted to missing artifact result',()=>withDb(EvidenceContractLedger,d=>{const p=prior(),a=sign(ackClaim(p));assert.deepEqual(admitAck(d,a,undefined),{accepted:false,reason:'prior_envelope_not_admitted'});admit(d,p);const b=structuredClone(a);b.claim.timestamp='tampered';assert.deepEqual(admitAck(d,b,undefined),{accepted:false,reason:'invalid_signature'});assert.equal(state(d).acknowledgments,0);}));
test('resource policy and verified hold survive guard composition',()=>withDb(EvidenceContractLedger,d=>{for(let i=0;i<LIMITS.observations;i++)assert(admit(d,sign({...claim(),audit_sequence:i})).accepted);assert.deepEqual(admit(d,sign({...claim(),audit_sequence:999})),{accepted:false,reason:'observation_capacity',capacityRecorded:true});assert.equal(d.relianceStatus('local',ex).state,'HOLD_CAPACITY');}));
test('prior timestamp from existing admitted legacy state is not silently normalized',()=>withDb(BoundedAckLedger,(d,path)=>{const p=sign({...claim(),timestamp:'2026-11-27T20:15:01Z'});assert(admit(d,p).accepted);const a=sign(ackClaim(p));const candidate=new EvidenceContractLedger(path);try{expectHold(candidate,a,'noncanonical_or_invalid_asserted_timestamp');assert.equal(d.counts('local',ex).observations,1);}finally{candidate.close();}}));
test('peer exact review-note gate cannot distinguish preselected from receipt-conditioned expected bytes',()=>{const expected=structuredClone(out);const r=sign(claim('succeeded',out));const digest=x=>'sha256:'+createHash('sha256').update(jcsCanonicalBytes(x)).digest('hex');const conditioned=[{other:true},structuredClone(out)].find(x=>digest(x)===r.claim.executor_assertion.output.digest);assert.deepEqual(expected,conditioned);const run=value=>withDb(RelianceNoteGate,g=>{assert(admit(g,r,value).accepted);const current=g.review('local',ex,value);assert.equal(current.state,'SUPPORTED_REPORTED_OUTPUT');const result=g.record('local',ex,value,current.basis);assert.equal(result.recorded,true);return {result,readback:g.readback('local',ex,value,current.basis)};});assert.deepEqual(run(expected),run(conditioned));});
