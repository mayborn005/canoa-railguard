# Compliance and Risk Assumptions

Canoa is a testnet prototype, not a money transmitter, exchange, bank, custody provider, or legal/compliance product. It never uses real funds and does not claim to make a user compliant.

The intended production boundary is a licensed anchor or regulated payment partner responsible for customer identification, sanctions screening, source-of-funds checks, local payout, tax reporting, and consumer disclosures. Canoa would accept only a partner-issued settlement instruction after those checks; it would not collect identity documents or decide eligibility on-chain.

Risk controls demonstrated in the prototype:

- Only the invoice payer can fund, settle, or refund an invoice.
- Fee basis points are capped at 10% and shown before settlement.
- A failed external callback leaves funds escrowed instead of guessing that payment completed.
- Idempotency keys prevent duplicate retries and duplicate settlement actions.
- Testnet-only configuration and no committed private keys.

Production work would require jurisdiction-by-jurisdiction legal review, licensed anchor contracts, sanctions and fraud monitoring, key rotation and HSM custody, privacy minimization, dispute/refund policy, and an operational runbook for stuck states.
