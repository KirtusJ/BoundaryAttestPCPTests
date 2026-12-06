import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";
import {
  createAcknowledgmentClaim,
  createExecutorClaim,
  createExecutorReceipt,
  syntheticAcknowledgment,
  syntheticExecution,
  syntheticGrant,
  syntheticInput,
  syntheticOutput,
  validateExecutorAcknowledgmentReceipt,
  validateGrantexExecutorReceipt,
} from "../examples/grantex-external-executor-v0.1/run.js";
import { verifyInteropV02Receipt } from "../src/interopV02.js";

type RecordValue = Record<string, unknown>;
const keys = () => generateKeyPairSync("ed25519", {
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const record = (x: unknown) => x as RecordValue;

function fixture(mutatePrior: (claim: RecordValue) => void = () => {}) {
  const { privateKey, publicKey } = keys();
  const grant = syntheticGrant();
  const input = syntheticInput();
  const execution = syntheticExecution("director12-attempt-A", "generation-1");
  const acknowledgment = syntheticAcknowledgment();
  const priorClaim = createExecutorClaim({ grant, input, execution, outcome: "unknown" });
  mutatePrior(priorClaim);
  const priorReceipt = createExecutorReceipt(priorClaim, privateKey, publicKey);
  const ackClaim = createAcknowledgmentClaim({ priorReceipt, execution, acknowledgment });
  const expected = { priorReceipt, execution, acknowledgment };
  const sign = (claim: RecordValue) => JSON.stringify(createExecutorReceipt(claim, privateKey, publicKey));
  const verify = (claim = ackClaim) => validateExecutorAcknowledgmentReceipt(sign(claim), publicKey, expected);
  return { grant, input, execution, acknowledgment, priorReceipt, ackClaim, publicKey, expected, sign, verify };
}

test("Director 1.2: correctly signed unknown and later acknowledgment pass", () => {
  const f = fixture();
  assert.deepEqual(validateGrantexExecutorReceipt(JSON.stringify(f.priorReceipt), f.publicKey, {
    grant: f.grant, input: f.input, execution: f.execution,
  }), { ok: true });
  assert.deepEqual(f.verify(), { ok: true });
});

const adversePriorCases: Array<[string, (claim: RecordValue) => void]> = [
  ["wrong executor profile", c => { record(c.executor_assertion).profile = "unrelated.profile"; }],
  ["wrong action type", c => { c.action_type = "unrelated.action"; }],
  ["client-observed role", c => { c.receipt_role = "client_observed"; }],
  ["wrong record status", c => { c.status = "exported"; }],
  ["unknown with output", c => {
    const successful = createExecutorClaim({ output: syntheticOutput(), outcome: "succeeded" });
    record(c.executor_assertion).output = record(successful.executor_assertion).output;
  }],
];
for (const [name, mutation] of adversePriorCases) {
  test("Director 1.2: rejects authentic prior receipt with " + name, () => {
    const f = fixture(mutation);
    // Both signatures must pass. This is a profile-semantics test, not a signature-failure test.
    assert.deepEqual(verifyInteropV02Receipt(JSON.stringify(f.priorReceipt), f.publicKey), { ok: true });
    assert.deepEqual(verifyInteropV02Receipt(f.sign(f.ackClaim), f.publicKey), { ok: true });
    assert.equal(validateGrantexExecutorReceipt(JSON.stringify(f.priorReceipt), f.publicKey, {
      grant: f.grant, input: f.input, execution: f.execution,
    }).ok, false);
    assert.equal(f.verify().ok, false);
  });
}

test("Director 1.2: rejects validly signed non-unknown prior receipt", () => {
  const f = fixture(c => { record(c.executor_assertion).outcome = "failed"; });
  assert.deepEqual(f.verify(), { ok: false, reason: "prior_receipt_must_be_unknown" });
});
for (const [field, value] of [["attempt_id", "director12-attempt-B"], ["generation", "generation-2"]]) {
  test("Director 1.2: rejects different prior " + field, () => {
    const f = fixture(c => { record(record(c.executor_assertion).execution)[field] = value; });
    assert.deepEqual(f.verify(), { ok: false, reason: "prior_execution_binding_mismatch" });
  });
}
test("Director 1.2: rejects different acknowledgment attempt", () => {
  const f = fixture();
  record(record(f.ackClaim.executor_acknowledgment).execution).attempt_id = "director12-attempt-B";
  assert.deepEqual(f.verify(), { ok: false, reason: "execution_binding_mismatch" });
});
test("Director 1.2: rejects changed prior receipt digest", () => {
  const f = fixture();
  record(record(f.ackClaim.executor_acknowledgment).prior_receipt).digest = "sha256:" + "0".repeat(64);
  assert.deepEqual(f.verify(), { ok: false, reason: "prior_receipt_binding_mismatch" });
});
test("Director 1.2: rejects changed acknowledgment digest", () => {
  const f = fixture();
  record(record(f.ackClaim.executor_acknowledgment).acknowledgment).digest = "sha256:" + "0".repeat(64);
  assert.deepEqual(f.verify(), { ok: false, reason: "acknowledgment_digest_mismatch" });
});
test("Director 1.2: rejects acknowledgment before prior receipt", () => {
  const f = fixture();
  record(record(f.ackClaim.executor_acknowledgment).acknowledgment).observed_at = "2026-11-27T20:14:00.000Z";
  assert.deepEqual(f.verify(), { ok: false, reason: "acknowledgment_precedes_prior_receipt" });
});
test("Director 1.2: rejects corrupted prior signature", () => {
  const f = fixture();
  f.priorReceipt.signature = "invalid";
  // Rebind the acknowledgment to the mutated prior so only the prior signature is defective.
  const ack = createAcknowledgmentClaim({ priorReceipt: f.priorReceipt, execution: f.execution, acknowledgment: f.acknowledgment });
  assert.deepEqual(f.verify(ack), { ok: false, reason: "invalid_prior_receipt_signature" });
});
test("Director 1.2: rejects corrupted acknowledgment signature", () => {
  const f = fixture();
  const receipt = JSON.parse(f.sign(f.ackClaim));
  receipt.signature = "invalid";
  assert.deepEqual(validateExecutorAcknowledgmentReceipt(JSON.stringify(receipt), f.publicKey, f.expected), { ok: false, reason: "invalid_signature" });
});
