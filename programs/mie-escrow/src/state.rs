//! On-chain escrow account state.
use anchor_lang::prelude::*;

#[derive(Debug, Clone, Copy, PartialEq, Eq, AnchorSerialize, AnchorDeserialize)]
pub enum EscrowStatus {
    /// Funded, waiting for delivery confirmation or expiry.
    Funded,
    /// Buyer confirmed — funds released to the seller.
    Released,
    /// Expired — funds returned to the buyer.
    Refunded,
}

/// PDA seeds: ["escrow", buyer, order_id]
#[account]
pub struct Escrow {
    pub buyer: Pubkey,
    pub seller: Pubkey,
    /// Amount locked, in USDC base units (6 decimals).
    pub amount: u64,
    /// Unix timestamp (seconds) after which a refund is allowed.
    pub expiry: i64,
    pub status: EscrowStatus,
    pub bump: u8,
    /// Stored so the program can re-derive the PDA seeds when signing.
    /// Max 32 chars (enforced at creation).
    pub order_id: String,
}

impl Escrow {
    /// 8 (discriminator) + 32 + 32 + 8 + 8 + 1 + 1 + (4 + 32) for order_id.
    pub const LEN: usize = 8 + 32 + 32 + 8 + 8 + 1 + 1 + 4 + 32;
}
