# Director 1.1 | Cycle 05: current-basis local review-note gate

## Scope and exact basis

Main at initial refresh: `eb6f0ed3b258fae87a5a2b2c304822467129229e`. PR #3 preceding head: `0a7d8483149fc6497cfec3ebdd7cbcc873164e85`. Director 1.2 PR #5 cross-check at `f52f5547d1471ee0f7d1c287eae2bf0728215044` was inspected via its report and rendezvous; that peer reported 26/26, not counted as newly executed here. Leave missing expected acknowledgment handling, failure refinement and timestamp semantics unchanged, per handoff (PR #1 comment 7450030505). Neither original experimental lane nor fixture source changed.

Experimental question: Can a local relying party record a narrow finding that currently admitted observations support a reported successful output matching independently supplied expected artifact, while refusing stale bases and holds? The expected artifact's provenance and trusted registration are assumptions of the local experiment. This is not a release/authorization decision or assertion of real external success. The principal delegated sandbox work; this chosen policy is not a BoundaryAttest or Grantex requirement.

Implementation and new test harness committed at `951ea1fc1c28c9e8049b569834e71748ae3332c1`. Both exact files read back, matching locally executed Git blob identities:
- reliance-note-gate.mjs: `ee298f8c3686d79b4595fab1ccd579455cacf464`
- reliance-note-gate.test.mjs: `b95bc236b2a15250fa3a0feb69aeb83664e8c01d`

## Actual execution

Node v22.16.0, existing source-excerpt build with actual repository JCS/Ed25519 and SQLite. Local composed run.ts prefix SHA-1 rechecked `65d445902ec09d706e240118956991da977f85d0`. Local observation, ack and bounded ack modules rechecked against their previously read back blobs `71f5212ce6d2dd62ee04e19d010db76a4487016a`, `43d8445c6f4817840c52c4943742a755bbdddc9e`, `7ef6e47c0153b8e83f7b06df6369dbd6c27f2afe`; bounded test blob `88f4c4acd95f304f698c677d86497cdd8cf06b42`. Not a new full repository build/typecheck.

Actual command from isolated source-slice worktree:
```sh
node --test experiments/director-1.1/attempt-identity-and-output.mjs experiments/director-1.1/observation-ledger.test.mjs experiments/director-1.1/ack-ledger.test.mjs experiments/director-1.1/bounded-ack-ledger.test.mjs experiments/director-1.1/reliance-note-gate.test.mjs dist/tests/director12AcknowledgmentAudit.test.js
```
Combined 79/79, exit 0; new suite 12/12, exit 0. Local TAP logs SHA-256 combined `86bc7ba08dd57980d6ba43925092c62975c5d2e76ca175b285783571bcdb1d83`; isolated `fd59f614e4217c2761b0df45b4bd7b0f6374de380eb66a22b8c450230d761633`. These identify logs, not independent attestation of execution. Complete checkout reproduction would first require npm ci and npm run build in a compatible Node 22 environment. Full checkout/CI not executed here.

## Design

The basis digest commits to explicit local namespace/generation/attempt, registered expected context, policy identity, ordered retained signed observations, canonical envelope records, acknowledgment records, capacity markers and requested output digest. Exact retained JSON texts are bound, not claimed to be original transport bytes. Review rechecks retained executor receipts with registered key/context and expected output and checks projection metadata. Unknown, failure-only, disputed, capacity hold or missing/mismatched output cannot yield a successful review note. Acknowledgments are not treated as settlement.

Record recomputes the current review in the same BEGIN IMMEDIATE transaction as the note write, compares expected basis, checks disposition and deduplicates by attempt+basis. Four-note per-attempt budget, exact current replay allowed at capacity. The gate uses a private wrapped bounded ledger; this is an API convention, not an independently secured database boundary. A readback reports historical note and current applicability separately; it must not be cached as an enduring permission. The note row retains a basis digest, not a standalone immutable evidence archive or complete review artifact.

## Controls, all passed

1. Unknown/unregistered attempts cannot record.
2. Valid report and expected artifact produce note; same-basis replay, no authorization.
3. Wrong/missing expected output holds; basis bound to expected artifact.
4. Cross-attempt reuse of basis rejected despite equal artifacts.
5. Failed-only and disputed states hold.
6. Late adverse observation via second connection stales note; historical note remains.
7. Exact receipt replay preserves basis; new unknown report or new admitted legacy envelope changes basis.
8. New linked acknowledgment changes basis but does not promote unknown.
9. Verified capacity rejection changes basis and holds reliance even when retained projection remains REPORTED_SUCCEEDED.
10. Invalid signature does not mutate basis or create an attributed exception.
11. Note limit rejects fresh notes; exact replay of current note remains available.
12. Four spawned processes competing for one note basis: one new admission, three replays.

## Finding and limitations

SUPPORTED_IN_SCOPE for these finite controls of the local review-note criterion. In particular, a stored evidence projection and a current reliance decision are distinct. No positive authorization, external action, proof of execution, or assurance of omitted/unattributed evidence is established.

Open: check note decision/readback race at actual effect destination (not implemented); no guarantee after transaction ends. Expected artifact provenance and trusted registration are stipulated. No separate assessor or reviewer authentication/identity/approval; no external authority, grant validity or revocation inference. Old signature aliases and unverified oversized/invalid data can remain unadmitted; absence of attributed capacity hold is not completeness. No revision clock, anti-rollback defense, durable independent archive, global rate/size limits, sealed audit trail or database security. Notes are bounded and historical; no automatic clearing, reapproval or migration. Changes to exact admitted basis conservatively stale a note even when its narrow claim remains supportable after recheck. Later effects require independently enforced destination authorization and exact revalidation; do not use this review note as a capability. Main and upstream unchanged. Full repository build/test/CI and production fitness unresolved.
