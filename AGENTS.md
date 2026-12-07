# Repository Guidelines

## Project Structure & Module Organization

The payment backend lives in `src/`; the dashboard is `src/public/index.html`. The Soroban payment contract is `contracts/canoa-settlement/`. Caatinga deployment state belongs in `caatinga.artifacts.json`; generated bindings live in `src/contracts/generated/canoaSettlement/`. Submission evidence and risk documentation live in `docs/`, with copy-ready materials in `SUBMISSION.md` and `DEMO_SCRIPT.md`.

## Build, Test, and Development Commands

Use `npm install`, `npm test`, `npm run build`, `npm run dev`, and `cargo test --workspace --offline`. Build or deploy the contract with `ctg build canoaSettlement`, `ctg deploy canoaSettlement --network testnet --source sentinel`, and `ctg generate canoaSettlement --network testnet`. Use `npm run demo:testnet` only with funded testnet identities.

## Coding Style & Naming Conventions

Use two-space JavaScript indentation and `camelCase` names. Use `rustfmt`, `snake_case` Rust functions, and descriptive Soroban events. Keep payment orchestration, HTTP handling, artifact resolution, storage, and indexing separate. Never hardcode a contract ID in application logic or hand-edit generated bindings.

## Testing Guidelines

Node tests use `node:test` and live in `tests/*.test.js`. Rust behavior belongs beside the contract implementation. Cover quote validation, duplicate and out-of-order webhooks, failed states, idempotent retries, refunds, artifact resolution, persistence, and restart/replay behavior. Live testnet flows must be explicitly labeled integration evidence.

## Commit & Pull Request Guidelines

Use concise imperative subjects such as `Add webhook reconciliation`. Pull requests should explain the payment or reliability behavior, list test results, identify artifact/deployment changes, and link explorer evidence or screenshots for user-facing changes.

## Security & Configuration Tips

Never commit credentials, tokens, private keys, or production payment data. Use the Stellar CLI keystore for signing, keep secrets in ignored `.env` files, and use testnet-only assets for demos.
