# Canoa RailGuard

**The settlement control plane for reliable Stellar payments.**

Canoa RailGuard is a Caatinga-deployed Soroban payment escrow and operations backend for Latin American cross-border settlement. It addresses the dangerous boundary where an on-chain transfer, an anchor callback, and a local payout rail can disagree. RailGuard keeps the payment observable and recoverable when callbacks are delayed, duplicated, out of order, or partially failed.

## Why this matters

Stablecoin settlement is only useful when operators can answer: did the recipient get paid, are funds still escrowed, can this callback be retried safely, and what evidence proves the final state? RailGuard makes those questions first-class instead of hiding them behind a generic `pending` status.

## Product flow

```text
invoice intent → risk gate → SAC escrow → anchor webhooks → reconciliation
       └────────────── failed / partial state → idempotent retry ──┘
```

- `CanoaSettlement` accepts a Stellar Asset Contract address, holds gross funds, settles a capped fee split, and refunds funded invoices.
- The RailGuard backend calculates quotes, runs risk checks, stores webhook events, quarantines stale callbacks, blocks duplicates, retries safely, and emits a deterministic SHA-256 receipt.
- The dashboard visualizes the quote, risk checks, state machine, duplicate protection, failure recovery, and settlement evidence.

## Quick start

```bash
npm install
npm test
npm run build
cargo test --workspace --offline
npm run dev
```

Open `http://localhost:8787`, then click **Run payment journey**. The local demo shows an out-of-order event, duplicate callback, anchor timeout, retry, and final settlement.

## API

```text
GET  /api/payments
POST /api/payments/intents
GET  /api/payments/:id
POST /api/payments/:id/events
GET  /api/payments/:id/receipt
POST /api/demo/payment
```

## Live testnet deployment

Canoa is deployed through Caatinga at [`CCMLTV45GOIXUNNY4R33NQYPJTMNCTUWPEADIW4O6MXPAGCABQ3NTSWV`](https://stellar.expert/explorer/testnet/contract/CCMLTV45GOIXUNNY4R33NQYPJTMNCTUWPEADIW4O6MXPAGCABQ3NTSWV). The native XLM SAC is `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`.

The real evidence sequence is documented in [`docs/TESTNET_EVIDENCE.md`](./docs/TESTNET_EVIDENCE.md): a 1 XLM invoice was funded into escrow, then settled as 0.99 XLM to the payee and 0.01 XLM to the operator.

```bash
ctg doctor --network testnet
ctg build canoaSettlement
ctg deploy canoaSettlement --network testnet --source sentinel
ctg generate canoaSettlement --network testnet
ctg estimate deploy canoaSettlement --network testnet --source sentinel
```

For a real testnet payment, use a funded testnet identity and a payee address:

```bash
PAYEE_ADDRESS=G... npm run demo:testnet
```

The script uses the Stellar CLI keystore and never accepts secret keys as command-line arguments.

## Submission materials

- [`SUBMISSION.md`](./SUBMISSION.md) — copy-ready GrantFox summary and rubric mapping.
- [`DEMO_SCRIPT.md`](./DEMO_SCRIPT.md) — 90-second demo narration and shot list.
- [`docs/RESEARCH.md`](./docs/RESEARCH.md) — problem research and product thesis.
- [`docs/COMPLIANCE.md`](./docs/COMPLIANCE.md) — production boundary and risk assumptions.
- [`docs/COST_ANALYSIS.md`](./docs/COST_ANALYSIS.md) — Caatinga fee estimate.
- [`FRICTION_LOG.md`](./FRICTION_LOG.md) — actual Caatinga build and deployment friction.

## Security boundary

This is a testnet-only prototype. It does not use real funds, custody production assets, perform KYC/AML decisions, or replace a licensed anchor. Never commit secrets, private keys, or machine-specific configuration. Keep local state in ignored `.data/` and use the Stellar CLI keystore for signing.
