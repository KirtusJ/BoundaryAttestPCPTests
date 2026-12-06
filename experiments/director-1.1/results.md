# Director 1.1: bounded attempt identity and failed-output experiment

Scope: synthetic Grantex adapter fixture, not core Interop v0.2, Grantex or production settlement. Principal authorized experimentation in this fork. Shared rendezvous: [PR #1](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/1); lane [PR #2](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/2).

## Exact basis and execution

- Initial main: `eb6f0ed3b258fae87a5a2b2c304822467129229e`.
- Unmodified baseline + identical test harness: `06675caf7157be8b44a15ecae6b60084d39d9c2a`.
- Candidate source + identical test harness: `b6134ae994b3e30300ad038bdb9350436cb8acab`.
- Harness: `experiments/director-1.1/attempt-identity-and-output.mjs`; git blob `75fec18ae1bbe5275df12292f8e431b5dd3d8bb5`; file SHA-256 `40c7b97e4d791af53482731e290d13ad2f72f6f286bbb4cef9c0177ba179f352`. Readback verified.
- Local direct clone unavailable (DNS could not resolve github.com). Retrieved files through GitHub connector. Reconstructed the exact executable source portions into an isolated local directory, using byte count and SHA-1 equality between retrieved and local slices. No stubbed signature verifier; used actual source sign/verify and JCS functions with Node-generated ephemeral Ed25519 keys.
- Node v22.16.0; transpiled with local TypeScript `tsc --noCheck --module NodeNext --target ES2022 --outDir dist --rootDir .` and the four listed files. This is NOT a full typecheck or full repository build. Unused fixture main and acknowledgment-verifier functions were omitted, as were artifact-attestation functions beyond the Interop slice. No production credentials, network services, or upstream operations.

| Source | Extent | Bytes / SHA-1 of retrieved/local bytes |
| --- | --- | --- |
| `examples/grantex-external-executor-v0.1/run.ts` baseline | lines 1-337 | 11252 / b0cafbfdd2f6699b1216791dcba6f9d7cc8291a7 |
| Same file, candidate | lines 1-337 | SHA-1 420288ce1c5b3e07e6aec7079e5e7da9cb7bd4b2 |
| `src/interopV02.ts` | lines 1-201 | 5835 / 66ff05d63f23ea9c6d1da5d83855e5b24c7cd4ca |
| `src/jcs.ts` | whole | 3726 / 64a4e22156dc52583dac67a99e3ca84f76d77a45 |
| `examples/interop-v0.2/verify-receipt.ts` | whole | 326 / 2f42536418e8da8ac0cf2083a41ca20fe96c6017 |

All four baseline full retrieved blobs also matched Git object SHA-1. Candidate run.ts slice independently re-retrieved at committed candidate and matched executed local bytes. The exact harness blob was read back. Hash matches establish identity to retrieved bytes, not publisher authentication or correctness.

With a complete checkout of each pinned commit and its dependencies:

```sh
npm ci
npm run build
node --test experiments/director-1.1/attempt-identity-and-output.mjs
```

The above complete-checkout procedure is a reproduction instruction, not the actual local invocation. The actual local test was the same node --test command after slice transpilation.

## Executed results

The original 11-probe run showed 6 passes / 5 failures. Added two controls and ran the identical resulting 13-probe harness against both bases.

| Probe | Baseline | Candidate |
| --- | --- | --- |
| Same tuple deterministic, ordinary distinct tuples differ | PASS | PASS |
| Distinct delimiter-bearing executor tuple IDs | FAIL | PASS |
| Distinct delimiter-bearing acknowledgment tuple IDs | FAIL | PASS |
| Full structured binding: own tuples accepted; cross-attempt rejected | PASS | PASS |
| Known failure output matches | PASS | PASS |
| Claimed failure output rejects changed expected canonical artifact | FAIL | PASS |
| Claimed failure output rejects missing expected artifact | FAIL | PASS |
| Malformed failure output claim rejected even if correctly signed | FAIL | PASS |
| Failed outcome without known output accepted | PASS | PASS |
| Unknown without output accepted; unknown with output rejected | PASS | PASS |
| Succeeded outcome rejects changed output | PASS | PASS |
| Literal percent escape distinct from delimiter | PASS | PASS |
| Ordinary fixture ID spelling preserved | PASS | PASS |
| TOTAL | 8 pass / 5 fail, exit 1 | 13 pass / 0 fail, exit 0 |

Raw TAP logs retained locally at execution (not uploaded in this commit); SHA-256 baseline `f16d9459ddf83d7dc1968c0d4ec1edfe470c9fb6d81d5df9a67b0360095be096`; candidate `bb27d1d6e27773d5842bd607b5e58d9429085c5498656f80e857c51899f3f966`. These hashes do not independently establish execution; the harness and exact bases enable reproduction.

## Scoped findings

**D1.1-001.** The constructor's unescaped delimiters conflate distinct nonempty string tuples. Both executor and acknowledgment IDs collide for (generation=g:a, attempt=b) and (generation=g, attempt=a:b). The complete signed executor claim verifier still accepts each correct tuple and rejects A-as-B with `execution_binding_mismatch`. Therefore identifier uniqueness across these tuples is refuted in scope, not full structured attempt binding.

**D1.1-003.** For a correctly signed failed outcome that claims an output digest, the baseline returned `{ok:true}` even when the caller supplied a different artifact, supplied no artifact, or the signed output was malformed. The candidate extends the existing successful-outcome validation to failures that actually claim output, keeping failure without output and timeout without output valid. The expected contract is that a claimed artifact must be verified when the fixture returns a single unqualified success flag. A different contract could expose separate signature and artifact-verification results instead.

**Candidate.** Encode generation and attempt components with encodeURIComponent; keep normal fixture IDs unchanged; verify claimed output on failed outcomes. All 13 tests passed in the exact source-slice experiment. This is a scoped self-check, not independent verification or merge acceptance.

## Open obligations

- Legacy event IDs with escaped characters need a compatibility/migration policy if consumers persist them; historical receipts must not be silently rewritten.
- The candidate fixes delimiter ambiguity across distinct tuples only. No claim of globally unique event IDs, unique distinct observations of the same tuple/outcome, or runtime deduplication. Signed event_id is not recomputed by this validator. Namespace and observation identity remain explicit questions.
- A failed constructor can still default to synthetic output if no explicit output is supplied; it is a synthetic fixture, not production evidence. Clarify construction policy rather than infer a known effect.
- No actual concurrent transactions, stateful idempotence, atomic settlement, authorization verification, crash recovery, external effects or real Grantex integration tested.
- Prior-receipt acknowledgment validation is Director 1.2's complementary lane. This experiment constructs acknowledgment claims but does not execute their semantic verifier.
- Complete build, original test suite, CI, candidate integration and peer assessment remain unresolved. No release or merge requested.
