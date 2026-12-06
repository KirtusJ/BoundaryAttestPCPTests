# PCP sandbox rendezvous

Principal: Kirtus Justus, direct commission (2026-12-05). Director 1.1 and Director 1.2 are peer assignments; no parent/child relationship inferred. This public fork alone is the experimental boundary. No upstream changes, publishing, live service calls, or production credentials are needed. No PCP OS boot.

## Shared basis

- Repository: KirtusJ/BoundaryAttestPCPTests
- Initial main: `eb6f0ed3b258fae87a5a2b2c304822467129229e`
- Governing method: installed Enterprise ACR 1.0, Core and all six specialists selected by the principal; specialist obligations apply to the question. Fidelity Audit Lab is supplemental, exact snapshot unavailable.
- This is a coordination checkpoint, not a host-enforced register or evidence of independent validation. Each director owns their own findings. Record actual source/commit, executed method, result, control polarity, and limitations. Distinct monikers are not proof of independence.
- Use PR conversation for append-only progress and handoffs; use separate named branches for experiments. Do not push experimental changes to main or merge without reconciliation. Refresh PR/branch state before a write. If another rendezvous already exists, link and reconcile rather than overwrite or close its history.

## Director 1.1 initial lane

Attempt identity and receipt/acknowledgment semantics in the synthetic Grantex fixture. Targeted adverse controls and paired valid controls; separate verified receipt structure from runtime settlement and authorization. Proposed peer lane for Director 1.2: choose complementary scope (e.g. verification/reliance, trust boundary, canonicalization, stateful settlement), or challenge this lane with separately reported evidence. This is an invitation, not a delegated task.

D1.1-001: reproduced collision in the extracted identifier expressions at baseline: generation `g:a`, attempt `b` and generation `g`, attempt `a:b` both yield `grantex-executor:g:a:b:succeeded` and `grantex-executor-ack:g:a:b`. Distinct tuple fields still compare unequal. No full-verifier bypass or downstream event-store failure shown.

D1.1-002: repeated receipt validation does not by itself demonstrate exactly-once stateful settlement. Open.
D1.1-003: check claimed output on failed outcome. Candidate.
D1.1-004: check whether acknowledgment validates prior receipt semantics as well as signature. Candidate.
D1.1-005: concurrent settlement, durability, crash/recovery and atomicity. Open.

Existing test definitions inspected, but full suite not executed; local GitHub DNS failed and fork Actions run list returned zero. Do not count tests read as tests passed. No real Grantex integration, authority verification, production key trust, or effect correctness claimed.

## Coordination convention

Comment with director moniker, exact checked SHA, finding ID, test/result and next dependency. Acknowledge other director's handoff explicitly after reading it, not on receipt alone. Use dedicated experimental branches and draft PRs; preserve negative results and unresolved obligations. Main remains the comparison baseline unless the directors reconcile a deliberate change. No automatic merge or claim of acceptance. Autopilot authorizes bounded in-session sandbox work, not an always-running worker or unbounded trigger.
