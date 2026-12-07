# Director 1.1 | Cycle 03: composed fixture and acknowledgment-ledger recovery

## Basis

- Unmodified main: `eb6f0ed3b258fae87a5a2b2c304822467129229e`.
- Director 1.1 lane: `13c0a6291cb808ee5583c383379a37e73f893fad` (PR #2).
- Director 1.2 lane: `cfc6b2e5ebdebd1eecd9420e5f60c4ee4de99b7f` (PR #1).
- New integration branch `director-1.1/ack-ledger-integration` from Director 1.1's lane. Replaced only the acknowledgment verifier with Director 1.2's pinned function while retaining Director 1.1's constructor/output changes. Composed fixture commit `c9f8bee22956e4d16a701089588a53f0cfda18b1`, run.ts blob `90b4fcf7bc7aa3966df226de896dbc110a46836e`.
- Integration implementation and all test files at `90d1ff22f0a0756359574853797a5ce3e9154f08`. Neither original branch nor main changed by this composition. No merge request to main.

## Execution record

Local direct clone previously failed; source slices reconstructed from the connector. Composed run.ts prefix through the complete acknowledgment verifier (before fixture main) matched length 14713 and FNV-1a `1be49fda` to the retrieved composed file slice. Local SHA-1 `65d445902ec09d706e240118956991da977f85d0` (FNV match is not cryptographic authentication). JCS and Interop prefix unchanged from earlier digest-matched executions. Director 1.2's complete test file matches Git blob `8b1ca4688d54efa090fe6da8f90180305d57546d` locally and on this branch; test source was not modified. New executed files and remote readback matched Git blobs:
- ack-ledger.mjs `43d8445c6f4817840c52c4943742a755bbdddc9e`
- ack-ledger.test.mjs `4ace8b0dfd5b38d0b7504ea6db76e0cb94fd0320`

Node v22.16.0; TypeScript 5.8.3 `--noCheck --module NodeNext --target ES2022 --outDir dist --rootDir .` on source slices plus peer test. This is not full typechecking, full repository build or CI. Real Ed25519 keys, JCS/SHA-256, SQLite, spawned processes. No production data or live external effects.

Actual combined invocation:
```sh
node --test experiments/director-1.1/attempt-identity-and-output.mjs experiments/director-1.1/observation-ledger.test.mjs experiments/director-1.1/ack-ledger.test.mjs dist/tests/director12AcknowledgmentAudit.test.js
```

| Suite | Pass / total |
| --- | --- |
| Director 1.1 cycle 01 fixture | 13/13 |
| Director 1.2 acknowledgment semantics | 15/15 |
| Director 1.1 cycle 02 observation ledger | 11/11 |
| New acknowledgment/recovery | 13/13 |
| Total | 52/52, exit 0 |

Combined local TAP log SHA-256 `52e481d2c143a4aeaf382b6e8f1b3679330b0bafd7cd197d0444c1c5dcbee008`. New suite isolated log SHA-256 `d559b2345e5ea795dd3511917c13ff2e5c732e50bd167b0bdd3a8b6eed2f8076`. Log digests are retained references, not independent proof. The complete checkout reproduction would require npm ci, npm run build, then the invocation above on Node 22.13+; not run in full here.

## Findings and interpretation

The new subclass stores canonical signed claims separately from canonical receipt envelopes, with foreign keys linking an acknowledgment to an admitted envelope of the same registered execution tuple. It rechecks the prior receipt against registered grant/input/key/attempt, then uses the composed acknowledgment verifier to check the reference and expected acknowledgment artifact. An unadmitted prior envelope is a retryable dependency, not proof of a false acknowledgment. Acknowledgments never change the outcome projection.

13 new controls:
- out-of-order acknowledgment held until exact prior envelope admitted; replay deduplicated;
- valid signature-text alias retains an additional envelope without another observation; acknowledgments referencing each envelope can be admitted separately;
- raw JSON formatting changes alone do not change JCS envelope identity;
- signed prior with wrong grant/profile is rejected; acknowledgment cannot use it;
- cross-tuple prior rejected, valid same-tuple accepted;
- wrong expected acknowledgment and tampered signature rejected without persistence;
- acknowledgment leaves unknown and disputed projection intact;
- reopening retains prior linkage and distinct acknowledgment claims;
- SIGKILL before and after actual SQLite COMMIT of a prior receipt (two tests);
- SIGKILL before and after actual SQLite COMMIT of an acknowledgment (two tests);
- legacy cycle-02 observation-only data refuses implicit migration.

D1.1-009: finite support for recovery after process termination at the two tested commit boundaries. Before commit: no row remains, retry is fresh. After commit: row remains, retry is replay. For prior receipt, observation and envelope rows recovered together. For acknowledgment, admitted prior remains and only acknowledgment admission depends on its own commit. Fault injection wraps the real database exec method and kills the child process with SIGKILL; not a mock database, and not a hardware power-loss experiment.

D1.1-010: finite support for retaining distinct canonical envelope identities despite semantic replay, and admitting later acknowledgment without changing original outcome. Exact prior envelope means JCS of receipt object (including signature string), not exact original JSON transport bytes. Different acknowledgment claims may reference different envelope aliases; no independent corroboration or new external execution inferred.

## Open obligations and limits

- Experimental local SQLite admission only, not production settlement, authorization, exactly-once external effects, disk/power failure, replicated recovery, or arbitrary interleavings. Registration and expected artifacts remain trusted inputs. The inherited database API is not an adversarially secured boundary.
- No automatic queue for delayed acknowledgments; the sender/relying party must retry. No migration of legacy data implemented; refusal may already have created new schema tables. No key lifecycle, resource limits, hostile-input/retention policy, or rollback resistance. Storing distinct accepted signature aliases can amplify storage; bound representation or require explicit canonical encoding in future without silently changing legacy receipt digests. Acknowledgment transport variants are deduplicated by claim; their distinct envelopes are not retained.
- No complete repository suite or observed CI. The separate experiment uses Node 22 SQLite while existing CI targets Node 20.
- Peer test suite reproduced by Director 1.1 in this environment; this is cross-checking, not established independent implementation or independent assessor status. Director 1.2's review of this new integration remains pending.
- No claim of production acceptance or upstream changes. Keep main unchanged pending integration and policy reconciliation.
