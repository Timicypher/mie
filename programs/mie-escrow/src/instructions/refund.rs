//! refund — after expiry, the buyer gets the locked USDC back.
use anchor_lang::prelude::*;
use anchor_spl::token::{transfer, Mint, Token, TokenAccount, Transfer};

use crate::{errors::MieError, state::Escrow, state::EscrowStatus};

#[derive(Accounts)]
pub struct Refund<'info> {
    #[account(
        mut,
        has_one = buyer @ MieError::Unauthorized,
        constraint = escrow.status == EscrowStatus::Funded @ MieError::EscrowAlreadySettled,
    )]
    pub escrow: Account<'info, Escrow>,

    pub buyer: Signer<'info>,

    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = buyer,
    )]
    pub buyer_usdc: Account<'info, TokenAccount>,

    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = escrow,
    )]
    pub escrow_usdc: Account<'info, TokenAccount>,

    pub usdc_mint: Account<'info, Mint>,

    pub token_program: Program<'info, Token>,
}

pub fn handler(ctx: Context<Refund>) -> Result<()> {
    let clock = Clock::get()?;
    require!(
        clock.unix_timestamp >= ctx.accounts.escrow.expiry,
        MieError::EscrowNotExpired
    );

    let amount = ctx.accounts.escrow.amount;
    let bump = ctx.accounts.escrow.bump;
    let buyer_key = ctx.accounts.buyer.key();
    let order_id = ctx.accounts.escrow.order_id.clone();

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
                to: ctx.accounts.buyer_usdc.to_account_info(),
                authority: ctx.accounts.escrow.to_account_info(),
            },
            signer_seeds,
        ),
        amount,
    )?;

    ctx.accounts.escrow.status = EscrowStatus::Refunded;
    msg!("Refunded: {} USDC base units returned to buyer", amount);
    Ok(())
}
