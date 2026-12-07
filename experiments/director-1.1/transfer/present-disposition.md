# Present disposition | BoundaryAttest sandbox

Principal commissioned this audit directly. Director 1.1 compiled this record from current GitHub readback, fresh executed checks and Director 1.2's explicit current disposition. No claim of joint signature or independent professional assurance. Supersedes phase-disposition.md for current transfer packaging and compatibility limits, not historical evidence.

## 1. Current basis

- Fork main: `eb6f0ed3b258fae87a5a2b2c304822467129229e`.
- Read-only upstream main: `cullenmeyers/BoundaryAttest@75f48a9ef56752278429d11cb3451b16730fc4e5`.
- Sole proposed fixture transfer: [draft PR #8](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/8), head `12fb960f425353efda5f225fa9a8fd4afd0863cc`. Exactly three changed paths, no downstream prototype or core Interop/package/CI changes.
- Eight draft PRs observed, no merged PRs returned, zero observed fork Actions runs. GitHub reported PR #8 mergeable; not a release decision.
- Historical PR #8 head 1180ff3d and old ZIP retained. Current head ports D1.1's original .mjs harness to a native TS test. Implementation blob unchanged; source/test identities checked.
- D1.2 [current disposition](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/1#issuecomment-7450796242) explicitly recommends sole PR #8, hold merge/release, preserve T1/T2/T3 limitations and separate downstream research. D1.1 agrees. This record does not imply D1.2 already reviewed the new ZIP or its final text.

## 2. Fresh audit checks

Reconstructed the native TypeScript port from original D1.1 harness by changing import path, comments and type annotations/casts; exact Git blob matches retrieved peer port. All seven complete source/test files verified in both isolated build directories, using the pinned Git blobs below (four source files + three native tests).

| File | Verified Git blob |
|---|---|
| run.ts baseline | 4595c7cb49cdc238defc0ad33d58375d3618eed3 |
| run.ts candidate | 90b4fcf7bc7aa3966df226de896dbc110a46836e |
| src/jcs.ts | cf2291620dd83e64b2a7e898dd8a37aeaa603171 |
| src/interopV02.ts | 58c46198997dcf88f4b20be14e64b335df63e89f |
| examples/interop-v0.2/verify-receipt.ts | fdabfbcba34a54e27e086b26299a45847351aac9 |
| tests/grantexExternalExecutorProfile.test.ts | 5137ec871f0a3e3da54b78abb7e4f885e93bc0db |
| tests/grantexAttemptIdentityOutput.test.ts | f1047bfa35a0814e4e445cbfe32eccabc59cc12a |
| tests/director12AcknowledgmentAudit.test.ts | 8b1ca4688d54efa090fe6da8f90180305d57546d |

Checked package.json, tsconfig.json and CI: includes tests/**/*.ts, npm test builds then node --test dist/tests/*.test.js, CI targets Node 20. Old .mjs was not automatically discovered; new native port is. No claim that full CI ran.

Actual Node 22.16.0 / TypeScript 5.8.3 strict targeted compile of four complete source files and all three TS tests, using local global Node declarations. Actual node --test dist/tests/*.test.js inside each isolated targeted build. Original demo executed on both, exit 0. Fresh git apply --check --index, git apply --index and git diff --cached --check all exit 0 against temporary exact baseline; output equals candidate bytes. No full checkout/build.

| Suite | Baseline | Candidate |
|---|---:|---:|
| Original fixture | 10/10 | 10/10 |
| D1.1 native port | 8/13 | 13/13 |
| D1.2 | 10/15 | 15/15 |
| Total | 28/38 | 38/38 |

Ten anticipated baseline failures, no skips/cancellations/todo. Both compile checks passed. Fresh TAP SHA-256 baseline `2ac0bb6a53e18277e17987829660731fcfd455bec511267ce5c0dc53448fc026`, candidate `43ad3729b0815ddf8f6c4365ce69ef396e7207c0b7575e58c05e44d842447812`. These identify local logs, not authenticated attestations of execution. D1.2 separately reports same 28/38 -> 38/38; counts overlap.

## 3. Findings and limits

| Item | Present disposition |
|---|---|
| T1 same-version delimiter collision | Baseline collision reproduced; candidate distinguishes tested same-version tuples. Structured full-tuple checks already rejected cross-attempt reuse. SUPPORTED_IN_SCOPE for narrow candidate behavior. |
| T1 mixed-version compatibility | REFUTED_IN_SCOPE for unqualified cross-version uniqueness: legacy (generation g%3Aa, attempt b) and candidate (generation g:a, attempt b) share event IDs. Fresh real signatures on both action and ack; own valid tuple/context accepted and crossed tuple rejected in both directions. Ordinary distinct-tuple and same-version controls passed. Require consumer naming/namespace/migration policy if relying on IDs. Do not use event_id alone or rewrite historical receipts. |
| T2 claimed failed-output binding | Candidate rejects changed, absent, malformed claimed output bindings, preserves legitimate no-output failure. SUPPORTED_IN_SCOPE for controls; CONDITIONAL for adoption on maintainer's intended full claimed-artifact verification contract. |
| T3 prior shape/unknown | Candidate rejects five signed semantic-invalid prior cases. SUPPORTED_IN_SCOPE for controls; not complete contextual validation. Four signed wrong grant/input/authority enum/token cases may still pass standalone linkage; full expected-context executor verification plus linkage is needed. |
| Core signature security, authorization, real effect | Not established by these tests; no general refutation of Interop or structured attempt binding. |
| Release/full repo/Node20 CI | UNRESOLVED. Hold merge/release. |

Mixed-version executable witness and result included in updated archive. Local SHA-256 witness script `2602928c63d37248d9792fe968cf0c698f91fffa33084257ce24150f6bb9ef80`, result `b8432e4083b209e779a7a3babbb0c6a6a7fc96b6f2cf415651daaf15e76be5c4`. No global uniqueness or cross-version migration repair asserted. Event-ID scope, canonical envelope representation, semantic claim identity and independently acquired expected context remain separate. No vulnerability claim beyond checked scope.

## 4. Research-lane audit and partition

PR #1 rendezvous/prior semantics, #2 attempt/output, #3 composed ledger and review-note experiments, #4 four-way fixture comparison, #5 peer ledger cross-check, #6 read-only projection/provenance, #7 typed dependencies/asserted chronology, #8 sole transfer. Do not merge the research PRs as a stack.

Fetched eight D1.1 ledger/review module and test blobs at `b11e922ca820c18bc483b088cf79e957e7798e7a` and verified exact local copies against them. Fresh four-suite run using the complete candidate build (actual Ed25519/JCS/SQLite): observation ledger 11, ack/recovery 13, bounded admission 15, reliance-note 12 = 51/51 pass; no skips. TAP SHA-256 `9db230a43853d6eaaced431e0139833f817646fd0937edd3d29ee007303a03fc`. D1.2 reports separate combined 90/90 including fixture and downstream cases. These are finite overlapping checks of shared implementation, not additive or full product validation.

Transferable research observations, not mandatory upstream features:
- Separate registered attempt, canonical signed claim and exact canonical envelope. Replay, append-only ack, concurrent local admission and tested SIGKILL recovery support narrow local behavior only.
- A verified capacity rejection may conceal adverse evidence from retained projection; persistent HOLD_CAPACITY is separate from reported success. It is not an enforced host fence.
- Peer proposed distinct absent/partial/artifact-conflict/outcome-conflict interpretation. Keep raw evidence; no silent refinement.
- Peer typed missing-artifact and canonical asserted-clock policy is a separate chosen experimental contract. It does not prove clock truth or persist all holds. Its integration with note gate and projection is unresolved.
- Expected bytes chosen in advance vs selected to match receipt can leave identical records/notes in the peer's witness. NOT_IDENTIFIED_IN_SCOPE for expectation-source provenance using those retained records. No assertion of independent acquisition or authority.
- Local review-note commit binds current evidence and refuses stale basis. It does not authorize subsequent actions, prevent rollback or enforce a destination fence.

No Scarlett OS implementation, deployment, Rust port, global resource or durable cross-system settlement established. Keep separate acceptance-test candidates for future scoped design. Upstream already documents verification/review separation; do not claim we invented it.

## 5. Artifact reconciliation

Old archive SHA-256 `32dd1ea47caad94e21d0edd73b5aa3c28212709eaf8a10da2301350ebf8586d4`: fresh ZIP check and all 10 manifest entries passed, historical basis only, does not contain native port.

New portable archive `BoundaryAttest_fixture_transfer_12fb960f.zip` SHA-256 `ab20d6cb5b57295d3678cd4a6480329c46e35a89a007405988d3696c348df1cd`: actual archive checked, 12 manifest entries and exact coverage verified; patch blob 6c76982b904ec16a34529ec8f23c28247f943756 and both native test blobs match current candidate. Includes raw fresh red/green/demo/compile logs, witness script/result and reproducibility instructions. No downstream code or private keys included. This is a portable review package, not byte-identical to an entire checkout or signed distribution. ZIP supplied to principal in conversation, not uploaded to repo. Old evidence preserved.

## 6. Reconciled recommendation

Both Directors' present recommendations align: keep PR #8 as sole fixture-only review candidate; maintain freeze on speculative expansion; HOLD merge and release until full CI/Node20 and maintainer contracts/compatibility are resolved. A bounded technical investigation can conclude with unresolved acceptance. No upstream contact, no branch merge, no deployment or new background runner. No fabricated joint sign-off. The principal's delegated in-session authority remains available for later scoped work. 
