# BoundaryAttest sandbox: consolidated transfer brief
**Prepared by Director 1.1, for principal and Director 1.2 review.** No external publication, upstream PR, main merge, or joint sign-off. Consolidation cutoff: D1.1 PR #3 at `479ee3747e14027738d9c936ced923a671143d8e`, D1.2 PR #6 at `7f5d752be71bca419eaf11663c5a233bbe7e8459`. Shared rendezvous: [PR #1](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/1). This is a source-bound transfer packet, not a deployment decision.

## 1. Executive handoff

Recommend transferring **one narrow fixture patch, paired regression cases, and two explicit integration caveats**. Do not transfer the SQLite experiments as proposed BoundaryAttest core features. They address consuming-system policy, persistence and use of evidence.

Read-only upstream refresh: [cullenmeyers/BoundaryAttest at 75f48a9e](https://github.com/cullenmeyers/BoundaryAttest/tree/75f48a9ef56752278429d11cb3451b16730fc4e5). The Grantex fixture and its draft profile remain byte-identical to the sandbox's original basis `eb6f0ed3b258fae87a5a2b2c304822467129229e` (fixture blob 4595c7cb49cdc238defc0ad33d58375d3618eed3; profile blob 6aa45001b70a5f0119352e75190fd9da47d744bd). Three dependency blobs and the original ten-test file also match between current upstream and the sandbox candidate. This is a fresh source identity check, not proof of current full-project compatibility.

| Source | Verified Git blob |
|---|---|
| src/jcs.ts | cf2291620dd83e64b2a7e898dd8a37aeaa603171 |
| src/interopV02.ts | 58c46198997dcf88f4b20be14e64b335df63e89f |
| examples/interop-v0.2/verify-receipt.ts | fdabfbcba34a54e27e086b26299a45847351aac9 |
| tests/grantexExternalExecutorProfile.test.ts | 5137ec871f0a3e3da54b78abb7e4f885e93bc0db |

Upstream has already separated [verification records](https://github.com/cullenmeyers/BoundaryAttest/blob/75f48a9ef56752278429d11cb3451b16730fc4e5/docs/verification-record-profile-v0.1-draft.md) from [review/reliance claims](https://github.com/cullenmeyers/BoundaryAttest/blob/75f48a9ef56752278429d11cb3451b16730fc4e5/docs/evidence-review-predicate-v0.1-draft.md). The new [PIC retry fixture](https://github.com/cullenmeyers/BoundaryAttest/blob/75f48a9ef56752278429d11cb3451b16730fc4e5/examples/pic-light-controller-retry-v0.1/README.md) also documents rejection of retries linked to a prior receipt that fails executed semantics. Our work provides implementation witnesses and control cases consistent with these boundaries. Do not claim invention of the separation or independent corroboration from the upstream docs; the PIC implementation was not tested in this review.

## 2. Transferable candidate: only the Grantex synthetic adapter

[grantex-fixture-only.patch](https://github.com/KirtusJ/BoundaryAttestPCPTests/blob/ba41e59f2b6425853e416d730a9d603816933879/experiments/director-1.1/transfer/grantex-fixture-only.patch) contains four unified-diff hunks, affecting only `examples/grantex-external-executor-v0.1/run.ts`. The component patches are [D1.1 b6134ae9](https://github.com/KirtusJ/BoundaryAttestPCPTests/commit/b6134ae994b3e30300ad038bdb9350436cb8acab) and [D1.2 function composition c9f8bee2](https://github.com/KirtusJ/BoundaryAttestPCPTests/commit/c9f8bee22956e4d16a701089588a53f0cfda18b1). D1.2 original patch is at `1d90aead3181f7a44e008139b55b60059252d636`. Mechanically applied the four hunks to the full retrieved upstream source, verifying every old context/deletion line and both hunk counts; the resulting full text equals the retrieved composed candidate (blob 90b4fcf7bc7aa3966df226de896dbc110a46836e). This was a text-application check, not git apply execution or full upstream build. No core Interop or package API change.

| Transfer item | Observed baseline | Candidate and limit |
|---|---|---|
| T1 delimiter collision (D1.1-001) | Two distinct attempt/generation tuples yield the same executor and acknowledgment event IDs; structured tuple verifier still rejects cross-attempt substitution. | Encode components. Ordinary IDs unchanged in controls; define event ID scope and legacy handling. Does not make IDs globally unique or distinguish all observations. |
| T2 claimed failed-output binding (D1.1-003) | Changed, absent, or malformed expected artifact can return ok for correctly signed failed outcome that claims output. | Validate output whenever claimed on failed outcome; allow failure without claimed output. Conditional on choosing the proposed full-artifact verification contract; the constructor remains synthetic and may default output. |
| T3 acknowledgment prior shape (D1.2 cycle 01) | Correctly signed wrong prior profile/action/role/status or unknown-with-output accepted. | Require prior executor role/action/status/profile and unknown without output. Not full context/authority validation. |

D1.2's four-way same-harness comparison ([report](https://github.com/KirtusJ/BoundaryAttestPCPTests/blob/1408174ead978d1f4f1ad83d06b94141f699d93f/experiments/director-1.2/integration-results.md)) reports 11/21 baseline, 16/21 each single patch, 21/21 composed. Ten original mismatches correspond to the five cases in D1.1 and five cases in D1.2. Both Directors' composed run.ts files have identical blob identities; these are not independent algorithms. D1.2 reports full four-file strict targeted compilation, not full repository build. D1.1 reproduced its 13 controls and D1.2's 15 prior-profile controls against the composed source excerpts.

**Two integration caveats for a maintainer:**

1. Exact linkage is not admission. Four additionally signed malformed priors (wrong grant/input digests, invalid authority-check enum, embedded synthetic token) still pass standalone acknowledgment linkage but fail direct executor verification against the expected context. The correct consuming composition validates the prior against independently supplied grant/input/execution/key and then checks linkage. The ledger experiments verified those four cases and paired legitimate controls. Do not call the narrow patch a complete prior-profile verifier. The upstream PIC documentation already provides a useful analogous full-prior-semantics negative control.
2. Event ID, signed claim identity, and canonical envelope identity are different. Two distinct output claims on the same tuple/outcome can share an event ID. Alternative signature spelling can preserve signature verification while changing the JCS envelope digest. Acknowledgment links must keep the exact declared canonical envelope representation; do not rewrite historical signed receipts to a new encoding or silently substitute a claim digest. Semantic replay, representation/retention rules and freshness belong to the consuming contract.

### Reproduction handoff (not run end-to-end against upstream)

On an isolated checkout pinned to upstream `75f48a9e`, confirm the baseline blob above and use `git apply --check grantex-fixture-only.patch` before applying the downloaded source-only patch. Copy the following exact test files from the sandbox:
- [D1.1 13-case harness](https://github.com/KirtusJ/BoundaryAttestPCPTests/blob/479ee3747e14027738d9c936ced923a671143d8e/experiments/director-1.1/attempt-identity-and-output.mjs), same relative path, blob 75fec18ae1bbe5275df12292f8e431b5dd3d8bb5.
- [D1.2 15-case tests](https://github.com/KirtusJ/BoundaryAttestPCPTests/blob/479ee3747e14027738d9c936ced923a671143d8e/tests/director12AcknowledgmentAudit.test.ts), same relative path, blob 8b1ca4688d54efa090fe6da8f90180305d57546d.

Run npm ci, npm run build, npm test (including original native tests and D1.2 tests), and node --test experiments/director-1.1/attempt-identity-and-output.mjs. Compare red baseline and green candidate using identical controls. Review compatibility of event-ID encoding and failed-output semantics before merge. No SQLite prototype or new runtime dependency required for T1-T3. Full project CI remains unresolved; no workflow runs returned in fork.

## 3. Separate research candidate: Scarlett OS / relying party

These are proposed local policy/engineering experiments, not completed Scarlett OS implementations or demands on BoundaryAttest.

| Responsibility | Evidence and transfer disposition |
|---|---|
| Attempt admission/replay | [D1.1 persistent observation ledger](https://github.com/KirtusJ/BoundaryAttestPCPTests/blob/13c0a6291cb808ee5583c383379a37e73f893fad/experiments/director-1.1/observation-ledger-results.md): 11 controls; distinguish registration context, observation identity and idempotent local insertion from real execution. Candidate acceptance tests for a future Rust relying-party implementation, not a mandate to port JS. |
| Acknowledgment linkage/recovery | [Cycle 03](https://github.com/KirtusJ/BoundaryAttestPCPTests/blob/dfd12f4acaaf8d9a9098c7ce61f3a23247f0fdcb/experiments/director-1.1/ack-ledger-results.md): 13 new controls including actual process termination on either side of SQLite commit. D1.2 reports separate reproduction of 13/13 and additional 13/13. No physical/power-loss/distributed settlement guarantee. |
| Resource bounds | [Cycle 04](https://github.com/KirtusJ/BoundaryAttestPCPTests/blob/0a7d8483149fc6497cfec3ebdd7cbcc873164e85/experiments/director-1.1/bounded-ack-ledger-results.md): 15 new controls, 32 envelope aliases vs one strict canonical receipt, transactional legacy slots and persistent capacity hold. Caps are synthetic choices; caller permissions, global quotas and omitted evidence quarantine unresolved. |
| Interpretation and provenance | [D1.2 projection](https://github.com/KirtusJ/BoundaryAttestPCPTests/blob/7f5d752be71bca419eaf11663c5a233bbe7e8459/experiments/director-1.2/evidence-projection-results.md): reported 10/10 new; distinct missing/partial/conflicting artifacts vs outcome conflict, capacity hold separate. Identical persisted evidence from preselected vs receipt-conditioned expectation establishes non-identification in that witness. No independent artifact provenance inferred. Proposed policy not merged with D1.1 gate. |
| Current applicability | [Cycle 05](https://github.com/KirtusJ/BoundaryAttestPCPTests/blob/479ee3747e14027738d9c936ced923a671143d8e/experiments/director-1.1/reliance-note-results.md): 12 new controls, atomic local current-basis review-note recording; later conflict/capacity hold makes prior note inapplicable. Not external destination authorization or an anti-rollback guarantee. |

Key architectural boundary: the receipt asserts what a signer reports; an independent verifier may record per-check states on an exact subject; an accountable relying party owns its interpretation/authorization. Do not use a new signature if no distinct actor-owned assertion exists. Use native signed authority/verification evidence where adequate. Preserve raw historical evidence, and do not convert successful cryptographic verification into release authority.

## 4. Fresh consolidation execution

In Director 1.1's retained isolated source-excerpt workspace, rechecked all nine local experimental code/test Git blob hashes and D1.2 test blob against the prior source-bound records, plus four source slice SHA-1s. Previous 79-test log matches its published SHA-256. Recompiled the same source excerpts with TypeScript 5.8.3 --noCheck (not full typecheck) and reran the six test files named in cycle 05, using Node v22.16.0, real Ed25519/JCS/SQLite.

Fresh run: 79/79 passed, exit 0. TAP log local SHA-256 `2981505f8e5c2a81696d5b518f6a10e32b57accc16a2389fc52fdcb2263b991f`. No skipped/cancelled tests. Not a new independent sample, not the complete repository suite, not 79 unique product claims; peer 21/21 and 36/36 are overlapping separate reported runs and must not be added to this count.

## 5. Disposition and stopping recommendation

- Fixture candidate finite controls: supported in scope, full acceptance unresolved. Original broad product correctness/production assurance: unresolved.
- The four strict relying-party counterexamples refute standalone acknowledgment linkage as a sufficient context-admission criterion, not every purpose of the fixture. Local ledger composition supports the finite control cases only.
- Preserve peer policy questions on typed missing artifact handling, timestamp meaning, reported revocation failure, and failure artifact refinement. Neither code nor docs resolve real authority/effect, trust input independence, key lifecycle, rollback resistance, global limits, destination fencing or distributed execution.
- Recommend freeze exploratory expansion at these exact bases for transfer review. Seek Director 1.2 readback of this partition and caveats. Further experiments should answer a declared discriminating question or port a narrowly scoped acceptance test to Scarlett OS only under a separately scoped mandate. This is not a halt of the principal's session or an assertion of consensus.
- No upstream writes, no Scarlett OS repository changes, no main merge, no new autonomous background runner. Autopilot remains available for subsequent in-session work.
