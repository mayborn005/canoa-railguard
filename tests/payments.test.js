import test from "node:test";
import assert from "node:assert/strict";
import { PaymentOrchestrator } from "../src/payments.js";

test("payment journey records a failed partial state and recovers idempotently", () => {
  const payments = new PaymentOrchestrator();
  const payment = payments.simulateDemo();
  assert.equal(payment.status, "settled");
  assert.ok(payment.history.some((entry) => entry.status === "failed"));
  assert.equal(payments.summary().retrySafe, true);
  assert.equal(payments.simulateDemo().history.length, payment.history.length);
});

test("invalid transitions are rejected", () => {
  const payments = new PaymentOrchestrator();
  payments.createIntent({ id: "test-payment" });
  assert.throws(() => payments.transition("test-payment", "settled"), /invalid payment transition/);
});

test("out-of-order and duplicate webhooks cannot move a payment backwards", () => {
  const payments = new PaymentOrchestrator();
  const payment = payments.createIntent({ id: "webhook-payment", gross: 125, feeBps: 80, asset: "USDC (SAC)" });
  payments.recordWebhook(payment.id, { eventId: "funding", status: "funding" });
  const stale = payments.recordWebhook(payment.id, { eventId: "late-created", status: "created" });
  const duplicate = payments.recordWebhook(payment.id, { eventId: "funding", status: "funding" });
  assert.equal(stale.ignored, true);
  assert.equal(duplicate.duplicate, true);
  assert.equal(payments.get(payment.id).status, "funding");
  assert.equal(payments.summary().duplicatesBlocked, 2);
});

test("receipt exposes a deterministic verification digest", () => {
  const payments = new PaymentOrchestrator();
  const payment = payments.createIntent({ id: "receipt-payment", gross: 100 });
  const first = payments.receipt(payment.id);
  const second = payments.receipt(payment.id);
  assert.match(first.digest, /^[a-f0-9]{64}$/);
  assert.equal(first.digest, second.digest);
});
