import {Invoice, ContractEvent} from './types.js';
import {Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address, xdr} from '@stellar/stellar-sdk';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  fund(args: { invoice_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  refund(args: { invoice_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  settle(args: { invoice_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  get_invoice(args: { invoice_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Invoice>>;
  create_invoice(args: { payer: string | Address; payee: string | Address; fee_recipient: string | Address; token: string | Address; gross: bigint; fee_bps: number; memo: string }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAAAQAAAAAAAAAAAAAAB0ludm9pY2UAAAAACAAAAAAAAAAHZmVlX2JwcwAAAAAEAAAAAAAAAA1mZWVfcmVjaXBpZW50AAAAAAAAEwAAAAAAAAAFZ3Jvc3MAAAAAAAALAAAAAAAAAARtZW1vAAAAEAAAAAAAAAAFcGF5ZWUAAAAAAAATAAAAAAAAAAVwYXllcgAAAAAAABMAAAAAAAAABnN0YXR1cwAAAAAH0AAAAA1JbnZvaWNlU3RhdHVzAAAAAAAAAAAAAAV0b2tlbgAAAAAAABM=", "AAAABQAAAAAAAAAAAAAADEludm9pY2VFdmVudAAAAAEAAAAQY2Fub2Ffc2V0dGxlbWVudAAAAAIAAAAAAAAABmFjdGlvbgAAAAAAEAAAAAEAAAAAAAAACmludm9pY2VfaWQAAAAAAAYAAAABAAAAAg==", "AAAAAgAAAAAAAAAAAAAADUludm9pY2VTdGF0dXMAAAAAAAAFAAAAAAAAAAAAAAAET3BlbgAAAAAAAAAAAAAABkZ1bmRlZAAAAAAAAAAAAAAAAAAHU2V0dGxlZAAAAAAAAAAAAAAAAAZGYWlsZWQAAAAAAAAAAAAAAAAACFJlZnVuZGVk", "AAAAAAAAAAAAAAAEZnVuZAAAAAEAAAAAAAAACmludm9pY2VfaWQAAAAAAAYAAAAA", "AAAAAAAAAAAAAAAGcmVmdW5kAAAAAAABAAAAAAAAAAppbnZvaWNlX2lkAAAAAAAGAAAAAA==", "AAAAAAAAAAAAAAAGc2V0dGxlAAAAAAABAAAAAAAAAAppbnZvaWNlX2lkAAAAAAAGAAAAAA==", "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=", "AAAAAAAAAAAAAAALZ2V0X2ludm9pY2UAAAAAAQAAAAAAAAAKaW52b2ljZV9pZAAAAAAABgAAAAEAAAfQAAAAB0ludm9pY2UA", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAEAAAAAAAAABWFkbWluAAAAAAAAEwAAAAA=", "AAAAAAAAAAAAAAAOY3JlYXRlX2ludm9pY2UAAAAAAAcAAAAAAAAABXBheWVyAAAAAAAAEwAAAAAAAAAFcGF5ZWUAAAAAAAATAAAAAAAAAA1mZWVfcmVjaXBpZW50AAAAAAAAEwAAAAAAAAAFdG9rZW4AAAAAAAATAAAAAAAAAAVncm9zcwAAAAAAAAsAAAAAAAAAB2ZlZV9icHMAAAAABAAAAAAAAAAEbWVtbwAAABAAAAABAAAABg=="]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    fund : this.txFromJson<void>,  refund : this.txFromJson<void>,  settle : this.txFromJson<void>,  version : this.txFromJson<number>,  get_invoice : this.txFromJson<Invoice>,  create_invoice : this.txFromJson<bigint>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

  /**
   * Parse a raw contract event (topics + data) into a typed {@link ContractEvent}.
   */
  parseEvent(topics: xdr.ScVal[] | string[], data: xdr.ScVal | string): ContractEvent | undefined {
    return this.spec.parseEvent(topics, data) as ContractEvent | undefined;
  }
  /**
   * Build a topics filter row for the "InvoiceEvent" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  invoiceEventEventFilter(topicValues?: { action?: string; invoice_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("InvoiceEvent", topicValues);
  }
}