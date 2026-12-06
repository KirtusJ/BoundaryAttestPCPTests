# Director 1.1 | Cycle 02: observation identity and persistent admission

Baseline for this cycle: candidate `b6134ae994b3e30300ad038bdb9350436cb8acab` plus earlier report `069d50653615f1c1ae6aab3060d494682fdd5cfa`. Main remains `eb6f0ed3b258fae87a5a2b2c304822467129229e`. New experiment only; no change to shared Interop profile or fixture in this cycle.

## Two witnessed limitations

- D1.1-007: append a newline to a valid receipt's Base64 signature string. The original and alternate envelope have different `executorReceiptDigest` values, but both validate against the same expected public key, grant, input, output and execution tuple; canonical signed claims are identical. This is a representation alias, not signature forgery, not a claim that exact artifact hashes ought to match, and not a demonstration of replay at an external destination.
- D1.1-008: construct two valid success claims for the same execution with different output artifacts. Both have the same `event_id` (constructor is attempt/generation/outcome-based), both verify against their own expected artifacts, and signed output digests differ. Event ID alone cannot distinguish these observations. This is not necessarily a violation of an event-ID contract if ID is explicitly an attempt/outcome grouping label rather than a unique observation identifier.

## Experimental construction and results

`observation-ledger.mjs` implements a local relying-party evidence ledger using Node's experimental SQLite API. Registration pins expected signer, grant, input, and explicit attempt tuple to a local namespace. Uniqueness of (signer key ID, generation, attempt) prevents registering that tuple in two namespaces in the same database. Admission uses existing profile verification against the registered context; validates nonempty event ID; uses SHA-256 of JCS [expected key ID, signed claim] as a unique observation key, not signature text or event ID. An immediate SQLite transaction covers validation, insertion and projection. Conflicting known outcome/output combinations produce DISPUTED; unknown and known observations are retained. A later known claim changes the evidence projection only, not effect status.

Tested files at `1c9dd96220ec554499eb98c89c6ff473692434bb`:
- ledger blob `71f5212ce6d2dd62ee04e19d010db76a4487016a`;
- test blob `b5c42ef9562a3110a2c6e07097d9eda8bc9b2560`.
Both repository blobs were read back and matched local git hash-object identities. The local fixture source slices, Interop verification, and JCS are the prior cycle's digest-matched candidate executable portions (see results.md). Used real Ed25519, JCS and SQLite in Node v22.16.0. No signature or database mocks. Actual invocation: `node --test experiments/director-1.1/observation-ledger.test.mjs`, after prior source-slice transpilation. 11/11 pass; exit 0. Local TAP log SHA-256 `09fd0ff8a567f1dfea8c7704a4204803a02e8ed33b26003506f4d5eabbd6164c`; digest alone does not establish execution.

| Control | Observed |
|---|---|
| Signature spelling alias | Valid signature on same claim; different envelope digests |
| Same event ID, distinct output claims | Both independently verify |
| First admission, exact replay, signature alias replay | One row, replay flags as expected |
| Wrong attempt vs fresh B | Rejected / accepted |
| Unregistered namespace / duplicate signer-scoped tuple | Rejected |
| Unknown followed by known, original redelivered | Two rows; REPORTED_SUCCEEDED, no lost unknown |
| Same event ID, contradictory output claims | Both retained; DISPUTED |
| Succeeded vs failed; wrong artifact | Wrong artifact rejected; conflicting valid report retained |
| Second connection and database reopening | Replay protection and DISPUTED retained |
| Tampered claim | Rejected before persistence |
| Four spawned processes with identical claim, then two spawned processes with conflicting claims | Exactly one new admission and three replays; both new conflicting observations retained; final three observations and DISPUTED |

Reproduction with a complete pinned checkout and dependencies (not actual full build in this session):
```sh
npm ci
npm run build
node --test experiments/director-1.1/observation-ledger.test.mjs
```
Node 22.13+ required for this standalone experiment; repository's existing Node 20 CI is not claimed to support it. No dependency, package API, workflow, or release change made.

## Scope and open obligations

D1.1-002/D1.1-005: finite support for local persistent idempotent **evidence admission**, including simultaneous processes; no proof of exactly-once execution, production concurrency, crash/power-loss recovery, distributed replication, key rotation/revocation, or external settlement. Registration authority and expected artifact provenance are stipulated trusted inputs in this experiment. Namespace is local, not signed. A malicious caller of the registration API is outside the model. The ledger stores full synthetic claims and original receipt texts; production retention/privacy/security requires separate design. Hash key uses collision resistance and canonicalization assumptions; only first admitted envelope text is retained, not every transport variant. Equal canonical claims may describe multiple actual executions if producer violates attempt allocation; signatures do not establish real execution. Different signed timestamps with same semantic assertion remain distinct signed claims, not independent corroboration. Authority-check fields are executor statements, not actual authorization verification. Outcome projection deliberately treats different known output bindings conservatively as a dispute, even where a later legitimate refinement might be possible. No acknowledgment ingestion yet: Director 1.2's independently maintained experimental lane must be integrated and rechecked first. Prior-envelope exact digest linkage must not silently be changed to claim digest linkage.

Full repo CI remains unobserved. Finite executed self-checks, no independent assessment or merge request. Preserve this experiment separate from BoundaryAttest's narrow signer-owned assertions.
