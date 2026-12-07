import test from "node:test";
import assert from "node:assert/strict";
import { ArtifactResolver } from "../src/artifacts.js";
import { SorobanEventIndexer } from "../src/indexer.js";
import { EventStore } from "../src/store.js";

test("resolves the active Canoa contract from Caatinga artifacts", async () => {
  const resolver = new ArtifactResolver("./caatinga.artifacts.json", "testnet");
  const deployment = await resolver.snapshot();
  assert.equal(deployment.contract, "canoaSettlement");
  assert.match(deployment.contractId, /^C[A-Z2-7]{55}$/);
  assert.match(deployment.wasmHash, /^[a-f0-9]{64}$/);
});

test("deduplicates events by deterministic event id", () => {
  const store = new EventStore();
  const event = {
    id: "testnet:contract:42:tx:0",
    network: "testnet",
    contractId: "C...",
    ledger: 42,
    transactionHash: "tx",
    eventIndex: 0,
    topics: ["bounty_created"],
    value: { bountyId: "1" },
    receivedAt: new Date().toISOString(),
  };
  assert.equal(store.insert(event), true);
  assert.equal(store.insert(event), false);
  assert.equal(store.count(), 1);
});

test("replaying the demo stream does not create duplicate events", () => {
  const store = new EventStore();
  store.seedDemo("CDEMO");
  store.seedDemo("CDEMO");
  assert.equal(store.count(), 3);
  assert.equal(store.summary().duplicates, 3);
  assert.equal(store.summary().reliability, 100);
});

test("in-memory stores expose the same durable-state contract", () => {
  const store = new EventStore();
  store.setCursor("cursor-42");
  assert.equal(store.getCursor(), "cursor-42");
  assert.equal(store.summary().persistence, "memory");
});

test("RPC failures schedule exponential retry backoff", async () => {
  const store = new EventStore();
  const indexer = new SorobanEventIndexer({ snapshot: async () => ({ contractId: "CDEMO" }) }, store, {
    rpc: { getLatestLedger: async () => { throw new Error("timeout"); } },
  });
  indexer.running = true;
  await indexer.tick();
  assert.equal(store.summary().failures, 1);
  assert.equal(store.summary().retries, 1);
  assert.ok(indexer.nextAttemptAt > Date.now());
});
