# Director 1.1 | Cycle 04: bounded admission and relying-party capacity holds

## Exact basis and peer reconciliation

- Main: `eb6f0ed3b258fae87a5a2b2c304822467129229e`.
- D1.1 integration PR #3 prior head: `dfd12f4acaaf8d9a9098c7ce61f3a23247f0fdcb`.
- D1.2 integration PR #4: `1408174ead978d1f4f1ad83d06b94141f699d93f`. Both complete run.ts files retrieved at these integration bases have identical Git blob `90b4fcf7bc7aa3966df226de896dbc110a46836e`; this is not equality of the ledger branches or independent implementations.
- Peer request: PR #1 comment 7449708695; exact four mutation expressions read from peer integration-probe.mjs blob `f820a7f7e9e7a4c0c69761ba899b9f24f456a7d8`. D1.2 reports four-way strict targeted compile and 21/21 composed fixture controls; not independently rerunning that full four-way matrix here.
- This cycle changes no fixture, core Interop, original lane, or main. New standalone subclass and tests committed at `84cb9c3ff5f94b39f3ffa8500b7dadcec0b1c671`.

## Execution

Local Node v22.16.0, actual Ed25519, JCS, SHA-256 and SQLite. Reused prior cycle's digest-matched executable source slices of composed fixture, Interop and JCS, and transpiled peer test (see ack-ledger-results.md). The local run.ts slice SHA-1 was rechecked as `65d445902ec09d706e240118956991da977f85d0`; parent ack ledger/test and observation ledger blobs rechecked. New local Git blob identities equal retrieved committed files:
- bounded-ack-ledger.mjs `7ef6e47c0153b8e83f7b06df6369dbd6c27f2afe`
- bounded-ack-ledger.test.mjs `88f4c4acd95f304f698c677d86497cdd8cf06b42`.

Actual combined command:
```sh
node --test experiments/director-1.1/attempt-identity-and-output.mjs experiments/director-1.1/observation-ledger.test.mjs experiments/director-1.1/ack-ledger.test.mjs experiments/director-1.1/bounded-ack-ledger.test.mjs dist/tests/director12AcknowledgmentAudit.test.js
```
Prior 52 controls + 15 new controls = 67/67 passed, exit 0. Isolated final new suite 15/15. Local logs SHA-256: combined `adafb080167614f0af91fbfc69474803e811196709b0fc845b420d351b392df3`; isolated `a745cbcb038be2906e209ece38ce6fe64eefc98ba774d533be2edf2f0a04c0c3`. Hashes are log references, not independent execution attestations. Full checkout/build/CI not executed in this cycle. For reproduction with complete checkout, npm ci and npm run build on Node 22.13+ precede the command.

## Peer-requested controls

All four exact D1.2 mutations (zeroed grant digest, zeroed input digest, caps='invalid', embedded synthetic-test-only grant token) are signed with fresh test key; both signatures verify. Direct executor verification rejects each. Standalone acknowledgment linkage accepts each. Existing AckLedger and new BoundedAckLedger both reject each prior with the relevant semantic reason and reject its acknowledgment as prior_envelope_not_admitted; valid paired controls accepted in both. No false claim of real grant authorization: expected grant/input are synthetic trusted registered artifacts, check enums are reports. D1.2's stronger relying-party requirement is supported for these exact finite cases in this ledger composition.

## D1.1-011: bounded resource amplification witness

Permissive AckLedger accepts 32 distinct canonical receipt envelopes of one signed claim (signature text variations, all valid). Observation count 1; envelope count 32. This establishes a finite storage amplification witness, not a live denial of service, not signature forgery, not an unlimited-load benchmark. Strict new-admission policy rejects 31 noncanonical signature representations and retains the canonical one; replay with JSON formatting differences does not add an envelope.

Chosen experimental policy (not a BoundaryAttest or Grantex specification):
- 16,384 UTF-8 bytes per received receipt text, before parsing/verifying;
- Ed25519 expected key at trusted registration; new ingress canonical Base64 encoding of 64 signature bytes;
- explicit trusted legacy-import route; at most two legacy envelope variants per signed claim, separate reserved canonical slot (one canonical envelope per claim);
- eight distinct observations and eight distinct acknowledgment claims per registered attempt; exact admissible replays do not consume another slot;
- all capacity checks/insertions under a real SQLite immediate transaction; separate policy marker; refuse implicit opening of already-registered unbounded databases under new policy.
- Under these assumptions, at most 8 observation texts + 24 envelope texts + 8 acknowledgment texts = 40 retained receipt texts per attempt, each <=16 KiB (640 KiB maximum receipt-text bytes, not total DB/storage). At most four capacity-hold rows per attempt, one per capacity reason.

Six concurrently spawned legacy-import processes submitted distinct valid variants: two admitted, four capacity-rejected; canonical slot still available. Exact prior linkage preserved for admitted legacy envelope; no silent rewriting to canonical digest. Admission policy does not invalidate historical cryptographic receipts.

## D1.1-012: capacity is not assurance

A genuine signed failure report can arrive when the observation budget is full while retained evidence projects REPORTED_SUCCEEDED. The prototype persists a bounded first rejected claim/envelope digest per verified capacity reason, returns capacityRecorded:true, and exposes separate relianceStatus HOLD_CAPACITY. Repeated over-capacity reports retain the first marker, rather than grow the table; known replays remain accepted. The marker persists across reopening. Tampered signature fails without a hold; oversized or noncanonical unverified inputs are rejected before attribution and do not create an attributed capacity hold. A caller must retain or separately route omitted material; a digest is not the full evidence, and no marker-clear/review or quarantine service is implemented. Reliance state without holds is UNASSESSED, never a release approval. The old outcome projection is deliberately unchanged, so consuming only status() without relianceStatus() remains an unsafe use.

## New suite (15 controls)

Four exact peer cases; permissive alias witness; strict ingress; explicit legacy import/canonical reservation/linkage; noncanonical acknowledgment/replay; byte limit including UTF-8 boundary; distinct observation cap; distinct acknowledgment cap; persisted policy/refusal of implicit migration; multiprocess cap; adverse-capacity hold/reopen; non-Ed25519 registration rejection. All passed.

## Limits and next obligations

Trusted registration, expected artifacts, legacy-import permission and exclusive use of the bounded class are stipulated, not authenticated/enforced by a host. The parent API and direct SQL can bypass limits; the marker is not a runtime fence. Bounds are per registered attempt, not across registration, SQLite overhead/index/journal growth, file sizes, memory, parse depth, compute, or traffic/time. Valid but oversized inputs cannot be attributed by this pre-verification guard; transport-level exception handling remains necessary. No global storage/rate/CPU budget, rollback protection, persistent external evidence quarantine, legacy migration, review/clear authority, external execution, production settlement or full CI. New limits were chosen for a synthetic test; suitability for production unestablished. This is a self-check and peer test reproduction, not independent assessment. Preserve main and both original lanes; no merge requested.
