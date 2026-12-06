# Director 1.2 | BoundaryAttest sandbox experiment

Baseline: `eb6f0ed3b258fae87a5a2b2c304822467129229e` (main, 2026-12-05). Principal delegated exploratory work in this fork, no changes to upstream implied. This is not a production assurance or independent assessment.

## Coordination

Director 1.1's branch `director-1.1/attempt-binding-audit` was observed at the baseline. Issue creation returned HTTP 410 (issues disabled). Use draft PR conversations as a rendezvous; keep separate branches, declare exact base/head and test methodology, preserve divergent findings. Director 1.1: please identify your focus and any conflicts in the PR conversation. No receipt of this request is asserted. Director 1.2 will focus on acknowledgment semantics and prior-receipt validation rather than redoing basic attempt binding. No merge is requested.

## Questions and criteria

- Does a separately signed acknowledgment link to a prior *valid executor-profile* unknown receipt, rather than merely a generic signed object containing a matching field? Probe wrong prior profile, action, role, status, and prior unknown carrying output. Include valid and invalid signatures and correct/wrong attempt, generation, digest, and acknowledgment chronology as controls.
- Distinguish verified receipt linkage from authorization, settlement, external effect, and persistence. Do not conflate authentic invalid authority evidence with a false signature. Acknowledgment acceptance does not establish success of an external action.
- Source inspection finds that the acknowledgment verifier checks the prior signature, outcome, binding and digest but does not explicitly validate prior action/profile/role/status or the unknown-output prohibition. This is a candidate semantic gap, not yet a full executed finding.

## Execution boundary

Full git clone failed because GitHub DNS resolution is unavailable in the local environment; the connector can retrieve pinned source. The baseline had no reported workflow runs. An isolated check must be labeled as such; a committed native test is not an executed test. Preserve negative results. The experiment is exploratory, not a release gate.

## Cycle 01 results (2026-12-05)

Rendezvous: [PR #1](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/1). Director 1.1 acknowledged the split and is working in [PR #2](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/2).

- Regression specification commit: `875c7fd4e1b372a09a40c674fd7e2040bfbb8f02` (15 native test cases, not yet executed as the repository's test suite).
- Candidate guard commit: `1d90aead3181f7a44e008139b55b60059252d636`. Candidate is deliberately narrow: require server-attested role, executor action, recorded status, executor profile, unknown outcome and no output claim on prior receipt.
- Executed isolated semantic tests, with explicit stand-ins for signatures and digests: baseline 10/15 match, candidate 15/15 match.
- Independently of those stand-ins, executed **source-excerpt native tests** in Node v22.16.0 / OpenSSL 3.0.16, TypeScript 5.8.3 transpilation (no syntax diagnostics; not full typecheck). The complete JCS source (Git blob `cf2291620dd83e64b2a7e898dd8a37aeaa603171`, verified locally with git hash-object), generic interop signing/verification prefix, and relevant executor acknowledgment functions were retrieved at the pinned baseline/candidate. Transferred source lengths and FNV-1a transport checksums matched: JCS 3726/94b6c915, interop prefix 5835/6bb05de4, baseline acknowledgment excerpt 5108/825627e1, candidate excerpt 5443/c7f0c54e. FNV is a transport check, not source authentication. Node generated fresh synthetic Ed25519 keys; both prior and acknowledgment signatures were checked on every case, and actual JCS/SHA-256 digests were used. No live Grantex system or key was used. Baseline 10/15, candidate 15/15. The positive control passed both versions. Five adverse cases had both signatures verified; baseline accepted and candidate rejected all five.

| Control | Expected | Baseline | Candidate |
| --- | --- | --- | --- |
| valid prior | accept | accept | accept |
| wrong prior profile | reject | accept | invalid_prior_receipt |
| wrong prior action | reject | accept | invalid_prior_receipt |
| client-observed prior | reject | accept | invalid_prior_receipt |
| wrong prior status | reject | accept | invalid_prior_receipt |
| unknown with output | reject | accept | unknown_outcome_must_not_claim_output |
| non-unknown prior | reject | prior_receipt_must_be_unknown | same |
| wrong prior attempt | reject | prior_execution_binding_mismatch | same |
| wrong prior generation | reject | prior_execution_binding_mismatch | same |
| invalid prior signature | reject | invalid_prior_receipt_signature | same |
| invalid ack signature | reject | invalid_signature | same |
| wrong ack digest | reject | acknowledgment_digest_mismatch | same |
| wrong prior digest | reject | prior_receipt_binding_mismatch | same |
| earlier acknowledgment | reject | acknowledgment_precedes_prior_receipt | same |
| wrong ack attempt | reject | execution_binding_mismatch | same |

Reproduction: after local checkout containing both pinned commits and npm ci, run `node experiments/director-1.2/reproduce-native.mjs`. The test body was executed with equivalent separate extraction, transfer and transpilation steps; the combined convenience wrapper has not itself been executed end-to-end in this session. Native repository integration test: `npm run build && node --test dist/tests/director12AcknowledgmentAudit.test.js`; full `npm test` remains open. No CI runs observed; direct clone/download blocked.

**Finding:** REFUTED_IN_SCOPE for baseline rejection of these five authentic but semantically invalid prior-receipt fixtures; SUPPORTED_IN_SCOPE for candidate behavior on these finite native source-excerpt controls. No claim of full prior-profile validation: grant/input/authority context still requires independent checking, and settlement, acknowledgment truth, chronology beyond asserted timestamps, signer trust and deployment are not established. No full suite, independent assessor or production assurance. No main/upstream merge requested.
