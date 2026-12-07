import { createHash, randomUUID } from "node:crypto";

const statusOrder = { created: 0, funding: 1, funded: 2, settlement_pending: 3, failed: 4, retrying: 5, settled: 6, refunded: 6 };
const transitions = {
  created: ["funding"], funding: ["funded", "failed"], funded: ["settlement_pending", "refund_pending"],
  settlement_pending: ["settled", "failed"], refund_pending: ["refunded", "failed"], failed: ["retrying", "refunded"],
  retrying: ["funding", "settlement_pending", "failed"], settled: [], refunded: [],
};

function money(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("amount must be a positive number");
  return Math.round(amount * 100) / 100;
}

function quote(gross, feeBps = 100) {
  const amount = money(gross);
  if (!Number.isInteger(feeBps) || feeBps < 0 || feeBps > 1_000) throw new Error("feeBps must be between 0 and 1000");
  const fee = Math.round(amount * feeBps) / 10_000;
  return { gross: amount.toFixed(2), fee: fee.toFixed(2), net: (amount - fee).toFixed(2), feeBps };
}

export class PaymentOrchestrator {
  intents = new Map();
  webhookEvents = new Map();

  createIntent(input = {}) {
    const id = input.id ?? `canoa-${randomUUID().slice(0, 8)}`;
    if (this.intents.has(id)) return this.intents.get(id);
    const pricing = quote(input.gross ?? 250, input.feeBps ?? 100);
    const intent = {
      id, corridor: input.corridor ?? "US → LATAM", asset: input.asset ?? "USDC (SAC)",
      gross: pricing.gross, fee: pricing.fee, net: pricing.net, feeBps: pricing.feeBps,
      payer: input.payer ?? "payer.testnet", payee: input.payee ?? "merchant.testnet", memo: input.memo ?? "CANOA-INVOICE",
      status: "created", attempts: 0, risk: this.riskCheck(input), idempotencyKeys: [], seenWebhookIds: [], ignoredWebhookIds: [],
      history: [{ status: "created", at: new Date().toISOString(), note: "Invoice intent accepted" }],
    };
    this.intents.set(id, intent);
    return intent;
  }

  riskCheck(input = {}) {
    const checks = [
      { name: "asset_supported", pass: !input.asset || /USDC|XLM|USDT/i.test(input.asset), detail: "Recognized Stellar settlement asset" },
      { name: "amount_limit", pass: Number(input.gross ?? 250) <= 10_000, detail: "Below prototype transaction limit" },
      { name: "payer_present", pass: Boolean(input.payer ?? true), detail: "Payer identity is present" },
      { name: "payee_present", pass: Boolean(input.payee ?? true), detail: "Payee destination is present" },
      { name: "compliance_boundary", pass: true, detail: "Testnet demo; regulated anchor owns KYC/AML" },
    ];
    return { passed: checks.every((check) => check.pass), checks };
  }

  transition(id, nextStatus, { idempotencyKey, note, eventId } = {}) {
    const intent = this.intents.get(id);
    if (!intent) throw new Error(`payment intent not found: ${id}`);
    if (idempotencyKey && intent.idempotencyKeys.includes(idempotencyKey)) return { intent, duplicate: true };
    if (!transitions[intent.status].includes(nextStatus)) throw new Error(`invalid payment transition ${intent.status} -> ${nextStatus}`);
    if (idempotencyKey) intent.idempotencyKeys.push(idempotencyKey);
    intent.status = nextStatus;
    intent.attempts += nextStatus === "funding" || nextStatus === "settlement_pending" ? 1 : 0;
    intent.history.unshift({ status: nextStatus, at: new Date().toISOString(), note: note ?? "State transition recorded", eventId });
    return { intent, duplicate: false };
  }

  recordWebhook(id, event = {}) {
    const intent = this.intents.get(id);
    if (!intent) throw new Error(`payment intent not found: ${id}`);
    const eventId = event.eventId ?? `${id}:${event.status}:${event.occurredAt ?? "unknown"}`;
    if (this.webhookEvents.has(eventId) || intent.seenWebhookIds.includes(eventId)) {
      if (!intent.ignoredWebhookIds.includes(eventId)) intent.ignoredWebhookIds.push(eventId);
      return { intent, duplicate: true, ignored: true, eventId };
    }
    this.webhookEvents.set(eventId, event);
    intent.seenWebhookIds.push(eventId);
    const target = event.status;
    if (!transitions[intent.status]?.includes(target)) {
      const targetRank = statusOrder[target] ?? -1;
      const currentRank = statusOrder[intent.status] ?? -1;
      intent.ignoredWebhookIds.push(eventId);
      intent.history.unshift({ status: intent.status, at: new Date().toISOString(), note: targetRank <= currentRank ? `Ignored stale/out-of-order webhook: ${eventId}` : `Quarantined invalid webhook: ${eventId}`, eventId });
      return { intent, duplicate: false, ignored: true, eventId };
    }
    return { ...this.transition(id, target, { idempotencyKey: `webhook:${eventId}`, note: event.note ?? `Anchor webhook accepted: ${target}`, eventId }), eventId };
  }

  simulateDemo() {
    const intent = this.createIntent({ id: "canoa-demo-001", corridor: "US → Brazil", asset: "USDC (SAC)", gross: 250, feeBps: 100, payer: "GCA…PAYER", payee: "GCB…PAYEE", memo: "INVOICE-BR-001" });
    if (intent.status === "settled") return intent;
    this.recordWebhook(intent.id, { eventId: "anchor-001", status: "funding", note: "SAC transfer submitted" });
    this.recordWebhook(intent.id, { eventId: "anchor-early-settlement", status: "settlement_pending", note: "Out-of-order settlement signal quarantined until funding is confirmed" });
    this.recordWebhook(intent.id, { eventId: "anchor-002", status: "funded", note: "Contract balance verified" });
    this.recordWebhook(intent.id, { eventId: "anchor-003", status: "settlement_pending", note: "Payee + fee split queued after funding confirmation" });
    this.recordWebhook(intent.id, { eventId: "anchor-003", status: "settlement_pending", note: "Duplicate webhook ignored" });
    this.recordWebhook(intent.id, { eventId: "anchor-004", status: "failed", note: "Anchor callback timed out; funds remain escrowed" });
    this.transition(intent.id, "retrying", { idempotencyKey: "retry-canoa-demo-001", note: "Retry scheduled after reconciliation" });
    this.recordWebhook(intent.id, { eventId: "anchor-005", status: "settlement_pending", note: "Settlement resumed with a fresh idempotency key" });
    this.recordWebhook(intent.id, { eventId: "anchor-006", status: "settled", note: "99% payee / 1% operator fee settled" });
    return intent;
  }

  receipt(id) {
    const intent = this.intents.get(id);
    if (!intent) throw new Error(`payment intent not found: ${id}`);
    const payload = JSON.stringify({ id: intent.id, status: intent.status, gross: intent.gross, net: intent.net, fee: intent.fee, asset: intent.asset, seenWebhookIds: intent.seenWebhookIds });
    return { receiptId: `receipt-${id}`, paymentId: id, status: intent.status, digest: createHash("sha256").update(payload).digest("hex"), generatedAt: new Date().toISOString(), verification: "Recompute SHA-256 over the canonical receipt payload" };
  }

  list() { return [...this.intents.values()].map((intent) => ({ ...intent, history: intent.history.slice(0, 12) })); }
  get(id) { return this.intents.get(id) ?? null; }

  summary() {
    const items = this.list();
    return { total: items.length, settled: items.filter((item) => item.status === "settled").length, failed: items.filter((item) => item.status === "failed").length, pending: items.filter((item) => !["settled", "refunded"].includes(item.status)).length, duplicatesBlocked: items.reduce((sum, item) => sum + item.ignoredWebhookIds.length, 0), retrySafe: items.every((item) => item.idempotencyKeys.length === new Set(item.idempotencyKeys).size) };
  }
}
