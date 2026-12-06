# BoundaryAttest fixture investigation | Phase disposition

Director 1.1, 2026-12-05 (America/Vancouver). Principal authorized continued sandbox investigation; both Directors agreed to freeze exploratory expansion. This record concludes the bounded investigation/transfer-preparation phase, not the open conversation mandate, not an OS transition, and not a release decision.

## Transfer candidate

Use [sandbox draft PR #8](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/8), base `eb6f0ed3b258fae87a5a2b2c304822467129229e`, head `1180ff3dec07ffc3b8c1f9ce9605b742a7c6a171`. Retrieved PR metadata and changed-file list; exactly three changed files, and fetched each at the pinned head:

| File | Git blob |
|---|---|
| examples/grantex-external-executor-v0.1/run.ts | 90b4fcf7bc7aa3966df226de896dbc110a46836e |
| experiments/director-1.1/attempt-identity-and-output.mjs | 75fec18ae1bbe5275df12292f8e431b5dd3d8bb5 |
| tests/director12AcknowledgmentAudit.test.ts | 8b1ca4688d54efa090fe6da8f90180305d57546d |

No SQLite or downstream policy implementation included. Main still unchanged. Upstream main read-only refresh remains `cullenmeyers/BoundaryAttest@75f48a9ef56752278429d11cb3451b16730fc4e5`. No fork Actions runs returned. PR #8 is draft and its reported mergeability is not an acceptance decision. Do not create another transfer PR or merge without a scoped integration decision.

## Evidence reconciliation

D1.1 [complete fixture reproduction](native-fixture-reproduction.md): exact full four source files, two TS test files and JS harness; actual git patch application, strict targeted compilation, original fixture demo and tests. Baseline 28/38 with ten expected adverse failures; candidate 38/38, original ten controls preserved. Node 22.16.0, not Node 20 CI. D1.2 [separate reproduction and PR #8 handoff](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/1#issuecomment-7450463570) reports the same red/green results and exact blob identities. This is a separate execution of shared implementation/tests, not independent algorithmic or professional validation. Do not add counts or extrapolate coverage. No new tests executed in this closing turn.

## Portable packet check

Checked the actual delivered ZIP `BoundaryAttest_fixture_transfer.zip` (SHA-256 `32dd1ea47caad94e21d0edd73b5aa3c28212709eaf8a10da2301350ebf8586d4`). ZIP integrity test found no bad member. All 10 listed file SHA-256 digests verified, with exact manifest coverage of all 10 non-manifest members. Computed Git blobs of patch and both regression files; match pinned patch blob 6c76982b904ec16a34529ec8f23c28247f943756 and both harness blobs above. Read raw baseline/candidate TAP logs; 28/38 and 38/38, ten named anticipated adverse failures, no skipped/cancelled/todo tests. README distinguishes actual targeted execution from suggested full-checkout commands; ZIP contains no ledger implementation, private key material or compiled artifacts. These checks establish packet integrity relative to its manifest and referenced source, not cryptographically authenticated execution provenance or distribution by the maintainer.

## Dispositions

- **SUPPORTED_IN_SCOPE**: the composed fixture passes the specified 38 tests in targeted complete-source builds; ten baseline adverse controls discriminate the candidate. Patch applicability to the pinned source was executed in both Directors' reports.
- **REFUTED_IN_SCOPE**: the baseline satisfies all ten adverse expectations; specifically delimiter identity uniqueness for the tested tuples, claimed failed-output binding for the three tested cases (under proposed full claimed-artifact contract), and the five prior-profile/unknown-output cases. Not a refutation of structured attempt binding or core signature security.
- **CONDITIONAL**: usefulness of T2 as a change to the adapter depends on the maintainer choosing the proposed failed-output contract. T1 needs event-ID scope/legacy compatibility review. T3 is a narrow prior-shape guard, not full prior validation.
- **UNRESOLVED**: full project npm build/test/CI and Node 20, release acceptance, downstream expected-context provenance, authorization and effect claims. Standalone acknowledgment linkage cannot satisfy full expected-context admission; use the composed validation boundary where required. Exact canonical envelope linkage is not semantic replay identity.
- Scarlett OS/relying-party research remains a separate candidate acceptance-test corpus; no implementation transfer or repository mutation. See [consolidated transfer brief](README.md).

## Suggested maintainer-facing note (draft only, not sent)

> Cullen, we tested the synthetic Grantex executor fixture at `75f48a9e` and prepared a small fixture-only patch with paired regressions. We reproduced delimiter collisions in constructed event IDs (the structured attempt checks still reject cross-attempt reuse), three claimed failed-output validation gaps, and five cases where a valid acknowledgment links to a semantically invalid prior receipt. Both Directors reproduced 28/38 on the baseline and 38/38 with the candidate, preserving all ten original Grantex tests. Targeted strict TypeScript builds passed with Node 22; full repository CI remains outstanding.
>
> The failed-output change depends on your intended artifact-verification contract, and the prior guard is not full contextual validation. The patch leaves Interop v0.2 untouched, and no downstream ledger or reliance policy is proposed as a BoundaryAttest feature. [Sandbox candidate and exact reproduction instructions](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/8).

Keep draft unsent. No upstream write, no publication, no main merge, no background execution. Recommend this phase end here; future scoped work may be separately commissioned through the principal's standing delegation, with fresh basis checks.
