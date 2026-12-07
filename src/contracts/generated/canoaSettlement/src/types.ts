

    /**
 * Struct: Invoice
 */
export interface Invoice {
  fee_bps: number;
  fee_recipient: string;
  gross: bigint;
  memo: string;
  payee: string;
  payer: string;
  status: InvoiceStatus;
  token: string;
}

/**
 * Event: InvoiceEvent
 */
export interface InvoiceEventEvent {
  name: "InvoiceEvent";
  data: {
    action: string;
    invoice_id: bigint;
  };
}

/**
 * Union: InvoiceStatus
 */
 export type InvoiceStatus =
  { tag: "Open"; values: void } |
  { tag: "Funded"; values: void } |
  { tag: "Settled"; values: void } |
  { tag: "Failed"; values: void } |
  { tag: "Refunded"; values: void };
    export type ContractEvent = InvoiceEventEvent;
    