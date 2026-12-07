# RailGuard Demo Script — 90 Seconds

Use the compressed file `canoa-railguard-demo-submission.mp4` for the submission. The video should be uploaded to YouTube or Loom as an unlisted public link before completing the form.

## Narration and screen plan

**0:00–0:12 — The problem**

“Cross-border payments do not fail only on-chain. Anchor callbacks can be delayed, duplicated, or arrive out of order. RailGuard is the reliability layer that keeps escrowed money safe while those systems disagree.”

Show the RailGuard dashboard headline and the `US → Brazil` payment card.

**0:12–0:28 — The quote and risk gate**

“We start with a transparent quote: 250 USDC gross, a 1% operator fee, and 247.50 for the recipient. Before funds move, RailGuard checks the asset, amount limit, destination, and compliance boundary.”

Show the quote cards and green risk checks.

**0:28–0:52 — Failure is a visible state**

“The payment is funded into a Soroban escrow. A settlement callback arrives too early, then the same callback arrives twice. RailGuard quarantines the stale event and ignores the duplicate. When the anchor times out, funds remain escrowed instead of being assumed paid.”

Show the status chips and activity log.

**0:52–1:10 — Safe recovery**

“A retry uses a fresh idempotency key. The payment resumes at settlement pending and finishes with a 99% payee split and 1% operator fee. The system has one settlement, not multiple guesses.”

Show `settled`, `duplicates blocked`, and the SHA-256 receipt.

**1:10–1:22 — Caatinga and on-chain proof**

“The contract identity is resolved from Caatinga artifacts, never hardcoded. This flow is live on Stellar testnet: invoice 0 was funded and settled through the native Stellar Asset Contract.”

Show the repository, contract link, and explorer transaction links if available in the recording.

**1:22–1:30 — Close**

“RailGuard does not replace regulated anchors. It makes the settlement leg observable, retry-safe, and auditable.”
