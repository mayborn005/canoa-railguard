import { resolver, server } from "./server.js";
import { store } from "./server.js";
import { SorobanEventIndexer } from "./indexer.js";

const port = Number(process.env.PORT ?? "8787");
const indexer = new SorobanEventIndexer(resolver, store);
server.listen(port, async () => {
  await store.ready;
  console.log(`Caatinga Sentinel listening on http://localhost:${port}`);
  resolver.watchChanges((deployment) => {
    console.log(`Active canoaSettlement deployment: ${deployment.contractId} (${deployment.wasmHash ?? "unknown wasm"})`);
  });
  indexer.start();
});

process.on("SIGINT", () => {
  indexer.stop();
  server.close(() => process.exit(0));
});
