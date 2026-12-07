# Canoa Testnet Evidence

This is a real testnet transaction sequence, not a mocked dashboard result. It uses the Canoa contract resolved by Caatinga artifacts and the native Stellar Asset Contract (XLM SAC).

## Deployed contracts

- Canoa Settlement: [`CCMLTV45GOIXUNNY4R33NQYPJTMNCTUWPEADIW4O6MXPAGCABQ3NTSWV`](https://stellar.expert/explorer/testnet/contract/CCMLTV45GOIXUNNY4R33NQYPJTMNCTUWPEADIW4O6MXPAGCABQ3NTSWV)
- Native XLM SAC: `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`

## Invoice 0

The payer funded a 1 XLM invoice. Canoa held the amount in escrow, then settled 0.99 XLM to the payee and 0.01 XLM to the fee recipient.

- Create invoice: returned invoice ID `0`
- Fund transaction: [`31ca65b929c5218b6ee6c5e34340e38a9b84ad5e85f58304f73f28f76a75bb54`](https://stellar.expert/explorer/testnet/tx/31ca65b929c5218b6ee6c5e34340e38a9b84ad5e85f58304f73f28f76a75bb54)
- Settlement transaction: [`24d303fc0b5385f314fe8f45c885d18254df77aae34ea4489fc559cf97a2e69d`](https://stellar.expert/explorer/testnet/tx/24d303fc0b5385f314fe8f45c885d18254df77aae34ea4489fc559cf97a2e69d)
- Final on-chain status: `Settled`

The settlement event contains two SAC transfers: `9,900,000` stroops to the payee and `100,000` stroops to the operator. The final state was independently read with `ctg read canoaSettlement.get_invoice`.

## Reproduce

```bash
PAYEE_ADDRESS=G... INVOICE_ID=0 npm run demo:testnet
```

The script uses the Stellar CLI keystore, never takes a secret key as an argument, and resolves the Canoa contract through the Caatinga target name rather than hardcoding a contract ID.
