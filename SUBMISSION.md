# Caatinga Bounty Submission

## Project

**Canoa RailGuard — the settlement control plane for Stellar payments**

## Submission summary

Canoa RailGuard solves a practical failure in Latin American cross-border payments: the blockchain transfer can succeed while an anchor callback, local payout rail, or webhook is delayed, duplicated, or delivered out of order. A backend that treats “submitted” as “paid” can double-pay, lose reconciliation context, or strand funds.

RailGuard combines a Caatinga-deployed Soroban escrow with a reliable payment operations layer. It accepts a Stellar Asset Contract asset, holds the gross invoice amount, settles a transparent payee/operator split, and exposes every intermediate state. Its webhook inbox quarantines stale events, blocks duplicates with idempotency keys, retries safely after an anchor timeout, and creates a deterministic reconciliation receipt.

The demo uses a real Stellar testnet transaction: a 1 XLM invoice was funded into escrow and settled as 0.99 XLM to the payee plus 0.01 XLM to the operator. It also demonstrates the harder case: an out-of-order event, duplicate callback, failed settlement, retry, and final settlement without double-paying.

## Required links

- Repository: https://github.com/mayborn005/canoa-railguard
- Video demo: **upload `canoa-railguard-demo-submission.mp4` and paste the public YouTube/Loom URL here**

## Testnet proof

- Canoa contract: [CCMLTV45GOIXUNNY4R33NQYPJTMNCTUWPEADIW4O6MXPAGCABQ3NTSWV](https://stellar.expert/explorer/testnet/contract/CCMLTV45GOIXUNNY4R33NQYPJTMNCTUWPEADIW4O6MXPAGCABQ3NTSWV)
- Funding transaction: [31ca65b929c5218b6ee6c5e34340e38a9b84ad5e85f58304f73f28f76a75bb54](https://stellar.expert/explorer/testnet/tx/31ca65b929c5218b6ee6c5e34340e38a9b84ad5e85f58304f73f28f76a75bb54)
- Settlement transaction: [24d303fc0b5385f314fe8f45c885d18254df77aae34ea4489fc559cf97a2e69d](https://stellar.expert/explorer/testnet/tx/24d303fc0b5385f314fe8f45c885d18254df77aae34ea4489fc559cf97a2e69d)
- Advisory Caatinga deployment estimate: 63,928 stroops

## How it meets the bounty

| Requirement | Evidence |
| --- | --- |
| Stellar asset + Soroban contract | `CanoaSettlement` calls the native XLM SAC; the contract also accepts any configured SAC address. |
| End-to-end testnet transaction | [`docs/TESTNET_EVIDENCE.md`](./docs/TESTNET_EVIDENCE.md) and explorer links above. |
| Failed and partial states | `src/payments.js` models `settlement_pending`, `failed`, `retrying`, and `refunded`. |
| Caatinga deployment | `caatinga.config.ts`, `caatinga.artifacts.json`, generated bindings, and `ctg` commands in the README. |
| Cost analysis | [`docs/COST_ANALYSIS.md`](./docs/COST_ANALYSIS.md). |
| Compliance assumptions | [`docs/COMPLIANCE.md`](./docs/COMPLIANCE.md). |
| Friction log | [`FRICTION_LOG.md`](./FRICTION_LOG.md). |

## Reproduce locally

```bash
npm install
npm test
cargo test --workspace --offline
npm run dev
```

Open `http://localhost:8787` and click **Run payment journey**. For a real testnet run, use `PAYEE_ADDRESS=G... npm run demo:testnet` with a funded testnet identity.
