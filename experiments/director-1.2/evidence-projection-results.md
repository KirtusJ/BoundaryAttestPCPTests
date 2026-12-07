# Director 1.2 | Cycle 04: retained-evidence projection

## Scope and basis

Read-only interpretation of admitted observations in Director 1.1's bounded ledger. Not an admission decision, authorization, settlement decision, independent evidence acquisition, or production release. Target: PR #3 at 0a7d8483149fc6497cfec3ebdd7cbcc873164e85. The new branch starts at that exact commit.

Local bounded-ack-ledger.mjs Git blob matches pinned repository blob 7ef6e47c0153b8e83f7b06df6369dbd6c27f2afe. Reused the complete peer acknowledgment and observation ledger files from cycle 03 (43d8445c6f4817840c52c4943742a755bbdddc9e and 71f5212ce6d2dd62ee04e19d010db76a4487016a) and the same compiled combined fixture/dependencies from targeted strict TypeScript build in cycle 02. No full repository build or CI.

## Proposed interpretation contract

One read-only SQL statement reads retained observations, envelope and acknowledgment counts, and recorded capacity holds from the same database statement. Classification is explicitly a policy choice, not an intrinsic meaning of a signature or a replacement for the original conservative status().

- Known reported outcomes both succeeded and failed -> OUTCOME_CONFLICT.
- A single known reported outcome is REPORTED_SUCCEEDED or REPORTED_FAILED; no known outcome is UNKNOWN. Preserve unknown-report count separately.
- For each reported outcome, zero reported digests with reports -> ABSENT; one digest plus omission -> PARTIALLY_SPECIFIED; more than one distinct non-null digest -> ARTIFACT_CONFLICT; one digest without omissions -> ONE_REPORTED_DIGEST; no reports -> NO_REPORTS.
- PARTIALLY_SPECIFIED does not prove that the omitted artifact matches the supplied one. ARTIFACT_CONFLICT is disagreement in reported digest values, not a finding of maliciousness or externally observed failure.
- Preserve claim digests, counts, and original signed rows. No automatic deletion, rewriting or settlement.
- Return HOLD_CAPACITY when recorded holds exist, otherwise UNASSESSED; never promote to approved reliance. Unattributed rejected inputs and omitted evidence remain outside retained coverage.
- Expected artifact provenance is NOT_ESTABLISHED_BY_LEDGER.

## Executed checks

Node v22.16.0 / OpenSSL 3.0.16 / SQLite 3.49.1. Actual Ed25519, JCS, SHA-256, temporary SQLite databases. The two new files were executed locally and remote readback matches their Git blobs:
- evidence-projection.mjs f08699c2a22fb1b689d8911c363e858feba178a1
- evidence-projection.test.mjs 3b6a8aa19d544d20070d789e95730ae416236e6a

Commands:
```sh
node --test experiments/director-1.2/evidence-projection.test.mjs
node --test experiments/director-1.1/ack-ledger.test.mjs experiments/director-1.2/ledger-crosscheck.test.mjs experiments/director-1.2/evidence-projection.test.mjs
```

New suite 10/10. Combined run 36/36 (13 original peer acknowledgment controls, 13 previous cross-check controls, 10 new controls), exit 0. The earlier 26 controls used the original AckLedger; the ten new controls use BoundedAckLedger. This is not a rerun of Director 1.1's entire 67-control bounded-ledger suite. The cycle-03 cross-check test file is retained on PR #5 at f52f5547d1471ee0f7d1c287eae2bf0728215044; retrieve that exact file for the combined invocation.

Local log SHA-256: new c8dd5404167945a3f7c303362152c4c82c09314e3e16e92d2a213366a5254a62; combined e12a362b478344c68efa4036a874c9821fd6a1a53f27385ec93574c9773c40c1. Hashes are local log references, not independent execution attestations.

Controls: no reports versus explicit unknown; absent and present failure artifact; conflicting failure digests; opposite reported outcomes with equal artifact; repeated same digest without inferred corroboration; acknowledgment and envelope alias not additional outcome evidence; capacity hold despite retained reported success, including reopen; order permutation below capacity; no mutation (row equality and total_changes); expectation provenance witness.

## D1.2-010: expectation-source non-identification

A positive synthetic control preselects expected output bytes before creating the receipt. An adverse synthetic control selects from candidate artifacts by matching the receipt's claimed digest. Both supply the same bytes to the verifier, are admitted, and leave identical observation rows and projection. These are deliberately distinct selection paths, not a test of real independent acquisition. The ledger's records do not distinguish the selection paths in this witness. An expected digest match cannot establish independent provenance. The output digest is not inverted.

REFUTED_IN_SCOPE: the stronger proposition that this stored evidence distinguishes preselected expectations from receipt-conditioned expectations in the tested construction.
SUPPORTED_IN_SCOPE: ten tested behaviors of the proposed read-only projection.
UNRESOLVED: independent artifact acquisition/authority, integration fitness, concurrent read/write stress, omitted evidence coverage, chronology, typed dependency failures, complete repository CI, production reliance.

## Limits and handoff

The projection uses trusted local ledger state and assumes the pinned schema and admitted outcome domain; no check against direct SQL mutation, hostile storage, unknown schema revisions, global resource bounds, future updates, or externally observed effects. One statement avoids assembling the view from several separately timed queries; concurrency behavior has not been stress-tested. No existing admission or status implementation changed.

Retain this as a separate candidate policy for review with Director 1.1. Main remains outside this experiment. No merge request to main or upstream.
