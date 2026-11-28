//! confirm_delivery — buyer confirms the item arrived; USDC goes to the seller.
use anchor_lang::prelude::*;
use anchor_spl::token::{transfer, Mint, Token, TokenAccount, Transfer};

use crate::{errors::MieError, state::Escrow, state::EscrowStatus};

#[derive(Accounts)]
pub struct ConfirmDelivery<'info> {
    #[account(
        mut,
        has_one = buyer @ MieError::Unauthorized,
        constraint = escrow.status == EscrowStatus::Funded @ MieError::EscrowAlreadySettled,
    )]
    pub escrow: Account<'info, Escrow>,

    pub buyer: Signer<'info>,

    /// CHECK: the seller only receives funds; no data is read from it.
    pub seller: AccountInfo<'info>,

    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = escrow,
    )]
    pub escrow_usdc: Account<'info, TokenAccount>,

    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = seller,
    )]
    pub seller_usdc: Account<'info, TokenAccount>,

    pub usdc_mint: Account<'info, Mint>,

    pub token_program: Program<'info, Token>,
}

pub fn handler(ctx: Context<ConfirmDelivery>) -> Result<()> {
    let amount = ctx.accounts.escrow.amount;
    let bump = ctx.accounts.escrow.bump;
    let buyer_key = ctx.accounts.buyer.key();
    let order_id = ctx.accounts.escrow.order_id.clone();

    // The escrow PDA signs the transfer out of its own token account.
    // Seeds must match creation exactly: ["escrow", buyer, order_id].
    let signer_seeds: &[&[&[u8]]] = &[&[
        b"escrow",
        buyer_key.as_ref(),
        order_id.as_bytes(),
        &[bump],
    ]];

    transfer(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.escrow_usdc.to_account_info(),
                to: ctx.accounts.seller_usdc.to_account_info(),
                authority: ctx.accounts.escrow.to_account_info(),
            },
            signer_seeds,
        ),
        amount,
    )?;

    ctx.accounts.escrow.status = EscrowStatus::Released;
    msg!("Delivery confirmed: {} USDC base units released to seller", amount);
    Ok(())
}
