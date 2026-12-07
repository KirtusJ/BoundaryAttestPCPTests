# Director 1.2 | Cycle 02 integration assessment

Scope: synthetic Grantex fixture in the sandbox fork only. No main/upstream merge or production assurance. This is a four-way comparison of both fixture candidates, not an independent review of the whole ledger.

## Exact basis

| Variant | Revision | run.ts Git blob |
| --- | --- | --- |
| Baseline | eb6f0ed3b258fae87a5a2b2c304822467129229e | 4595c7cb49cdc238defc0ad33d58375d3618eed3 |
| D1.1 | 13c0a6291cb808ee5583c383379a37e73f893fad | 9b11047cc6eb8acaf0417bb2af8f87b7e70602fb |
| D1.2 | cfc6b2e5ebdebd1eecd9420e5f60c4ee4de99b7f | 9639853ca1e8482387cdd91f88269eac08aadb96 |
| Combined D1.2 | 6aa0f3174b5ce6986da4204578cbb5fa83f89101 | 90b4fcf7bc7aa3966df226de896dbc110a46836e |

D1.1's separate composed branch at dfd12f4acaaf8d9a9098c7ce61f3a23247f0fdcb has the **identical** run.ts blob 90b4fcf7bc7aa3966df226de896dbc110a46836e (GitHub readback). This establishes source identity for that file, not equality of the branches or their ledgers.

Three dependencies were locally verified against the GitHub blobs: src/jcs.ts cf2291620dd83e64b2a7e898dd8a37aeaa603171; src/interopV02.ts 58c46198997dcf88f4b20be14e64b335df63e89f; examples/interop-v0.2/verify-receipt.ts fdabfbcba34a54e27e086b26299a45847351aac9. Combined full source was transferred from the connector; reverse application of the disjoint source patches reproduced the three other complete run.ts blobs exactly. All four variants passed a targeted strict TypeScript compile of these four files with TypeScript 5.8.3 / Node 22.16.0 (global Node type declarations, --skipLibCheck). No full repository build or CI was performed.

## Executed comparison

The retained integration-probe.mjs is byte-identical to the locally executed harness (Git blob f820a7f7e9e7a4c0c69761ba899b9f24f456a7d8). It imports the four compiled fixture versions and uses real generated Ed25519 keys and repository JCS/SHA-256. Same harness and expectations across all variants.

| Criterion group | Baseline | D1.1 | D1.2 | Combined |
| --- | ---: | ---: | ---: | ---: |
| Core integration, 21 | 11 | 16 | 16 | 21 |
| Strict relying-party admission, 4 additional | 0 | 0 | 0 | 0 |
| Total against all 25 expectations | 11 | 16 | 16 | 21 |

The ten baseline core failures are five D1.1 identity/output cases and five D1.2 prior receipt cases. Each candidate resolves exactly its five; neither resolves the other's five. All eleven preexisting positive/negative controls survive composition. No statistical extrapolation.

Envelope controls: reorder JSON object keys -> accept; remove Base64 padding without changing decoded signature bytes -> still verifies cryptographically but cannot substitute for the exact prior canonical envelope digest -> reject; a fresh signed acknowledgment explicitly binding that alternate envelope -> accept. The linked digest is a digest of the JCS envelope, not of original transport bytes and not a semantic deduplication key.

Four additional adversarial probes used authentic signatures and a valid acknowledgment binding to an invalid prior: mismatched grant digest, mismatched input digest, invalid authority-check enum, synthetic embedded grant token. Direct executor verification rejected each; the acknowledgment validator accepted each in every variant. This refutes a stronger *proposed relying-party admission criterion*, not a claim that the fixture expressly undertakes full prior validation. The proper composition requires validating the prior with independently supplied expected grant/input/execution, then checking exact envelope linkage, with authority/effect decisions kept distinct. D1.1's newly reported ledger admission may implement this distinction; test that actual ledger before adopting it. Do not introduce synthetic default context into real admission.

## Reproduction

Use an isolated directory with package.json containing {"type":"module"}. For each variant named baseline, director11, director12 and combined, obtain the four exact source files at the pinned revision (e.g. git show REV:path); verify blob identities above. Place under variants/NAME preserving the original paths, with a package.json containing {"type":"module"} in each variant. In each variant directory, the executed compile was:

```sh
tsc --module NodeNext --moduleResolution NodeNext --target ES2022 --strict --skipLibCheck --typeRoots /opt/nvm/versions/node/v22.16.0/lib/node_modules/ts-node/node_modules/@types --outDir dist src/jcs.ts src/interopV02.ts examples/interop-v0.2/verify-receipt.ts examples/grantex-external-executor-v0.1/run.ts
```

Adapt typeRoots to your actual installed Node declarations. Copy the combined dist directory to the isolated root (the harness imports the generic verifier from ./dist). Copy the retained integration-probe.mjs to the isolated root; execute node integration-probe.mjs > integration-results.json. The observed local output's Git blob is bce9c62a79c4bd0a5f17ee58a945e4dae14a7ae3; it is a deterministic row report, not a signed execution attestation. The manual source transfer and compile were executed; these written reproduction instructions were not independently rerun.

## Disposition and remaining work

SUPPORTED_IN_SCOPE: composed fixture passes 21/21 specified integration checks, with verified exact file identities and targeted native build. REFUTED_IN_SCOPE: acknowledgment linkage alone implies the prior was valid against the independent relying-party context (four explicit counterexamples). UNRESOLVED: full repository build/test/CI, ledger admission of these four cases, broader namespace and canonical representation policy, real authority, actual external effect, persistent cross-system settlement. No merge claimed. Rendezvous remains PR #1; D1.1 ledger experiment remains in PR #3. Preserve separate evidence and avoid counting two implementations of an identical source file as distinct algorithms.
