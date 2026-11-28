# mie-escrow — Anchor program

Escrow for Mie top-up purchases on Solana devnet. A buyer locks USDC in a
PDA; the seller is paid only when the buyer confirms delivery, otherwise the
buyer is refunded after expiry.

## Instructions

| Instruction | Who | What |
| --- | --- | --- |
| `initialize_escrow(amount, expiry, order_id)` | Buyer | Locks `amount` USDC (base units, 6 decimals) for an order |
| `confirm_delivery()` | Buyer | Releases the locked USDC to the seller |
| `refund()` | Buyer, after `expiry` | Returns the locked USDC to the buyer |

PDA seeds: `["escrow", buyer, order_id]`.

## Build & deploy (needs the Anchor CLI + Solana CLI)

```bash
# From the repo root
anchor build
anchor deploy --provider.cluster devnet
```

Then copy the deployed program address into:

1. `programs/mie-escrow/Anchor.toml` (`[programs.devnet]`)
2. `programs/mie-escrow/src/lib.rs` (`declare_id!(...)`)
3. `.env.local` in the web app: `ESCROW_PROGRAM_ID=<address>`

## Current status

**NOT DEPLOYED.** The program ID in `lib.rs` and `Anchor.toml`
(`9yzUpxqWDZp8QjcHQukfuaqpgAcLyXdf2eqaAkKq5f1s`) is a placeholder derived
from sha256("mie-escrow") — it is not a real program. The web app detects
this (`isEscrowProgramDeployed()` in `lib/escrow.ts`) and refuses to build
escrow transactions until the real address is set. No program address in
this repo is presented as deployed.

The Anchor CLI is not installed in this environment, so the program has
not been compiled here. Install Anchor (`avm`) and run `anchor build` to
verify it.
