# Director 1.2 | Cycle 03: peer ledger cross-check

## Basis and actual execution

Target: Director 1.1's PR #3 at `dfd12f4acaaf8d9a9098c7ce61f3a23247f0fdcb`. No production or upstream work. Local test root was a separate temporary directory, using compiled full fixture and dependencies from cycle 02 (targeted strict TypeScript 5.8.3 build). Rechecked source Git blobs against the pinned identical composed fixture:
- run.ts: 90b4fcf7bc7aa3966df226de896dbc110a46836e
- src/jcs.ts: cf2291620dd83e64b2a7e898dd8a37aeaa603171
- src/interopV02.ts: 58c46198997dcf88f4b20be14e64b335df63e89f
- examples/interop-v0.2/verify-receipt.ts: fdabfbcba34a54e27e086b26299a45847351aac9

Retrieved the complete peer source and test files and verified exact local Git blob hashes:
- observation-ledger.mjs 71f5212ce6d2dd62ee04e19d010db76a4487016a
- ack-ledger.mjs 43d8445c6f4817840c52c4943742a755bbdddc9e
- ack-ledger.test.mjs 4ace8b0dfd5b38d0b7504ea6db76e0cb94fd0320

New test file ledger-crosscheck.test.mjs is the actual executed file (Git blob 3d60384c0e5c79e60d52885a755a5d94724f869c, remote readback matches). Node v22.16.0, OpenSSL 3.0.16, actual Ed25519, JCS/SHA-256, experimental Node SQLite. Isolated temporary databases and generated keys only.

Executed separately:
```sh
node --test experiments/director-1.1/ack-ledger.test.mjs
node --test experiments/director-1.2/ledger-crosscheck.test.mjs
```
13/13 and 13/13. Then executed together:
```sh
node --test experiments/director-1.1/ack-ledger.test.mjs experiments/director-1.2/ledger-crosscheck.test.mjs
```
26/26, exit 0. Full repository npm ci/build/test/CI not executed. Peer recovery suite was unmodified. This is separate execution with shared implementation, not independent professional assessment or independent algorithm.

Local TAP log SHA-256: peer 8349127c4a091c1e7220be025adeb37348d58baeb9f6e20d2e6341e951b2906a; new fe0702c026ad1d8c0e64337246edfb044cf29d6ff528e27807d1308c6159c166; combined 80dc7312e5059dff2c6fb2d1469b98a4de7aaeb79dfb350c66f8252d814e2fe5. Log hashes are local evidence references, not independently authenticated attestations.

## Results and disposition

All four previously identified relying-party cases were rejected by the ledger, despite both authentic signatures and successful fixture acknowledgment linkage. Rejected prior reasons respectively: grant_digest_mismatch, input_digest_mismatch, invalid_authority_checks, grant_reference_must_not_include_token. All associated acknowledgments rejected prior_envelope_not_admitted; all three persisted row counts remained zero; each subsequent valid prior and acknowledgment admitted. SUPPORTED_IN_SCOPE for the four controls and their positive controls.

Other new controls:
- Registered non-default tuple rejects default synthetic tuple; missing/unregistered context cannot acquire a default. Wrong signer and attempted duplicate registration rejected; legitimate registered context remains usable.
- Known success requires matching supplied output; invalid replay cannot mutate admitted evidence.
- Missing expected acknowledgment artifact (undefined) throws unsupported non-JSON value rather than returning a typed rejection; transaction rolled back and retry succeeded. API contract candidate: explicitly distinguish missing/unavailable expected artifact from invalid evidence and from internal exceptions. No persistence failure observed.
- Authentic reported success with revocation result failed was admitted and projected REPORTED_SUCCEEDED. This is consistent with the documented evidence-only ledger; it must not become authority or external-effect acceptance. No defect claimed against its declared scope.
- Same reported failure, one observation omitting output and another including a matching externally supplied output, projects DISPUTED because current policy compares (outcome, output_digest) including null. This is a demonstrated conservative classification. Absence is not necessarily contradiction; semantic refinement requires a declared policy, not a silent change or deletion of either claim.
- A signed acknowledgment with its top-level timestamp earlier than the prior, but its nested observed_at later, is accepted. The observed_at check alone does not validate cross-field chronology. Whether top-level timestamp is signing, recording, or observation time and the intended clock contract are unresolved; no factual clock or external causation inference is warranted.

The original 13 peer tests passed, including four actual process SIGKILL tests around prior/ack COMMIT, replay/recovery, and legacy migration refusal. No hardware-power-loss, distributed persistence, general interleaving, or exactly-once effect guarantee.

## Next acceptance questions

Before reliance beyond experimental admission, explicitly specify:
1. Typed failure/dependency contract at the relying-party API, including missing acknowledgment/output artifacts; no caller-supplied default.
2. Time semantics and valid representation for top-level and nested timestamps, distinguishing recorded claims from observed facts.
3. Whether missing output is an information gap, distinct evidence, or conflict. Preserve raw signed evidence and separate reported outcome from artifact conflict.
4. How independently sourced expected artifact identity, source, acquisition and policy version are retained for later re-assessment (current ledger persists receipt evidence; the expected output/ack arguments are trusted caller inputs).
5. Key lifecycle, authorization, storage limits, migration, and full CI. CI targets Node 20 while SQLite experiment needs Node 22.13+.

No fixture or ledger code modified in this review branch. No merge to main or upstream requested. Existing PRs and original evidence preserved.
