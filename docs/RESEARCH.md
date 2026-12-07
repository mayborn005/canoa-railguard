# Canoa Settlement Rail: Problem Research

## The problem

Cross-border payments into Latin America remain expensive, slow, and difficult to reconcile. The World Bank's Q1 2025 Remittance Prices Worldwide report puts the regional digital fee at 3.72% plus a 1.27% foreign-exchange margin for a $200 transfer. The IMF describes the traditional payment chain as cumbersome, opaque, and capable of taking 3–5 days. These costs are especially painful for independent workers and small exporters receiving many low-value invoices.

Stablecoins do not solve the whole problem by themselves. The hard part is the boundary between a blockchain transfer and a local payment rail: a recipient may be missing a trustline, an anchor callback may time out, or a payout can be accepted by one system while still pending in another. A backend that only reports “transaction submitted” creates duplicate-payment and reconciliation risk.

## Product thesis

Canoa makes the settlement boundary explicit. A payer funds a Soroban escrow with a Stellar Asset Contract (SAC) asset; settlement is a programmable split between the payee and a disclosed operator fee. The backend records each state transition, uses idempotency keys for retries, and keeps funds in escrow when an external rail is ambiguous.

## Why this can stand out

- It addresses a documented regional pain point instead of presenting another generic wallet.
- It uses the asset inside a Soroban contract, not only in a front-end payment button.
- It demonstrates failure as a product feature: failed, retrying, settlement-pending, settled, and refunded are visible states.
- It preserves a realistic compliance boundary: testnet-only, non-custodial design, explicit fee policy, and no claim that on-chain settlement replaces KYC/AML obligations.

## The specific operational gap

Stellar's Anchor Platform already exposes a rich status model, including `pending_anchor`, `pending_receiver`, `pending_stellar`, `completed`, `refunded`, and `error`. Its event service also warns that events can arrive out of order and retries delivery only a limited number of times. That means an application needs a separate settlement control plane: it must retain the event inbox, compare status progression, quarantine stale callbacks, reconcile escrow balances, and make a safe operator decision when the local rail is ambiguous. RailGuard is designed around that gap rather than competing with anchors on liquidity or last-mile payout.

This also explains the product boundary: Canoa does not pretend to be a bank or anchor. A regulated partner owns KYC/AML and fiat payout; RailGuard owns the programmable escrow, event reliability, retry policy, and evidence trail around the settlement leg.

Sources: [World Bank Remittance Prices Worldwide](https://remittanceprices.worldbank.org/sites/default/files/rpw_main_report_and_annex_q125_1_0.pdf), [IMF Crypto Assets and CBDCs in Latin America and the Caribbean](https://www.elibrary.imf.org/view/journals/001/2023/037/article-A001-en.xml), [Stellar Anchor event delivery guarantees](https://developers.stellar.org/docs/platforms/anchor-platform/admin-guide/events/delivery), [Anchor transaction statuses](https://developers.stellar.org/docs/platforms/anchor-platform/api-reference/platform/rpc/methods/notify_customer_info_updated), and [Stellar SAC guidance](https://developers.stellar.org/docs/tokens/stellar-asset-contract).
