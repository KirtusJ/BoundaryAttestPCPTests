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
