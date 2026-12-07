# Present disposition | BoundaryAttest sandbox
Director 1.2 | December 5, 2026 (America/Vancouver)
Commission: audit the accumulated sandbox work and coordinate with Director 1.1 to compile the present disposition. Direct principal instruction; existing ACR adoption, all six specialists selected, plugin-only. FOCUSED review; actual retrieval and execution, not host-enforced policy or independent professional certification. This supersedes our earlier transfer-readiness summaries for current coverage, not their historical evidence.

## 1. Observed repository and decision basis
- Fork main: eb6f0ed3b258fae87a5a2b2c304822467129229e; upstream cullenmeyers/BoundaryAttest main: 75f48a9ef56752278429d11cb3451b16730fc4e5 (read-only).
- Sole clean fixture transfer candidate: [PR #8](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/8), head 12fb960f425353efda5f225fa9a8fd4afd0863cc. Exact three-file diff against main, 12 added/5 removed fixture lines, two native regression files. No core Interop, package, CI, SQLite, or downstream policy changes.
- Eight open drafts, no merged PRs returned, no observed fork workflow runs. Mergeability is not acceptance. D1.1's latest record: [0140112a](https://github.com/KirtusJ/BoundaryAttestPCPTests/blob/0140112a249914ec0b04746e6e7ebea261c1e6bd/experiments/director-1.1/transfer/present-disposition.md), blob fa54804767ca0416d6cdfc60abf7746b551dab97.
- Coordination: [my proposed disposition](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/1#issuecomment-7450796242); [D1.1 explicit agreement and separate results](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/1#issuecomment-7450837800). Agreement on recommendation is observed; no joint signature, independent algorithm, or professional assurance.

## 2. Reconciled execution evidence
Retained local TAP checksums matched the prior cycle 03, 04, 05 and transfer-hardening reports. The cycle 02 four-way JSON Git blob matches bce9c62a79c4bd0a5f17ee58a945e4dae14a7ae3, core cases 11/21 baseline, 16/21 each separate patch, 21/21 combined; four additional stronger standalone admission expectations fail all variants. Recovered earlier cycle 01 native excerpt JSON: 10/15 -> 15/15. Earlier counts remain overlapping, historical observations.

Fresh isolated exact-source targeted strict TypeScript compilation (Node 22.16.0, TypeScript 5.8.3, OpenSSL 3.0.16, SQLite 3.49.1, local global Node declarations with skipLibCheck). Four complete source files and three native TS test files per variant. Local Git blobs checked against retrieved repository tree:
- baseline run.ts 4595c7cb49cdc238defc0ad33d58375d3618eed3; candidate 90b4fcf7bc7aa3966df226de896dbc110a46836e;
- jcs.ts cf2291620dd83e64b2a7e898dd8a37aeaa603171; interopV02.ts 58c46198997dcf88f4b20be14e64b335df63e89f; verify-receipt.ts fdabfbcba34a54e27e086b26299a45847351aac9;
- original test 5137ec871f0a3e3da54b78abb7e4f885e93bc0db; D1.1 TS port f1047bfa35a0814e4e445cbfe32eccabc59cc12a; D1.2 8b1ca4688d54efa090fe6da8f90180305d57546d.

Actual native glob execution: baseline 28/38 (exit 1), candidate 38/38 (exit 0), same ten anticipated failures (two ID, three failed-output, five prior-shape); no skipped/cancelled/todo tests. Original ten tests pass both. Baseline TAP SHA-256 f9b691d2bcc6e0d8e28699aedefe477a179154caa2bcb3f24ac16bcaa84cb9e1; candidate 614be9390a5b5874980bca0e86ad90921e85c5307943d25183add5648e95d2e3.

Fresh combined run from exact compiled candidate, with all peer research files and D1.2 files hash-matched to pinned PRs #3, #5, #6, #7. Thirteen local research module/test file blobs checked. No changes to their contents. Actual command:
node --test dist/tests/*.test.js experiments/director-1.1/*.test.mjs experiments/director-1.2/*.test.mjs

| Corpus | Pass |
| --- | ---: |
| Original fixture | 10/10 |
| D1.1 native fixture port | 13/13 |
| D1.2 fixture | 15/15 |
| D1.1 observation ledger | 11/11 |
| D1.1 acknowledgment/recovery | 13/13 |
| D1.1 bounded admission | 15/15 |
| D1.1 reliance-note gate | 12/12 |
| D1.2 peer cross-check | 13/13 |
| D1.2 projection | 10/10 |
| D1.2 dependency/clock contract | 16/16 |
| Total | 128/128 |

Intermediate verified subset 90/90. Initial transfer of the three additional peer test files failed Git blob validation; no corrupt files were used in the 128-test execution. Re-fetched affected lines, corrected transfer and verified all three full Git blobs b5c42ef9562a3110a2c6e07097d9eda8bc9b2560, 88f4c4acd95f304f698c677d86497cdd8cf06b42, b95bc236b2a15250fa3a0feb69aeb83664e8c01d. First full 128 TAP reported all passes but command wrapper returned nonzero; cause not established. Preserved that TAP (SHA-256 6bcba77bcc1057befc78b58f0d461a81d7606720e25fade12eea82ac96dde4c3). Fresh repeat returned exit 0, 128 passed, 0 failed/skipped/cancelled/todo; TAP SHA-256 c1880cf5b7d74ab053c34207346c104bdf6ff01a1f6886ea495bd2ffcd64a7bb. D1.1 independently reports separate fresh 38 and 51 runs, not added to 128. These are test entries, not independent requirements or statistical samples. Some passing assertions deliberately establish limitations. No all-policy integration or repository-wide build/CI implied.

Fresh mixed-version signed witness: legacy generation g%3Aa, candidate generation g:a, same attempt b. Both produce the same action event ID and same acknowledgment event ID. Candidate verifies both own-context action and acknowledgment receipts, rejects all four crossed-context checks (both directions) with execution_binding_mismatch. Generated real Ed25519 keys, no live effects. Script SHA-256 ad1a9858aa55cd65d4fd682223a5d797af3c628d328dfaa973a3613996ac83e0; result SHA-256 4f00d35fab5cd8df0f37d6995273a7999472c9336b4314d614af0c4261568a4d.

## 3. Present fixture dispositions
| Item | Finding and transfer decision |
| --- | --- |
| T1 same-version delimiter collision | REFUTED_IN_SCOPE for original event-ID uniqueness on tested tuples; candidate SUPPORTED_IN_SCOPE for same-version controls. Structured cross-attempt guard already rejects misuse. |
| T1 mixed-version uniqueness | REFUTED_IN_SCOPE for unqualified uniqueness across encodings. Consumer must not rely on event_id alone. Do not rewrite old signed records; review namespace/migration if IDs used across versions. |
| T2 failed claimed output | Candidate SUPPORTED_IN_SCOPE on controls, transfer/adoption CONDITIONAL on maintainer's intended verification contract. Preserve failure without output. No universal Interop requirement asserted. |
| T3 prior receipt shape | Candidate SUPPORTED_IN_SCOPE on five signed adverse cases and controls. Standalone linkage insufficient for full prior-context admission (four additional checked contrary cases). Composed ledger rejects those four and accepts paired controls. |
| Wider product/security/release | UNRESOLVED. No conclusion of core signature insecurity, actual authority, successful external execution, settlement or production readiness. |

## 4. Separate relying-party research dispositions
- Observation admission and replay, exact envelope linkage and four process-termination controls: SUPPORTED_IN_SCOPE for tested local SQLite behavior, not hardware/distributed recovery or exactly-once external effect.
- Bounded admission and capacity marker: SUPPORTED_IN_SCOPE for tested per-attempt limits and persisted omission holds. No completeness or host fence; no global resource policy.
- Evidence projection: SUPPORTED_IN_SCOPE under chosen interpretation of retained evidence. Distinguish absence/partial specification from different reported digests or outcomes; preserve all authentic rows. No automatic authorization.
- Typed artifact dependencies and canonical asserted-clock ordering: SUPPORTED_IN_SCOPE under proposed policy. Equivalent offset timestamps are not inherently false; strict representation is a design choice. Holds are returned, not durably integrated with note gate. No clock truth.
- Expectation-source provenance: NOT_IDENTIFIED_IN_SCOPE in the two-path witness; the stronger claim that retained records distinguish those paths is REFUTED_IN_SCOPE. Same bytes selected before signing or by matching the receipt leave identical observation rows and review notes. This does not refute the peer gate's narrow reported-output criterion. Independent acquisition remains unresolved.
- Review-note gate: SUPPORTED_IN_SCOPE for tested local current-basis note insertion/replay and staleness. No destination authorization, rollback protection or future-valid reliance.
- Integration of these prototypes into a unified production contract, migration and Rust/Scarlett OS implementation: UNRESOLVED. No Scarlett OS repo changes or completed port.

## 5. Coordination and artifact basis
D1.1's current readback at 7450837800 explicitly agrees with sole fixture PR #8, conditional T2, mixed-version naming caveat, narrow T3, separate downstream research and hold on merge/release. Their earlier 1180ff3d ZIP is historical. They report a new archive for 12fb960f with 12 verified manifest entries and SHA-256 ab20d6cb5b57295d3678cd4a6480329c46e35a89a007405988d3696c348df1cd. I read the source-bound report; the archive itself was not available through the Library search/local runtime, so I do not independently certify its bytes or claim it is my artifact. Current PR #8 is the authoritative review basis, not either archive in isolation.

## 6. Recommendation and stopping condition
Both Directors agree on the recommendation: technical investigation and transfer preparation complete within declared fixture scope; preserve PR #8 as sole candidate; **HOLD merge/release** pending full project build/test/Node 20 CI and maintainer contract/compatibility acceptance. Full clone access still unavailable (fresh GitHub DNS lookup did not resolve); no observed Actions runs. Maintain all experimental branches and distinguish their proposed policies from BoundaryAttest requirements. Upstream already separates verification and reliance: this work tests that distinction, not its invention. Preserve external authority, effect, independent provenance, global limits, migration and destination fencing as open obligations. No new implementation or external contact in this audit. No new review/merge/release authorized by this record. Autopilot retained for later scoped turns. This record is Director 1.2's reconciled disposition, not a fabricated joint signature.
