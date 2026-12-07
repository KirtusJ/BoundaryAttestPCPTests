import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { AckLedger } from './ack-ledger.mjs';
import { BoundedAckLedger, LIMITS } from './bounded-ack-ledger.mjs';
import { verifyInteropV02Receipt } from '../../dist/src/interopV02.js';
import { createExecutorClaim, createExecutorReceipt, createAcknowledgmentClaim, syntheticGrant, syntheticInput, syntheticExecution, syntheticAcknowledgment, executorReceiptDigest, validateGrantexExecutorReceipt, validateExecutorAcknowledgmentReceipt } from '../../dist/examples/grantex-external-executor-v0.1/run.js';
const keys=generateKeyPairSync('ed25519',{privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const grant=syntheticGrant(),input=syntheticInput(),ex=syntheticExecution('a:b','g'),ack=syntheticAcknowledgment();
const sign=c=>createExecutorReceipt(c,keys.privateKey,keys.publicKey);
const claim=()=>createExecutorClaim({grant,input,execution:ex,outcome:'unknown'});
const prior=()=>sign(claim());
const json=JSON.stringify;
const alias=(r,n)=>({...r,signature:r.signature+'\n'.repeat(n)});
const ackReceipt=(r,a=ack)=>sign(createAcknowledgmentClaim({priorReceipt:r,execution:ex,acknowledgment:a}));
const verify=r=>verifyInteropV02Receipt(json(r),keys.publicKey).ok;
const admit=(d,r,legacyImport=false)=>d.admit('local',ex,json(r),undefined,{legacyImport});
const admitAck=(d,r,a=ack,legacyImport=false)=>d.admitAcknowledgment('local',ex,json(r),a,{legacyImport});
const counts=(d)=>d.counts('local',ex);
const reject=(result,reason)=>assert.deepEqual(result,{accepted:false,reason,...(reason.endsWith('_capacity')?{capacityRecorded:true}:{})});
function withDb(Class,fn) {
 const dir=mkdtempSync(join(tmpdir(),'d11-bounded-'));const path=join(dir,'test.sqlite');const d=new Class(path);
 try {d.register('local',ex,keys.publicKey,grant,input);return fn(d,path);}finally{d.close();rmSync(dir,{recursive:true,force:true});}
}
for(const [label,mutate,reason] of [
 ['grant digest',p=>p.executor_assertion.grant.digest='sha256:'+'0'.repeat(64),'grant_digest_mismatch'],
 ['input digest',p=>p.executor_assertion.input.digest='sha256:'+'0'.repeat(64),'input_digest_mismatch'],
 ['authority enum',p=>p.executor_assertion.authority_checks.caps='invalid','invalid_authority_checks'],
 ['embedded token',p=>p.executor_assertion.grant.token='synthetic-test-only','grant_reference_must_not_include_token'],
])test('peer exact mutation: '+label+' cannot be admitted or used as acknowledgment prior',()=>{
 const p=claim();mutate(p);const r=sign(p),a=ackReceipt(r);assert(verify(r)&&verify(a));
 assert.deepEqual(validateGrantexExecutorReceipt(json(r),keys.publicKey,{grant,input,execution:ex}),{ok:false,reason});
 assert.deepEqual(validateExecutorAcknowledgmentReceipt(json(a),keys.publicKey,{priorReceipt:r,execution:ex,acknowledgment:ack}),{ok:true});
 for(const Class of [AckLedger,BoundedAckLedger])withDb(Class,d=>{
  reject(admit(d,r),reason);reject(admitAck(d,a),'prior_envelope_not_admitted');assert.equal(counts(d).observations,0);
  const good=prior();assert(admit(d,good).accepted);assert(admitAck(d,ackReceipt(good)).accepted);assert.equal(counts(d).acknowledgments,1);
 });
});
test('bounded witness: permissive predecessor admits 32 distinct valid envelope variants for one claim',()=>withDb(AckLedger,d=>{
 const p=prior();for(let i=0;i<32;i++){const r=alias(p,i);assert(verify(r));assert(admit(d,r).accepted);}
 assert.deepEqual(counts(d),{state:'UNKNOWN',observations:1,envelopes:32,acknowledgments:0});
}));
test('strict new ingress refuses all 31 noncanonical variants; canonical receipt and formatting replay admitted',()=>withDb(BoundedAckLedger,d=>{
 const p=prior();for(let i=1;i<32;i++){const r=alias(p,i);assert(verify(r));reject(admit(d,r),'noncanonical_signature_encoding');}
 assert(admit(d,p).accepted);assert.equal(d.admit('local',ex,JSON.stringify(p,null,2)).envelopeReplay,true);
 assert.deepEqual(counts(d),{state:'UNKNOWN',observations:1,envelopes:1,acknowledgments:0});
}));
test('bounded explicit legacy import reserves canonical slot and retains exact link, even at cap',()=>withDb(BoundedAckLedger,d=>{
 const p=prior(),a=alias(p,1),b=alias(p,2),c=alias(p,3);
 assert(admit(d,a,true).accepted);assert(admit(d,b,true).accepted);reject(admit(d,c,true),'legacy_envelope_capacity');
 assert.equal(admit(d,a,true).envelopeReplay,true);assert(admit(d,p).accepted);assert.equal(counts(d).envelopes,3);
 assert.notEqual(executorReceiptDigest(a),executorReceiptDigest(p));
 assert(admitAck(d,ackReceipt(a)).accepted);assert(admitAck(d,ackReceipt(p)).accepted);reject(admitAck(d,ackReceipt(c)),'prior_envelope_not_admitted');
 assert.equal(counts(d).observations,1);assert.equal(counts(d).acknowledgments,2);
}));
test('noncanonical ack requires explicit import and canonical replay does not grow ack count',()=>withDb(BoundedAckLedger,d=>{
 const p=prior();admit(d,p);const a=ackReceipt(p),b=alias(a,1);assert(verify(b));reject(admitAck(d,b),'noncanonical_signature_encoding');
 assert.equal(admitAck(d,b,ack,true).replay,false);assert.equal(admitAck(d,a).replay,true);assert.equal(counts(d).acknowledgments,1);
}));
test('receipt UTF-8 size boundary checked before semantic verification, including legacy import',()=>withDb(BoundedAckLedger,d=>{
 const p=prior();const text=json(p);const exact=text+' '.repeat(LIMITS.receiptBytes-Buffer.byteLength(text));
 assert.equal(Buffer.byteLength(exact),LIMITS.receiptBytes);assert(d.admit('local',ex,exact).accepted);
 reject(d.admit('local',ex,exact+' ',undefined,{legacyImport:true}),'receipt_byte_limit');
 const a=json(ackReceipt(p));const wide=a+' '.repeat(LIMITS.receiptBytes-Buffer.byteLength(a)-1)+'é';
 assert.equal(Buffer.byteLength(wide),LIMITS.receiptBytes+1);reject(d.admitAcknowledgment('local',ex,wide,ack),'receipt_byte_limit');
 assert.equal(counts(d).envelopes,1);assert.equal(counts(d).acknowledgments,0);assert.deepEqual(d.relianceStatus('local',ex),{state:'UNASSESSED',holds:[]});
}));
test('distinct observation capacity: existing replay preserved, fresh signed claim held, state not promoted',()=>withDb(BoundedAckLedger,d=>{
 const rs=Array.from({length:LIMITS.observations+1},(_,i)=>sign({...claim(),audit_sequence:i}));
 for(const r of rs.slice(0,-1))assert(admit(d,r).accepted);assert(verify(rs.at(-1)));reject(admit(d,rs.at(-1)),'observation_capacity');
 assert.equal(admit(d,rs[0]).replay,true);assert.equal(counts(d).observations,LIMITS.observations);assert.equal(counts(d).state,'UNKNOWN');
}));
test('distinct acknowledgment capacity: existing replay preserved, fresh signed acknowledgment held',()=>withDb(BoundedAckLedger,d=>{
 const p=prior();admit(d,p);const as=Array.from({length:LIMITS.acknowledgments+1},(_,i)=>({...ack,audit_sequence:i}));
 for(const a of as.slice(0,-1))assert(admitAck(d,ackReceipt(p,a),a).accepted);
 const last=as.at(-1),r=ackReceipt(p,last);assert(verify(r));reject(admitAck(d,r,last),'acknowledgment_capacity');
 assert.equal(admitAck(d,ackReceipt(p,as[0]),as[0]).replay,true);assert.equal(counts(d).acknowledgments,LIMITS.acknowledgments);
}));
test('policy persists across reopening; populated unbounded database requires explicit migration',()=>{
 withDb(BoundedAckLedger,(d,path)=>{admit(d,prior());const r=new BoundedAckLedger(path);try{assert.equal(counts(r).observations,1);reject(admit(r,alias(prior(),1)),'noncanonical_signature_encoding');}finally{r.close();}});
 withDb(AckLedger,(d,path)=>{admit(d,prior());assert.throws(()=>new BoundedAckLedger(path),/explicit bounded-policy migration required/);});
});
function concurrentImport(path,receipt){
 const url=new URL('./bounded-ack-ledger.mjs',import.meta.url).href;
 const code=`import {BoundedAckLedger} from ${JSON.stringify(url)};const [path,text]=process.argv.slice(1);const d=new BoundedAckLedger(path);try{console.log(JSON.stringify(d.admit('local',{attempt_id:'a:b',generation:'g'},text,undefined,{legacyImport:true})));}finally{d.close();}`;
 return new Promise((resolve,reject)=>{const c=spawn(process.execPath,['--input-type=module','-e',code,path,json(receipt)],{stdio:['ignore','pipe','pipe']});let out='',err='';c.stdout.on('data',s=>out+=s);c.stderr.on('data',s=>err+=s);c.on('error',reject);c.on('close',n=>{if(n!==0)reject(new Error(err));else{try{resolve(JSON.parse(out));}catch(e){reject(e);}}});});
}
test('concurrent legacy imports share transactional cap; canonical slot still available',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'d11-bounded-race-')),path=join(dir,'test.sqlite');const d=new BoundedAckLedger(path);
 try{d.register('local',ex,keys.publicKey,grant,input);const p=prior();const results=await Promise.all(Array.from({length:6},(_,i)=>concurrentImport(path,alias(p,i+1))));
  assert.equal(results.filter(x=>x.accepted).length,LIMITS.legacyEnvelopes);assert.equal(results.filter(x=>x.reason==='legacy_envelope_capacity').length,4);
  assert.equal(counts(d).envelopes,2);assert(admit(d,p).accepted);assert.equal(counts(d).envelopes,3);assert.equal(d.relianceStatus('local',ex).holds.length,1);
 }finally{d.close();rmSync(dir,{recursive:true,force:true});}
});

test('verified adverse report at capacity retains a bounded hold, not false assurance',()=>withDb(BoundedAckLedger,(d,path)=>{
 const output={result:'reported success'},failure={error:'reported failure'};
 const success=sign(createExecutorClaim({grant,input,execution:ex,outcome:'succeeded',output}));
 assert(d.admit('local',ex,json(success),output).accepted);
 for(let i=1;i<LIMITS.observations;i++)assert(admit(d,sign({...claim(),audit_sequence:i})).accepted);
 assert.equal(counts(d).state,'REPORTED_SUCCEEDED');assert.equal(d.relianceStatus('local',ex).state,'UNASSESSED');
 const f=sign(createExecutorClaim({grant,input,execution:ex,outcome:'failed',output:failure}));
 const tampered=structuredClone(f);tampered.claim.event_id='tampered';reject(d.admit('local',ex,json(tampered),failure),'invalid_signature');
 assert.equal(d.relianceStatus('local',ex).state,'UNASSESSED');
 reject(d.admit('local',ex,json(f),failure),'observation_capacity');
 assert.equal(counts(d).state,'REPORTED_SUCCEEDED');const hold=d.relianceStatus('local',ex);assert.equal(hold.state,'HOLD_CAPACITY');
 assert.equal(hold.holds.length,1);assert.equal(hold.holds[0].first_envelope_digest,executorReceiptDigest(f));
 const f2=sign({...f.claim,audit_sequence:99});reject(d.admit('local',ex,json(f2),failure),'observation_capacity');assert.deepEqual(d.relianceStatus('local',ex),hold);
 assert(d.admit('local',ex,json(success),output).replay);const reopened=new BoundedAckLedger(path);
 try{assert.deepEqual(reopened.relianceStatus('local',ex),hold);}finally{reopened.close();}
}));
test('trusted registration rejects non-Ed25519 expected key',()=>withDb(BoundedAckLedger,d=>{
 const other=generateKeyPairSync('ed448',{publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});
 assert.throws(()=>d.register('other',syntheticExecution('B','g'),other.publicKey,grant,input),/Ed25519 expected key required/);
}));
