import { rpc, scValToNative } from "@stellar/stellar-sdk";

function jsonSafe(value) {
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, jsonSafe(item)]));
  return value;
}

export class SorobanEventIndexer {
  cursor;
  timer;
  running = false;
  initialized = false;
  retryAttempt = 0;
  nextAttemptAt = 0;

  constructor(resolver, store, options = {}) {
    this.resolver = resolver;
    this.store = store;
    this.intervalMs = options.intervalMs ?? Number(process.env.INDEXER_INTERVAL_MS ?? 8000);
    this.rpcUrl = options.rpcUrl ?? process.env.SOROBAN_RPC_URL ?? "https://soroban-testnet.stellar.org";
    this.network = options.network ?? process.env.CAATINGA_NETWORK ?? "testnet";
    this.rpc = options.rpc ?? new rpc.Server(this.rpcUrl, { timeout: 8000 });
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.cursor = this.store.getCursor();
    this.tick();
    this.timer = setInterval(() => this.tick(), this.intervalMs);
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
  }

  async tick() {
    if (!this.running) return;
    if (Date.now() < this.nextAttemptAt) return;
    try {
      const deployment = await this.resolver.snapshot();
      if (deployment.status === "not_deployed" || deployment.contractId === "NOT_DEPLOYED") return;
      if (!this.cursor && !this.initialized) {
        const latest = await this.rpc.getLatestLedger();
        const configuredStart = Number(process.env.INDEXER_START_LEDGER ?? 0);
        this.startLedger = configuredStart > 0 ? configuredStart : Math.max(1, latest.sequence - 100);
        this.initialized = true;
      }
      const request = this.cursor
        ? { cursor: this.cursor, limit: 100, filters: [{ type: "contract", contractIds: [deployment.contractId] }] }
        : { startLedger: this.startLedger, limit: 100, filters: [{ type: "contract", contractIds: [deployment.contractId] }] };
      const response = await this.rpc.getEvents(request);
      for (const event of response.events ?? []) this.store.insert(this.normalizeEvent(event, deployment.contractId));
      if (response.cursor) this.cursor = response.cursor;
      if (response.cursor) this.store.setCursor(response.cursor);
      this.retryAttempt = 0;
      this.nextAttemptAt = 0;
    } catch (error) {
      this.retryAttempt += 1;
      const delay = Math.min(30000, 1000 * (2 ** Math.min(this.retryAttempt - 1, 5)));
      this.nextAttemptAt = Date.now() + delay;
      this.store.recordFailure(`Indexer poll failed: ${error instanceof Error ? error.message : "unknown RPC error"}`);
      this.store.recordRetry(`Retry ${this.retryAttempt} scheduled in ${delay}ms`);
    }
  }

  normalizeEvent(event, contractId) {
    const topics = (event.topic ?? []).map((topic) => jsonSafe(scValToNative(topic)));
    const value = jsonSafe(scValToNative(event.value));
    return {
      id: `${this.network}:${contractId}:${event.id}`,
      network: this.network,
      contractId,
      ledger: event.ledger,
      transactionHash: event.transactionHash ?? event.id,
      eventIndex: event.operationIndex ?? event.transactionIndex ?? 0,
      topics,
      action: topics[1] ?? "contract_event",
      value,
      receivedAt: new Date().toISOString(),
    };
  }
}
