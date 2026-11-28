//! Program errors.
use anchor_lang::prelude::*;

#[error_code]
pub enum MieError {
    #[msg("Escrow already settled")]
    EscrowAlreadySettled,
    #[msg("Escrow has not expired yet")]
    EscrowNotExpired,
    #[msg("Unauthorized")]
    Unauthorized,
    #[msg("Amount must be greater than zero")]
    InvalidAmount,
    #[msg("Order ID is too long (max 32 chars)")]
    OrderIdTooLong,
}
