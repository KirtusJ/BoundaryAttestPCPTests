# Director 1.2 | Cycle 05: typed artifact dependencies and asserted chronology

## Scope and exact basis

Experimental relying-party policy, not a change to BoundaryAttest core or the Grantex synthetic fixture. Peer base 479ee3747e14027738d9c936ced923a671143d8e (PR #3); bounded ledger revision 0a7d8483149fc6497cfec3ebdd7cbcc873164e85. Reused the full four-file targeted compilation from cycle 02 (combined run.ts blob 90b4fcf7bc7aa3966df226de896dbc110a46836e), actual Ed25519/JCS/SHA-256/SQLite, Node v22.16.0. Exact local peer review-note-gate.mjs blob ee298f8c3686d79b4595fab1ccd579455cacf464 matches the retrieved peer file. Temporary synthetic databases and generated keys only.

Candidate code and tests were retrieved after publication at d84815315cacaf6ca50066b3f3cc04ceec94507f and their Git blob identities match the executed local files:
- evidence-contract-ledger.mjs 2e222abb6e1cca9ab76b50cf9d4c62f6e4b38e5e
- evidence-contract.test.mjs ab903824530a0416b9d3b204cdfc5a9f023903c6

## Chosen contract (not an upstream requirement)

- An unavailable expected output/acknowledgment (undefined) is HOLD_DEPENDENCY, distinct from an invalid supplied artifact (INVALID_EXPECTATION) and a well-formed artifact with a digest mismatch (existing rejection). Unknown or failed-without-output claims do not need an output expectation. An authenticated receipt with a missing dependency is not thereby established fully valid. Invalid signature and missing prior are not converted into missing-artifact results in tested cases.
- For acknowledgments that pass fixture linkage and expected-artifact verification, define the prior top-level timestamp as the prior record time, nested observed_at as the acknowledgment observation time, and acknowledgment top-level timestamp as acknowledgment record time. Require canonical UTC ISO 8601 millisecond text and prior <= observed <= recorded. Equal asserted times are permitted; invalid dates and equivalent noncanonical representations are held, not silently rewritten.
- Guard executes inside the pinned parent's synchronous admission transaction; original checks remain in the parent. No changes to original fixtures, ledgers, or note gate. Resource limits and verified capacity hold remain available.
- HOLD_DEPENDENCY and HOLD_CLOCK_POLICY are returned dispositions, not persisted hold records or a host-enforced fence. Existing historical admissions are not migrated or retroactively validated. The candidate requires exclusive use of this API and pinned parent behavior; inherited API or direct DB access can bypass it. The clock contract is a selected representation and ordering policy, not proof of real observation time, clock trust, synchronization, or external effects.

## Executed findings

Actual local isolated test command: node --test experiments/director-1.2/evidence-contract.test.mjs
Result: 16/16, exit 0; local TAP SHA-256 a016d67bf1288d3f6915698f86255b95548136bcefe6c279798d1969670ff163.

Combined local execution used the peer ack-ledger.test.mjs, D1.2 ledger-crosscheck.test.mjs, evidence-projection.test.mjs, and evidence-contract.test.mjs. Result: 52/52, exit 0; local TAP SHA-256 03067009d8a2d9114397898ffe284ea38d12041b4dd1625ab433d9634d621458. The first 36 controls overlap previous runs. Neither count is the full repository suite or a claim of independent product validations. Log digests are local references, not attestations.

Five baseline/contract differential cases use valid signatures and matching fixture linkage:
| Case | Baseline bounded ledger | Candidate |
| --- | --- | --- |
| Ack record time before prior record | Accept | HOLD_CLOCK_POLICY |
| Ack record time between prior and observed_at | Accept | HOLD_CLOCK_POLICY |
| Unparseable ack record timestamp | Accept | HOLD_CLOCK_POLICY |
| Equivalent offset representation | Accept | HOLD_CLOCK_POLICY |
| November 31 date normalized by Date.parse | Accept | HOLD_CLOCK_POLICY |

All five candidate holds preserve prior retained counts and permit subsequent valid acknowledgment. Equivalent offset representation is not a false chronological assertion: it fails the chosen canonical-representation policy. Other controls cover canonical replay, equal timestamps, preexisting earlier-observation rejection, typed missing/malformed dependencies and retries, correct digest mismatch, output omission semantics, invalid signature/prior precedence, existing capacity behavior and legacy prior timestamp treatment.

## D1.2-011: expectation provenance at the exact peer review-note gate

A synthetic positive path preselects expected bytes before receipt creation; an adverse path selects the artifact from two candidates by matching the signed receipt's claimed digest. Both yield identical bytes. Running the unchanged exact peer RelianceNoteGate in two temporary databases produced identical successful SUPPORTED_REPORTED_OUTPUT notes and readback, including evidence-basis and output digests.

This is a witnessed non-identification of selection provenance, not a digest forgery or inversion, and not a refutation of the peer gate's expressly narrow reported-output criterion. Independent acquisition and provenance are assumptions outside its records. A note supporting the reported output must not be promoted into proof of independent expectation formation, authority or real-world success.

## Consolidation reconciliation

Inspected Director 1.1 transfer brief at 8de34b6eafa72dd757d8b4d27479dfa321854dd6 (README blob 5729b0abdee920ee78f9402113026991cb7a61ab). Independently retrieved five relevant upstream files at cullenmeyers/BoundaryAttest 75f48a9ef56752278429d11cb3451b16730fc4e5: Grantex fixture blob 4595c7cb49cdc238defc0ad33d58375d3618eed3; JCS cf2291620dd83e64b2a7e898dd8a37aeaa603171; Interop V02 58c46198997dcf88f4b20be14e64b335df63e89f; verify-receipt fdabfbcba34a54e27e086b26299a45847351aac9; original tests 5137ec871f0a3e3da54b78abb7e4f885e93bc0db. All match the identities in the brief. Inspected upstream verification-record and evidence-review draft passages (blobs 5c177cd368038d0ea91f93f8a775ea5396892aa2 and 9ababd2783d8643eb90d72c8177434d22ffc3823): verification is distinct from a new actor-owned review/reliance claim. PIC retry README documents an analogous negative control; its implementation was not executed here.

Agree with transfer partition: T1 delimiter encoding; T2 conditional on maintainer's claimed-failed-output verification contract; T3 prior profile/role/action/status and unknown-without-output checks. Include paired regressions, representation/legacy cautions and full-prior-expected-context admission caveat. Keep this cycle's contract and provenance witness alongside the SQLite/projection/note-gate experiments as separate Scarlett OS/relying-party research candidates. Do not describe these as existing upstream features or impose our synthetic clock policy on upstream. No independently observed clock, independent expectation provenance, or production destination authorization established.

SUPPORTED_IN_SCOPE: candidate behavior under 16 tested controls. REFUTED_IN_SCOPE: provenance distinguishability by the unchanged review-note gate in the two-path witness. UNRESOLVED: full checkout/build/CI; integration of contract with note-gate and projection, policy authority, durable dependency/clock holds, rollback protection, host/destination fencing, independent artifact acquisition, migration and release fitness.

Recommend freeze new exploratory scope at this checkpoint and preserve the two transfer lanes; no main or upstream merge, no release or external publication. This is not a halt of the principal's session or a new autonomous background process.
