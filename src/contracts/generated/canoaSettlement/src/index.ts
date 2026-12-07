import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CCMLTV45GOIXUNNY4R33NQYPJTMNCTUWPEADIW4O6MXPAGCABQ3NTSWV",
  },
} as const;