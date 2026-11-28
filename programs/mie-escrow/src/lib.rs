//! Mie escrow program — thin entrypoint only.
//!
//! A buyer locks USDC in an escrow PDA. The seller is paid only when the
//! buyer confirms delivery; otherwise the buyer is refunded after expiry.
//! This is what makes top-up purchases scam-proof: the seller cannot run
//! away with the money, and the buyer cannot keep both the item and the cash.
//!
//! Instructions live in `instructions/` — one file per instruction.
//! State lives in `state.rs`, errors in `errors.rs`.

use anchor_lang::prelude::*;

pub mod errors;
pub mod instructions;
pub mod state;

use instructions::*;

/// PLACEHOLDER program ID — derived from sha256("mie-escrow").
/// Replace with the real address after `anchor deploy` and update
/// `ESCROW_PROGRAM_ID` in the web app + Anchor.toml.
declare_id!("9yzUpxqWDZp8QjcHQukfuaqpgAcLyXdf2eqaAkKq5f1s");

#[program]
pub mod mie_escrow {
    use super::*;

    /// Buyer locks `amount` USDC for `order_id`, payable to `seller`.
    /// `expiry` is a unix timestamp (seconds) after which a refund is allowed.
    pub fn initialize_escrow(
        ctx: Context<InitializeEscrow>,
        amount: u64,
        expiry: i64,
        order_id: String,
    ) -> Result<()> {
        instructions::initialize_escrow::handler(ctx, amount, expiry, order_id)
    }

    /// Buyer confirms the item arrived — USDC moves to the seller.
    pub fn confirm_delivery(ctx: Context<ConfirmDelivery>) -> Result<()> {
        instructions::confirm_delivery::handler(ctx)
    }

    /// After expiry, the buyer gets the locked USDC back.
    pub fn refund(ctx: Context<Refund>) -> Result<()> {
        instructions::refund::handler(ctx)
    }
}
