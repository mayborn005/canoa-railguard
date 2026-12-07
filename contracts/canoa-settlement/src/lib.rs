#![no_std]

use soroban_sdk::{contract, contractevent, contractimpl, contracttype, token, Address, Env, String};

const CONTRACT_VERSION: u32 = 1;
const MAX_FEE_BPS: u32 = 1_000;

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub enum InvoiceStatus {
    Open,
    Funded,
    Settled,
    Failed,
    Refunded,
}

#[derive(Clone)]
#[contracttype]
pub struct Invoice {
    pub payer: Address,
    pub payee: Address,
    pub fee_recipient: Address,
    pub token: Address,
    pub gross: i128,
    pub fee_bps: u32,
    pub status: InvoiceStatus,
    pub memo: String,
}

#[derive(Clone)]
#[contracttype]
enum DataKey {
    Admin,
    NextInvoice,
    Invoice(u64),
}

#[contractevent(topics = ["canoa_settlement"])]
pub struct InvoiceEvent {
    #[topic]
    pub action: String,
    #[topic]
    pub invoice_id: u64,
}

#[contract]
pub struct CanoaSettlement;

#[contractimpl]
impl CanoaSettlement {
    pub fn __constructor(env: Env, admin: Address) {
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::NextInvoice, &0u64);
    }

    pub fn version(_env: Env) -> u32 { CONTRACT_VERSION }

    pub fn create_invoice(
        env: Env,
        payer: Address,
        payee: Address,
        fee_recipient: Address,
        token: Address,
        gross: i128,
        fee_bps: u32,
        memo: String,
    ) -> u64 {
        payer.require_auth();
        assert!(gross > 0, "gross must be positive");
        assert!(fee_bps <= MAX_FEE_BPS, "fee exceeds policy maximum");
        let id = env.storage().instance().get(&DataKey::NextInvoice).unwrap_or(0u64);
        let invoice = Invoice { payer, payee, fee_recipient, token, gross, fee_bps, status: InvoiceStatus::Open, memo };
        env.storage().persistent().set(&DataKey::Invoice(id), &invoice);
        env.storage().instance().set(&DataKey::NextInvoice, &(id + 1));
        Self::emit(&env, "invoice_created", id);
        id
    }

    pub fn fund(env: Env, invoice_id: u64) {
        let mut invoice = Self::load(&env, invoice_id);
        invoice.payer.require_auth();
        assert!(invoice.status == InvoiceStatus::Open, "invoice is not open");
        token::Client::new(&env, &invoice.token).transfer(&invoice.payer, &env.current_contract_address(), &invoice.gross);
        invoice.status = InvoiceStatus::Funded;
        Self::save(&env, invoice_id, &invoice);
        Self::emit(&env, "funded", invoice_id);
    }

    pub fn settle(env: Env, invoice_id: u64) {
        let mut invoice = Self::load(&env, invoice_id);
        invoice.payer.require_auth();
        assert!(invoice.status == InvoiceStatus::Funded, "invoice is not funded");
        let fee = invoice.gross * (invoice.fee_bps as i128) / 10_000;
        let net = invoice.gross - fee;
        let client = token::Client::new(&env, &invoice.token);
        if net > 0 { client.transfer(&env.current_contract_address(), &invoice.payee, &net); }
        if fee > 0 { client.transfer(&env.current_contract_address(), &invoice.fee_recipient, &fee); }
        invoice.status = InvoiceStatus::Settled;
        Self::save(&env, invoice_id, &invoice);
        Self::emit(&env, "settled", invoice_id);
    }

    pub fn refund(env: Env, invoice_id: u64) {
        let mut invoice = Self::load(&env, invoice_id);
        invoice.payer.require_auth();
        assert!(invoice.status == InvoiceStatus::Funded, "invoice is not refundable");
        token::Client::new(&env, &invoice.token).transfer(&env.current_contract_address(), &invoice.payer, &invoice.gross);
        invoice.status = InvoiceStatus::Refunded;
        Self::save(&env, invoice_id, &invoice);
        Self::emit(&env, "refunded", invoice_id);
    }

    pub fn get_invoice(env: Env, invoice_id: u64) -> Invoice { Self::load(&env, invoice_id) }

    fn load(env: &Env, invoice_id: u64) -> Invoice {
        env.storage().persistent().get(&DataKey::Invoice(invoice_id)).expect("invoice not found")
    }

    fn save(env: &Env, invoice_id: u64, invoice: &Invoice) {
        env.storage().persistent().set(&DataKey::Invoice(invoice_id), invoice);
    }

    fn emit(env: &Env, action: &str, invoice_id: u64) {
        InvoiceEvent { action: String::from_str(env, action), invoice_id }.publish(env);
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{testutils::Address as _, token::StellarAssetClient};

    #[test]
    fn funds_and_settles_a_stellar_asset_invoice() {
        let env = Env::default();
        let admin = Address::generate(&env);
        let payer = Address::generate(&env);
        let payee = Address::generate(&env);
        let fee_recipient = Address::generate(&env);
        let issuer = Address::generate(&env);
        let token_id = env.register_stellar_asset_contract(issuer.clone());
        let asset = StellarAssetClient::new(&env, &token_id);
        env.mock_all_auths();
        asset.mint(&payer, &100_000);
        let contract_id = env.register(CanoaSettlement, (admin,));
        let client = CanoaSettlementClient::new(&env, &contract_id);
        let invoice_id = client.create_invoice(&payer, &payee, &fee_recipient, &token_id, &100_000, &100, &String::from_str(&env, "LATAM-FREELANCE-001"));
        client.fund(&invoice_id);
        client.settle(&invoice_id);
        assert_eq!(asset.balance(&payer), 0);
        assert_eq!(asset.balance(&payee), 99_000);
        assert_eq!(asset.balance(&fee_recipient), 1_000);
        assert_eq!(client.get_invoice(&invoice_id).status, InvoiceStatus::Settled);
    }

    #[test]
    #[should_panic(expected = "fee exceeds policy maximum")]
    fn rejects_excessive_fee() {
        let env = Env::default();
        let admin = Address::generate(&env);
        let payer = Address::generate(&env);
        let token = Address::generate(&env);
        let client = CanoaSettlementClient::new(&env, &env.register(CanoaSettlement, (admin,)));
        env.mock_all_auths();
        client.create_invoice(&payer, &Address::generate(&env), &Address::generate(&env), &token, &1, &1_001, &String::from_str(&env, "invalid"));
    }
}
