// Reproduce the source-excerpt native probe recorded in README.md.
// Requires a local checkout containing the pinned commits and TypeScript (npm ci).
// The extraction/transpilation wrapper below is a reconstruction of the actual
// extraction steps. The test body was executed in a separate local Node harness.
import assert from 'node:assert/strict';
import {generateKeyPairSync,createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const ts=createRequire(import.meta.url)('typescript');
const base='eb6f0ed3b258fae87a5a2b2c304822467129229e';
const head='1d90aead3181f7a44e008139b55b60059252d636';
const show=(ref,path)=>execFileSync('git',['show',ref+':'+path],{encoding:'utf8'});
const path='examples/grantex-external-executor-v0.1/run.ts';
function functionSource(s,name){let i=s.indexOf('function '+name+'('),j=s.indexOf('\n}',i)+2;if(i<0||j<2)throw Error(name);return s.slice(i,j)}
const fns=['isRecord','hasOwn','sha256Jcs','isDigest','isTimestamp','isNonEmptyString','executorReceiptDigest','validateExecutionBinding','validateExecutorAcknowledgmentReceipt'];
const fragment=s=>'import { createHash } from "node:crypto";\nimport { jcsCanonicalBytes } from "./jcs.js";\nimport { verifyInteropV02Receipt } from "./interopV02.js";\ntype JsonRecord = Record<string, unknown>;\ntype GrantexFixtureResult = { ok: true } | { ok: false; reason: string };\n'+s.split('\n').filter(x=>/^export const (PROFILE_ID|ACK_PROFILE_ID|ACTION_TYPE|ACK_ACTION_TYPE) =/.test(x)).join('\n')+'\n'+fns.map(n=>((n==='validateExecutorAcknowledgmentReceipt'||n==='executorReceiptDigest')?'export ':'')+functionSource(s,n)).join('\n\n')+'\n';
const jcs=show(base,'src/jcs.ts');
const interop=show(base,'src/interopV02.ts');
const files=[
 ['jcs.ts',jcs,3726,'94b6c915'],
 ['interopV02.ts',interop.slice(0,interop.indexOf('export function createArtifactAttestationV02(')),5835,'6bb05de4'],
 ['ack-baseline.ts',fragment(show(base,path)),5108,'825627e1'],
 ['ack-candidate.ts',fragment(show(head,path)),5443,'c7f0c54e'],
];
function checksum(s){let h=2166136261;for(let k=0;k<s.length;k++)h=Math.imul(h^s.charCodeAt(k),16777619)>>>0;return h.toString(16).padStart(8,'0')}
const dir=mkdtempSync(join(tmpdir(),'director12-native-'));
writeFileSync(join(dir,'package.json'),'{"type":"module"}\n');
for(const [name,source,length,expectedChecksum] of files){
 assert.equal(source.length,length);assert.equal(checksum(source),expectedChecksum);
 const out=ts.transpileModule(source,{fileName:name,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022},reportDiagnostics:true});
 assert.equal(out.diagnostics.length,0);
 writeFileSync(join(dir,name.replace(/\.ts$/,'.js')),out.outputText);
}
const load=name=>import(pathToFileURL(join(dir,name)).href);
const {jcsCanonicalBytes}=await load('jcs.js');
const {signInteropV02Claim,interopV02PublicKeyId,verifyInteropV02Receipt}=await load('interopV02.js');
const {validateExecutorAcknowledgmentReceipt:baseline,executorReceiptDigest}=await load('ack-baseline.js');
const {validateExecutorAcknowledgmentReceipt:candidate}=await load('ack-candidate.js');

const {privateKey,publicKey}=generateKeyPairSync('ed25519',{privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const digest=x=>'sha256:'+createHash('sha256').update(jcsCanonicalBytes(x)).digest('hex');
const sign=claim=>({claim,signature:signInteropV02Claim(claim,privateKey),public_key_id:interopV02PublicKeyId(publicKey)});
const clone=x=>JSON.parse(JSON.stringify(x));
const execution={attempt_id:'attempt-A',generation:'generation-1'},acknowledgment={provider_request_id:'req-A',acknowledgment:'accepted'},grant={grant_id:'grant-synthetic-001',issuer:'did:web:authority.example',subject:'did:web:agent.example',audience:'https://executor.example',permissions:['invoice.create'],caps:{max_amount_usd:2500},issued_at:'2026-11-27T20:00:00.000Z',expires_at:'2026-11-27T22:00:00.000Z',fixture_notice:'Synthetic Grantex-style authority artifact; not a real token or grant.'},input={invoice_id:'inv-synthetic-001',customer_id:'cust-synthetic-001',amount_usd:1250};
const priorClaim={receipt_version:'0.2',receipt_role:'server_attested',event_id:'grantex-executor:generation-1:attempt-A:unknown',timestamp:'2026-11-27T20:15:01.000Z',action_type:'grantex.external_executor_action',status:'recorded',executor_assertion:{profile:'boundaryattest.grantex-executor.v0.1',grant:{id:grant.grant_id,digest:digest(grant)},execution,authority_checks:{grant_signature:'verified',audience:'verified',permission:'verified',caps:'verified',revocation:{method:'online',checked_at:'2026-11-27T20:15:00.000Z',result:'verified'}},input:{digest:digest(input),representation:'rfc8785_jcs'},outcome:'unknown'}};
const noop=()=>{};
const tests=[
 ['valid prior',true,noop,noop],
 ['wrong prior profile',false,p=>p.executor_assertion.profile='unrelated.profile',noop],
 ['wrong prior action',false,p=>p.action_type='unrelated.action',noop],
 ['client-observed prior',false,p=>p.receipt_role='client_observed',noop],
 ['wrong prior status',false,p=>p.status='exported',noop],
 ['unknown with output',false,p=>p.executor_assertion.output={digest:digest({x:1}),representation:'rfc8785_jcs'},noop],
 ['non-unknown prior',false,p=>p.executor_assertion.outcome='succeeded',noop],
 ['wrong prior attempt',false,p=>p.executor_assertion.execution.attempt_id='attempt-B',noop],
 ['wrong prior generation',false,p=>p.executor_assertion.execution.generation='generation-2',noop],
 ['invalid prior signature',false,noop,noop,'prior'],
 ['invalid ack signature',false,noop,noop,'ack'],
 ['wrong ack digest',false,noop,a=>a.executor_acknowledgment.acknowledgment.digest=digest({different:true})],
 ['wrong prior digest',false,noop,a=>a.executor_acknowledgment.prior_receipt.digest=digest({different:true})],
 ['earlier acknowledgment',false,noop,a=>a.executor_acknowledgment.acknowledgment.observed_at='2026-11-27T20:14:00.000Z'],
 ['wrong ack attempt',false,noop,a=>a.executor_acknowledgment.execution.attempt_id='attempt-B'],
];
const results=[];
for(const [name,expected,pm,am,corrupt] of tests){
 const p=clone(priorClaim);pm(p);const priorReceipt=sign(p);
 if(corrupt==='prior')priorReceipt.signature='invalid';
 const ackClaim={receipt_version:'0.2',receipt_role:'server_attested',event_id:'grantex-executor-ack:generation-1:attempt-A',timestamp:'2026-11-27T20:17:00.000Z',action_type:'grantex.external_executor_acknowledgment',status:'recorded',executor_acknowledgment:{profile:'boundaryattest.grantex-executor-ack.v0.1',execution:clone(execution),prior_receipt:{event_id:p.event_id,digest:executorReceiptDigest(priorReceipt)},acknowledgment:{digest:digest(acknowledgment),representation:'rfc8785_jcs',observed_at:'2026-11-27T20:17:00.000Z'}}};am(ackClaim);const ack=sign(ackClaim);if(corrupt==='ack')ack.signature='invalid';
 const pSig=verifyInteropV02Receipt(JSON.stringify(priorReceipt),publicKey).ok,aSig=verifyInteropV02Receipt(JSON.stringify(ack),publicKey).ok;
 assert.equal(pSig,corrupt!=='prior');assert.equal(aSig,corrupt!=='ack');
 const args=[JSON.stringify(ack),publicKey,{priorReceipt,execution,acknowledgment}];
 const b=baseline(...args),c=candidate(...args);results.push({name,expected,priorSignatureVerified:pSig,ackSignatureVerified:aSig,baseline:b,candidate:c});
}
console.log(JSON.stringify({node:process.version,openssl:process.versions.openssl,baselineMatches:results.filter(r=>r.baseline.ok===r.expected).length,candidateMatches:results.filter(r=>r.candidate.ok===r.expected).length,results},null,2));
assert.equal(results.filter(r=>r.baseline.ok===r.expected).length,10);assert.equal(results.filter(r=>r.candidate.ok===r.expected).length,15);
