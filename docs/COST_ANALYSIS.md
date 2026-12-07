# Transaction Cost Analysis

The deployment is measured with Caatinga rather than relying on a guessed fee:

```bash
ctg estimate deploy canoaSettlement --network testnet --source sentinel
```

The verified estimate for the deployed WASM was **63,928 stroops**: 100 stroops inclusion fee plus 63,828 stroops resource fee. This is an advisory deployment estimate; actual fees can change with congestion. The current Caatinga CLI exposes deploy estimates, while invocation fees should be captured from the submitted transaction's fee field. The settlement transaction performs two SAC transfers (payee net amount and operator fee), so it should be compared with two separate classic payments plus any anchor or FX charge.

For the demo, amounts are denominated in testnet asset base units and have no real-world value. This document deliberately separates network execution cost from the operator fee encoded in the invoice.
