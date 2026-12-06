import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { RelianceNoteGate, NOTE_LIMIT } from './reliance-note-gate.mjs';
import { LIMITS } from './bounded-ack-ledger.mjs';
import { createExecutorClaim, createExecutorReceipt, createAcknowledgmentClaim, syntheticGrant, syntheticInput, syntheticExecution, syntheticAcknowledgment, syntheticOutput } from '../../dist/examples/grantex-external-executor-v0.1/run.js';
const keys=generateKeyPairSync('ed25519',{privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const grant=syntheticGrant(),input=syntheticInput(),a=syntheticExecution('A','g1'),b=syntheticExecution('B','g1'),output=syntheticOutput(),ack=syntheticAcknowledgment();
const sign=c=>JSON.stringify(createExecutorReceipt(c,keys.privateKey,keys.publicKey));
const claim=(outcome='succeeded',execution=a,result=output,extra={})=>({...createExecutorClaim({grant,input,execution,output:result,outcome}),...extra});
const admit=(g,c,o=output,execution=a)=>g.admit('local',execution,sign(c),o);
const review=(g,o=output,execution=a)=>g.review('local',execution,o);
const record=(g,basis,o=output,execution=a)=>g.record('local',execution,o,basis);
const readback=(g,basis,o=output)=>g.readback('local',a,o,basis);
function withGate(fn){const dir=mkdtempSync(join(tmpdir(),'d11-reliance-')),path=join(dir,'evidence.sqlite'),g=new RelianceNoteGate(path);
 try{g.register('local',a,keys.publicKey,grant,input);g.register('local',b,keys.publicKey,grant,input);return fn(g,path);}finally{g.close();rmSync(dir,{recursive:true,force:true});}}
function success(g){assert(admit(g,claim()).accepted);const r=review(g);assert.equal(r.state,'SUPPORTED_REPORTED_OUTPUT');return r;}
test('unknown and unregistered attempts cannot produce review notes',()=>withGate(g=>{
 const r=review(g);assert.equal(r.state,'HOLD_UNKNOWN');assert.equal(record(g,r.basis).recorded,false);
 assert.equal(g.review('other',a,output).state,'HOLD_UNREGISTERED');assert.equal(g.record('other',a,output,null).recorded,false);
}));
test('valid reported success produces a local note, not a permission; exact replay is idempotent',()=>withGate(g=>{
 const r=success(g),x=record(g,r.basis);assert.equal(x.recorded,true);assert.equal(x.replay,false);assert.equal(x.authorized,undefined);
 assert.equal(record(g,r.basis).replay,true);assert.equal(readback(g,r.basis).applicable,true);
}));
test('independently expected output must match; omitted artifact does not get defaulted',()=>withGate(g=>{
 const r=success(g);const wrong=review(g,{different:true});assert.equal(wrong.state,'HOLD_RECHECK');assert.equal(wrong.reason,'output_digest_mismatch');assert.equal(record(g,wrong.basis,{different:true}).recorded,false);
 const absent=g.review('local',a,undefined);assert.equal(absent.state,'HOLD_EXPECTED_ARTIFACT');assert.equal(g.record('local',a,undefined,absent.basis).recorded,false);
 assert.equal(record(g,r.basis,{different:true}).reason,'stale_or_missing_basis');
}));
test('basis cannot be transferred between attempts even with identical output',()=>withGate(g=>{
 const r=success(g);assert(admit(g,claim('succeeded',b),output,b).accepted);assert.equal(review(g,output,b).state,'SUPPORTED_REPORTED_OUTPUT');assert.equal(record(g,r.basis,output,b).recorded,false);
}));
test('known failure and conflicting reports hold',()=>withGate(g=>{
 const f={error:'reported failure'};assert(admit(g,claim('failed',a,f),f).accepted);const r=review(g);assert.equal(r.state,'HOLD_NOT_REPORTED_SUCCEEDED');assert.equal(record(g,r.basis).recorded,false);
 assert(admit(g,claim()).accepted);const dispute=review(g);assert.equal(dispute.state,'HOLD_DISPUTED');assert.equal(record(g,dispute.basis).recorded,false);
}));
test('late adverse observation invalidates old basis and historical note after reopening',()=>withGate((g,path)=>{
 const r=success(g);assert(record(g,r.basis).recorded);const second=new RelianceNoteGate(path);
 try{const f={error:'late failure'};assert(admit(second,claim('failed',a,f),f).accepted);assert.equal(record(g,r.basis).reason,'stale_or_missing_basis');const x=readback(second,r.basis);assert.equal(x.current.state,'HOLD_DISPUTED');assert.equal(x.applicable,false);assert.equal(x.historical.basis,r.basis);}finally{second.close();}
}));
test('exact receipt replay preserves current basis; new unknown report or envelope variant changes it',()=>withGate(g=>{
 const c=claim(),r=success(g);assert(admit(g,c).replay);assert.equal(review(g).basis,r.basis);assert(record(g,r.basis).recorded);
 const u=claim('unknown');assert(admit(g,u,undefined).accepted);const r2=review(g);assert.notEqual(r2.basis,r.basis);assert.equal(r2.state,'SUPPORTED_REPORTED_OUTPUT');assert.equal(readback(g,r.basis).applicable,false);
 const alias=JSON.parse(sign(u));alias.signature+='\n';assert(g.admit('local',a,JSON.stringify(alias),undefined,{legacyImport:true}).accepted);assert.notEqual(review(g).basis,r2.basis);
}));
test('new linked acknowledgment changes basis, never promotes an unknown execution',()=>withGate(g=>{
 const u=JSON.parse(sign(claim('unknown')));assert(g.admit('local',a,JSON.stringify(u)).accepted);const old=review(g);
 const receipt=sign(createAcknowledgmentClaim({priorReceipt:u,execution:a,acknowledgment:ack}));assert(g.admitAcknowledgment('local',a,receipt,ack).accepted);const newer=review(g);assert.equal(newer.state,'HOLD_UNKNOWN');assert.notEqual(newer.basis,old.basis);assert.equal(record(g,newer.basis).recorded,false);
}));
test('verified capacity rejection stales basis although retained projection stays succeeded',()=>withGate(g=>{
 success(g);for(let i=1;i<LIMITS.observations;i++)assert(admit(g,claim('unknown',a,output,{sequence:i})).accepted);
 const r=review(g);assert.equal(r.state,'SUPPORTED_REPORTED_OUTPUT');assert(record(g,r.basis).recorded);
 const f={error:'capacity-late failure'};assert.equal(admit(g,claim('failed',a,f),f).reason,'observation_capacity');const h=review(g);assert.equal(h.projection,'REPORTED_SUCCEEDED');assert.equal(h.state,'HOLD_CAPACITY');assert.notEqual(h.basis,r.basis);assert.equal(record(g,r.basis).recorded,false);assert.equal(record(g,h.basis).recorded,false);assert.equal(readback(g,r.basis).applicable,false);
}));
test('unattributed invalid signature cannot change basis or create a note',()=>withGate(g=>{
 const r=success(g),bad=JSON.parse(sign(claim()));bad.claim.timestamp='2099-01-01T00:00:00Z';assert.equal(g.admit('local',a,JSON.stringify(bad),output).reason,'invalid_signature');assert.equal(review(g).basis,r.basis);assert(record(g,r.basis).recorded);
}));
test('local note budget rejects fresh notes at cap, preserves current exact replay',()=>withGate(g=>{
 success(g);for(let i=0;i<NOTE_LIMIT;i++){const r=review(g);assert(record(g,r.basis).recorded);assert(record(g,r.basis).replay);if(i<NOTE_LIMIT-1)assert(admit(g,claim('unknown',a,output,{sequence:i})).accepted);}
 assert(admit(g,claim('unknown',a,output,{sequence:NOTE_LIMIT})).accepted);const r=review(g);assert.equal(record(g,r.basis).reason,'review_note_capacity');assert.equal(readback(g,r.basis),null);
}));
function worker(path,basis){const url=new URL('./reliance-note-gate.mjs',import.meta.url).href;
 const script=`import {RelianceNoteGate} from ${JSON.stringify(url)};const [p,b,o]=process.argv.slice(1);const g=new RelianceNoteGate(p);try{console.log(JSON.stringify(g.record('local',{attempt_id:'A',generation:'g1'},JSON.parse(o),b)));}finally{g.close()}`;
 return new Promise((resolve,reject)=>{const c=spawn(process.execPath,['--input-type=module','-e',script,path,basis,JSON.stringify(output)],{stdio:['ignore','pipe','pipe']});let out='',err='';c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>err+=d);c.on('error',reject);c.on('close',n=>{if(n!==0)reject(new Error(err));else{try{resolve(JSON.parse(out));}catch(e){reject(e);}}});});}
test('four concurrent note writers share one local transaction identity',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'d11-reliance-race-')),path=join(dir,'evidence.sqlite'),g=new RelianceNoteGate(path);
 try{g.register('local',a,keys.publicKey,grant,input);const r=success(g);const all=await Promise.all(Array.from({length:4},()=>worker(path,r.basis)));assert.equal(all.filter(x=>x.recorded&&!x.replay).length,1);assert.equal(all.filter(x=>x.recorded&&x.replay).length,3);assert.equal(readback(g,r.basis).applicable,true);}
 finally{g.close();rmSync(dir,{recursive:true,force:true});}
});
