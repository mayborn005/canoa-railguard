#!/usr/bin/env bash
set -euo pipefail

# Reproducible Canoa testnet flow. No secret keys are read by this script;
# signing is delegated to the Stellar CLI identity keystore.
SOURCE_IDENTITY="${SOURCE_IDENTITY:-sentinel}"
PAYEE_ADDRESS="${PAYEE_ADDRESS:?Set PAYEE_ADDRESS to a funded testnet G... address}"
FEE_RECIPIENT_ADDRESS="${FEE_RECIPIENT_ADDRESS:-$(stellar keys address "$SOURCE_IDENTITY")}"
GROSS_STROOPS="${GROSS_STROOPS:-10000000}"
MEMO="${MEMO:-LATAM-TEST-REPLAY}"
TOKEN_ADDRESS="$(stellar contract id asset --asset native --network testnet)"

echo "Using Canoa contract resolved from caatinga.artifacts.json"
echo "Asset SAC: $TOKEN_ADDRESS"
echo "Source: $SOURCE_IDENTITY"
echo "Payee: $PAYEE_ADDRESS"

CREATE_OUTPUT="$(npx ctg invoke canoaSettlement.create_invoice --network testnet --source "$SOURCE_IDENTITY" -- \
  --payer "$(stellar keys address "$SOURCE_IDENTITY")" \
  --payee "$PAYEE_ADDRESS" \
  --fee_recipient "$FEE_RECIPIENT_ADDRESS" \
  --token "\\$TOKEN_ADDRESS" \
  --gross "\\$GROSS_STROOPS" \
  --fee_bps "\\100" \
  --memo "\\$MEMO" 2>&1)"
printf '%s\n' "$CREATE_OUTPUT"

INVOICE_ID="${INVOICE_ID:-$(printf '%s\n' "$CREATE_OUTPUT" | awk '/^ℹ [0-9]+$/{value=$2} END{print value}')}"
: "${INVOICE_ID:?Could not parse invoice ID; set INVOICE_ID explicitly}"
echo "Funding invoice $INVOICE_ID"
npx ctg invoke canoaSettlement.fund --network testnet --source "$SOURCE_IDENTITY" -- --invoice_id "\\$INVOICE_ID"
npx ctg invoke canoaSettlement.settle --network testnet --source "$SOURCE_IDENTITY" -- --invoice_id "\\$INVOICE_ID"
npx ctg read canoaSettlement.get_invoice --network testnet -- --invoice_id "\\$INVOICE_ID"
