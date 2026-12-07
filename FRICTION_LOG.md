# Caatinga Friction Log

This log records the real friction encountered while deploying Canoa RailGuard.

## 1. Release safety checks

`ctg build` rejected the first release build because integer overflow checks were not enabled. The workspace now sets `overflow-checks = true` in the release profile.

## 2. Workspace WASM location

Cargo emitted the optimized WASM under `target/wasm32v1-none/release/`, so `caatinga.config.ts` points to the workspace output rather than a contract-local target directory.

## 3. Constructor resolution

Deployment required an explicit `admin: "${source.address}"` constructor argument. This keeps the deploy command readable while allowing Caatinga to resolve the signer address safely.

## 4. Address and numeric CLI arguments

Caatinga treats values that resemble identity aliases as addresses. SAC contract IDs and Soroban numeric arguments must be escaped with a leading backslash when passed through `ctg invoke`; otherwise the CLI attempts alias resolution.

## 5. Generated bindings

Bindings are generated only after deployment with `ctg generate canoaSettlement`. The generated client is committed as evidence and is never hand-edited.

## 6. Estimate scope

The installed Caatinga CLI exposes deployment estimates through `ctg estimate deploy`. Invocation fees are dynamic and should be captured from submitted transaction metadata; the documented deployment estimate for Canoa was 63,928 stroops.

## Current warnings

The installed Stellar CLI and SDK are newer than Caatinga's last-tested compatibility versions. Build, deploy, binding generation, contract reads, and the live testnet payment still completed successfully.
