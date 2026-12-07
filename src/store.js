import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export class EventStore {
  events = new Map();
  activity = [];
  metrics = { processed: 0, duplicates: 0, retries: 0, failures: 0 };
  cursor = null;
  persistQueue = Promise.resolve();

  constructor({ persistencePath = null } = {}) {
    this.persistencePath = persistencePath;
    this.ready = this.hydrate();
  }

  async hydrate() {
    if (!this.persistencePath) return;
    try {
      const saved = JSON.parse(await readFile(this.persistencePath, "utf8"));
      for (const event of saved.events ?? []) this.events.set(event.id, event);
      this.activity = saved.activity ?? [];
      this.metrics = { ...this.metrics, ...(saved.metrics ?? {}) };
      this.cursor = saved.cursor ?? null;
    } catch (error) {
      if (error.code !== "ENOENT") console.error("Sentinel state restore failed:", error.message);
    }
  }

  insert(event) {
    if (this.events.has(event.id)) {
      this.metrics.duplicates += 1;
      this.addActivity("duplicate", `Ignored duplicate event ${event.id}`);
      return false;
    }
    this.events.set(event.id, event);
    this.metrics.processed += 1;
    this.addActivity("success", `Indexed ${event.action ?? "contract event"} from ledger ${event.ledger}`);
    this.persistSoon();
    return true;
  }

  list(limit = 100) {
    return [...this.events.values()].sort((a, b) => b.ledger - a.ledger).slice(0, limit);
  }

  count() {
    return this.events.size;
  }

  addActivity(type, message) {
    this.activity.unshift({ type, message, at: new Date().toISOString() });
    this.activity = this.activity.slice(0, 30);
    this.persistSoon();
  }

  recordFailure(message) {
    this.metrics.failures += 1;
    this.addActivity("failure", message);
  }

  recordRetry(message = "RPC retry scheduled with exponential backoff") {
    this.metrics.retries += 1;
    this.addActivity("retry", message);
  }

  getCursor() {
    return this.cursor;
  }

  setCursor(cursor) {
    this.cursor = cursor;
    this.persistSoon();
  }

  persistSoon() {
    if (!this.persistencePath) return;
    this.persistQueue = this.persistQueue.then(async () => {
      await mkdir(dirname(this.persistencePath), { recursive: true });
      const temporaryPath = `${this.persistencePath}.tmp`;
      await writeFile(temporaryPath, JSON.stringify({ version: 1, events: this.list(1000), activity: this.activity, metrics: this.metrics, cursor: this.cursor }, null, 2));
      await rename(temporaryPath, this.persistencePath);
    }).catch((error) => console.error("Sentinel state persist failed:", error.message));
  }

  summary() {
    return {
      ...this.metrics,
      indexedEvents: this.count(),
      persistence: this.persistencePath ? "durable" : "memory",
      reliability: this.metrics.failures === 0 ? 100 : Math.max(0, Math.round((this.metrics.processed / (this.metrics.processed + this.metrics.failures)) * 100)),
      activity: this.activity,
    };
  }

  seedDemo(contractId) {
    const now = Date.now();
    const demoEvents = [
      { action: "bounty_created", value: { bountyId: "#0142", reward: "250 XLM" }, ledger: 1287401 },
      { action: "work_submitted", value: { bountyId: "#0142", proof: "ipfs://Qm..." }, ledger: 1287418 },
      { action: "bounty_approved", value: { bountyId: "#0142", status: "ready_for_payout" }, ledger: 1287430 },
    ];
    for (const [eventIndex, event] of demoEvents.entries()) {
      this.insert({
        id: `demo:${contractId}:${event.ledger}:${eventIndex}`,
        network: "testnet",
        contractId,
        transactionHash: `demo-tx-${eventIndex + 1}`,
        eventIndex,
        topics: ["bounty_vault", event.action],
        receivedAt: new Date(now - (demoEvents.length - eventIndex) * 42000).toISOString(),
        ...event,
      });
    }
    this.addActivity("success", "Demo stream replayed with idempotency protection");
  }
}
