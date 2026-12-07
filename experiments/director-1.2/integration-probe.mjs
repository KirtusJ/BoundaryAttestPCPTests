import { generateKeyPairSync } from 'node:crypto';
import { verifyInteropV02Receipt } from './dist/src/interopV02.js';
import assert from 'node:assert/strict';
const variants = ['baseline','director11','director12','combined'];
const keys = generateKeyPairSync('ed25519',{privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const results=[];
for(const name of variants){
 const m=await import(`./variants/${name}/dist/examples/grantex-external-executor-v0.1/run.js`);
 const execution=m.syntheticExecution('a:b','g'), other=m.syntheticExecution('b','g:a');
 const grant=m.syntheticGrant(),input=m.syntheticInput(),output=m.syntheticOutput(),acknowledgment=m.syntheticAcknowledgment();
 const expected={grant,input,output,execution};
 const sign=c=>m.createExecutorReceipt(c,keys.privateKey,keys.publicKey);
 const json=JSON.stringify;
 const verify=r=>verifyInteropV02Receipt(json(r),keys.publicKey).ok;
 const unknown=()=>m.createExecutorClaim({grant,input,execution,outcome:'unknown'});
 const failed=()=>m.createExecutorClaim({grant,input,execution,output,outcome:'failed'});
 const execCheck=(r,e=expected)=>m.validateGrantexExecutorReceipt(json(r),keys.publicKey,e);
 const ack=(prior,ex=execution)=>sign(m.createAcknowledgmentClaim({priorReceipt:prior,execution:ex,acknowledgment}));
 const ackCheck=(a,p,ex=execution)=>m.validateExecutorAcknowledgmentReceipt(json(a),keys.publicKey,{priorReceipt:p,execution:ex,acknowledgment});
 const row=[]; const add=(test,want,got)=>row.push({test,want,got,pass:want===got});
 const signedUnknown=sign(unknown()), validAck=ack(signedUnknown);
 add('valid prior',true,execCheck(signedUnknown).ok);
 add('valid acknowledgment',true,ackCheck(validAck,signedUnknown).ok);
 add('distinct action event IDs',true,unknown().event_id!==m.createExecutorClaim({grant,input,execution:other,outcome:'unknown'}).event_id);
 add('distinct acknowledgment event IDs',true,validAck.claim.event_id!==ack(sign(m.createExecutorClaim({grant,input,execution:other,outcome:'unknown'})),other).claim.event_id);
 add('cross-attempt observation rejected',false,execCheck(signedUnknown,{...expected,execution:other}).ok);
 add('failed output bound',true,execCheck(sign(failed())).ok);
 add('failed output differs',false,execCheck(sign(failed()),{...expected,output:{different:true}}).ok);
 add('failed output expectation absent',false,execCheck(sign(failed()),{...expected,output:undefined}).ok);
 const malformedFailed=failed();malformedFailed.executor_assertion.output.digest='bogus';
 add('failed output digest malformed',false,execCheck(sign(malformedFailed)).ok);
 const noOutput=failed();delete noOutput.executor_assertion.output;
 add('failed without output',true,execCheck(sign(noOutput),{...expected,output:undefined}).ok);
 for(const [label,mutate] of [
 ['wrong prior profile',p=>p.executor_assertion.profile='unrelated.profile'],
 ['wrong prior action',p=>p.action_type='unrelated.action'],
 ['wrong prior role',p=>p.receipt_role='client_observed'],
 ['wrong prior status',p=>p.status='exported'],
 ['unknown with output',p=>p.executor_assertion.output=failed().executor_assertion.output],
 ]){const p=unknown();mutate(p);const r=sign(p),a=ack(r);assert(verify(r)&&verify(a));add(label,false,ackCheck(a,r).ok);}
 add('wrong prior attempt',false,ackCheck(validAck,signedUnknown,other).ok);
 const otherUnknown=sign(m.createExecutorClaim({grant,input,execution:other,outcome:'unknown'}));
 add('other prior envelope',false,ackCheck(validAck,otherUnknown).ok);
 add('non-unknown prior',false,ackCheck(ack(sign(failed())),sign(failed())).ok);
 // Exact envelope linkage is to the JCS envelope, not transport JSON whitespace or canonical signed claim alone.
 const reordered={public_key_id:signedUnknown.public_key_id,signature:signedUnknown.signature,claim:signedUnknown.claim};
 add('reordered envelope keys retain linkage',true,ackCheck(validAck,reordered).ok);
 const variant={...signedUnknown,signature:signedUnknown.signature.replace(/=+$/,'')};
 assert.notEqual(variant.signature,signedUnknown.signature);assert.deepEqual(Buffer.from(variant.signature,'base64'),Buffer.from(signedUnknown.signature,'base64'));assert(verify(variant));
 add('signature spelling variant cannot substitute for exact envelope',false,ackCheck(validAck,variant).ok);
 add('new acknowledgment can bind spelling variant explicitly',true,ackCheck(ack(variant),variant).ok);
 // New coverage: use strict relying-party admission criterion, not a claim that the fixture promises it.
 for(const [label,mutate] of [
 ['mismatched prior grant',p=>p.executor_assertion.grant.digest='sha256:'+'0'.repeat(64)],
 ['mismatched prior input',p=>p.executor_assertion.input.digest='sha256:'+'0'.repeat(64)],
 ['malformed prior authority',p=>p.executor_assertion.authority_checks.caps='invalid'],
 ['embedded prior grant token',p=>p.executor_assertion.grant.token='synthetic-test-only'],
 ]){const p=unknown();mutate(p);const r=sign(p),a=ack(r);assert(verify(r)&&verify(a));add(label+' (strict relying-party criterion)',false,ackCheck(a,r).ok);assert.equal(execCheck(r).ok,false);}
 results.push({name,total:row.length,passed:row.filter(x=>x.pass).length,corePassed:row.slice(0,21).filter(x=>x.pass).length,coreTotal:21,rows:row});
}
console.log(JSON.stringify(results,null,2));
