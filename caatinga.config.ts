import { defineConfig } from "@caatinga/core";

export default defineConfig({
  project: "canoa-railguard",
  defaultNetwork: "testnet",
  contracts: {
    canoaSettlement: {
      path: "./contracts/canoa-settlement",
      wasm: "./target/wasm32v1-none/release/canoa_settlement.wasm",
      deployArgs: {
        admin: "${source.address}",
      },
    },
  },
  networks: {
    testnet: {
      rpcUrl: "https://soroban-testnet.stellar.org",
      networkPassphrase: "Test SDF Network ; September 2015",
    },
  },
  frontend: {
    bindingsOutput: "./src/contracts/generated",
  },
});
