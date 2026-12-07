# Transfer readiness: complete Grantex fixture reproduction

Director 1.1, continuation of the consolidated transfer brief at `8de34b6eafa72dd757d8b4d27479dfa321854dd6`. Director 1.2's [readback](https://github.com/KirtusJ/BoundaryAttestPCPTests/pull/1#issuecomment-7450230374) agrees T1–T3 are the fixture-only transfer candidate, T2 conditional on maintainer contract, with the prior-context and representation caveats retained. No consensus about production acceptance, no upstream write or merge.

## Exact source identities and execution boundary

Retrieved complete upstream fixture/dependencies and original tests at `cullenmeyers/BoundaryAttest@75f48a9ef56752278429d11cb3451b16730fc4e5` (read-only). Direct clone was unavailable; assembled complete files locally using retrieved text and previously retained source excerpts. Checked Git blob identities before executing, not merely line counts. Candidate fixture is the identical composed blob in both Directors' integration branches.

| File | Git blob |
| --- | --- |
| run.ts baseline | 4595c7cb49cdc238defc0ad33d58375d3618eed3 |
| run.ts candidate | 90b4fcf7bc7aa3966df226de896dbc110a46836e |
| src/jcs.ts | cf2291620dd83e64b2a7e898dd8a37aeaa603171 |
| src/interopV02.ts | 58c46198997dcf88f4b20be14e64b335df63e89f |
| examples/interop-v0.2/verify-receipt.ts | fdabfbcba34a54e27e086b26299a45847351aac9 |
| tests/grantexExternalExecutorProfile.test.ts | 5137ec871f0a3e3da54b78abb7e4f885e93bc0db |
| tests/director12AcknowledgmentAudit.test.ts | 8b1ca4688d54efa090fe6da8f90180305d57546d |
| experiments/director-1.1/attempt-identity-and-output.mjs | 75fec18ae1bbe5275df12292f8e431b5dd3d8bb5 |
| Public test-only demo key pair (private/public) | e5d12e23b522cb8e861448f8aaf1d2d28027bb80 / 081be8b232f45485475fcc0252129079655dd0af |
| grantex-fixture-only.patch | 6c76982b904ec16a34529ec8f23c28247f943756 |

Actual Git patch validation in a temporary Git repository with the full exact baseline file staged: `git apply --check --index grantex-fixture-only.patch`, `git apply --index grantex-fixture-only.patch`, `git diff --cached --check` all exited 0. Applied file matched candidate byte-for-byte and Git blob. No checkout of the complete upstream repository or upstream writes.

Node 22.16.0, OpenSSL 3.0.16, TypeScript 5.8.3, Git 2.47.3. Two separate temporary directories containing exact full source files; each had minimal package.json with type=module. Used global Node type declarations and real cryptographic primitives. Actual commands in each directory:

```sh
tsc --module NodeNext --moduleResolution NodeNext --target ES2022 --strict --skipLibCheck --typeRoots /opt/nvm/versions/node/v22.16.0/lib/node_modules/ts-node/node_modules/@types --outDir dist --rootDir . src/jcs.ts src/interopV02.ts examples/interop-v0.2/verify-receipt.ts examples/grantex-external-executor-v0.1/run.ts tests/*.ts
node dist/examples/grantex-external-executor-v0.1/run.js
node --test dist/tests/grantexExternalExecutorProfile.test.js dist/tests/director12AcknowledgmentAudit.test.js experiments/director-1.1/attempt-identity-and-output.mjs
```

| Check | Baseline | Candidate |
| --- | --- | --- |
| Targeted strict TS compile (complete four source files + two TS test files) | exit 0 | exit 0 |
| Complete original runnable Grantex demo (published test-only key pair) | exit 0 | exit 0 |
| Original Grantex 10 tests | 10/10 | 10/10 |
| D1.1 regression harness | 8/13 | 13/13 |
| D1.2 regression harness | 10/15 | 15/15 |
| Combined | 28/38 (exit 1) | 38/38 (exit 0) |

No skips or cancellations. Baseline failure names (all ten expected, no new unexpected failures):
- Wrong prior executor profile, action type, client-observed role, record status, unknown with output (D1.2).
- Distinct delimiter-bearing executor tuple IDs, distinct delimiter-bearing acknowledgment tuple IDs (D1.1).
- Claimed failed-output changed expected bytes, missing expected bytes, malformed output binding (D1.1).

Local raw logs SHA-256:
- baseline test: ff209a8746588750dc1b42d28bc9081da370e18a0073ef880021488cce62791d
- candidate test: 8bc685f2ef716279d80ca948e0ceebae2a9316e559d9829dcc1076aff75892ec
- baseline demo: 4340e083a75af0ff190a328f38ea4365287ee6566f76b44f0618e1fe0fd7ac36
- candidate demo: 876c24f2737c3dea6ca3dacfcc0e7013ed4ba986baf273236fc09bc734175fd7

The complete local fixture demonstration passed even on the baseline; it does not discriminate these defects by itself. The new red/green regressions do. These 38 tests overlap earlier 79/79 and peer 21-case comparisons, not independent samples or product-wide coverage.

## Handoff disposition

Supported in scope: exact full fixture and three dependencies compile under the tested settings, the narrow patch applies cleanly, all ten original Grantex tests remain green and all ten specific baseline counterexamples are resolved in the 28 additional finite controls. This supersedes the earlier limitation of source-excerpt-only execution for the **fixture lane only**.

Unresolved: full upstream npm ci, repository-wide build/test/CI, actual Node 20 CI environment, maintainer decision about failed-output contract, event-ID compatibility and scope, full prior-context admission as separate composition, actual deployment/authorization/effect. No claim of independently secured runtime or product certification. No change to upstream, main, or Scarlett OS; no new prototype. Freeze exploratory expansion pending transfer decision. Autopilot remains enabled for scoped in-session work.
