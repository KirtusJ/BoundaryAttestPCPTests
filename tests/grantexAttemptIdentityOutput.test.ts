// Native TypeScript port of Director 1.1's 13 regression controls.
// Original: experiments/director-1.1/attempt-identity-and-output.mjs
// Git blob 75fec18ae1bbe5275df12292f8e431b5dd3d8bb5. Assertions preserved.
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";
import {
  createAcknowledgmentClaim,
  createExecutorClaim,
  createExecutorReceipt,
  syntheticExecution,
  syntheticGrant,
  syntheticInput,
  syntheticOutput,
  validateGrantexExecutorReceipt,
} from "../examples/grantex-external-executor-v0.1/run.js";

type RecordValue = Record<string, unknown>;
const record = (value: unknown) => value as RecordValue;

const { privateKey, publicKey } = generateKeyPairSync("ed25519", {
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const grant = syntheticGrant();
const input = syntheticInput();
const output = { error: "synthetic rejected request" };
const A = syntheticExecution("b", "g:a");
const B = syntheticExecution("a:b", "g");
const C = syntheticExecution("c", "g");
const signed = (claim: RecordValue) => createExecutorReceipt(claim, privateKey, publicKey);
const check = (receipt: RecordValue, execution: RecordValue, expectedOutput: RecordValue | undefined) => validateGrantexExecutorReceipt(
  JSON.stringify(receipt), publicKey, { grant, input, execution, output: expectedOutput },
);
const succeeded = (execution: RecordValue) => createExecutorClaim({ grant, input, output: syntheticOutput(), execution });
const failed = () => createExecutorClaim({ grant, input, output, execution: A, outcome: "failed" });
const timeout = (execution: RecordValue) => signed(createExecutorClaim({ grant, input, execution, outcome: "unknown" }));

test("D1.1-001 control: equal tuples reproduce the event id and ordinary distinct tuples differ", () => {
  assert.equal(succeeded(A).event_id, succeeded(A).event_id);
  assert.notEqual(succeeded(B).event_id, succeeded(C).event_id);
});

test("D1.1-001: distinct delimiter-bearing tuples must not share an executor event id", () => {
  assert.notEqual(succeeded(A).event_id, succeeded(B).event_id);
});

test("D1.1-001: distinct delimiter-bearing tuples must not share an acknowledgment event id", () => {
  const a = createAcknowledgmentClaim({ priorReceipt: timeout(A), execution: A });
  const b = createAcknowledgmentClaim({ priorReceipt: timeout(B), execution: B });
  assert.notEqual(a.event_id, b.event_id);
});

test("D1.1-001 control: full tuple binding rejects cross-attempt reuse despite event-id collision", () => {
  const a = signed(succeeded(A));
  const b = signed(succeeded(B));
  assert.deepEqual(check(a, A, syntheticOutput()), { ok: true });
  assert.deepEqual(check(b, B, syntheticOutput()), { ok: true });
  assert.deepEqual(check(a, B, syntheticOutput()), { ok: false, reason: "execution_binding_mismatch" });
});

test("D1.1-003 control: known failed-outcome output matches", () => {
  assert.deepEqual(check(signed(failed()), A, output), { ok: true });
});

test("D1.1-003: a claimed failed-outcome output must reject changed expected bytes", () => {
  assert.deepEqual(check(signed(failed()), A, { error: "other" }), { ok: false, reason: "output_digest_mismatch" });
});

test("D1.1-003: a claimed failed-outcome output must not verify without supplied bytes", () => {
  assert.deepEqual(check(signed(failed()), A, undefined), { ok: false, reason: "output_digest_mismatch" });
});

test("D1.1-003: malformed failed-outcome output binding is rejected even if correctly signed", () => {
  const claim = failed();
  record(claim.executor_assertion).output = { digest: "not-a-digest", representation: "invalid" };
  assert.deepEqual(check(signed(claim), A, output), { ok: false, reason: "invalid_output_binding" });
});

test("D1.1-003 control: failure with no known output may remain a valid narrow claim", () => {
  const claim = failed();
  delete record(claim.executor_assertion).output;
  assert.deepEqual(check(signed(claim), A, undefined), { ok: true });
});

test("D1.1-003 control: unknown outcome without claimed output is valid; with claimed output is rejected", () => {
  assert.deepEqual(check(timeout(A), A, undefined), { ok: true });
  const claim = createExecutorClaim({ grant, input, execution: A, outcome: "unknown" });
  record(claim.executor_assertion).output = record(failed().executor_assertion).output;
  assert.deepEqual(check(signed(claim), A, undefined), { ok: false, reason: "unknown_outcome_must_not_claim_output" });
});

test("D1.1-003 control: a succeeded-outcome receipt rejects changed output", () => {
  assert.deepEqual(check(signed(succeeded(A)), A, { error: "other" }), { ok: false, reason: "output_digest_mismatch" });
});

test("D1.1-001 control: escaping must distinguish a delimiter from a literal escape sequence", () => {
  const percent = syntheticExecution("b", "g%3Aa");
  assert.notEqual(succeeded(A).event_id, succeeded(percent).event_id);
  assert.notEqual(
    createAcknowledgmentClaim({ priorReceipt: timeout(A), execution: A }).event_id,
    createAcknowledgmentClaim({ priorReceipt: timeout(percent), execution: percent }).event_id,
  );
});

test("D1.1-001 control: ordinary fixture identifiers retain their existing spelling", () => {
  const execution = syntheticExecution("attempt-A", "generation-1");
  assert.equal(succeeded(execution).event_id, "grantex-executor:generation-1:attempt-A:succeeded");
  assert.equal(createAcknowledgmentClaim({ priorReceipt: timeout(execution), execution }).event_id,
    "grantex-executor-ack:generation-1:attempt-A");
});
