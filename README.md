# Mie — Ask Mie. Mie buys it for you.

> **One sentence:** Mie is an AI agent wallet on Solana that buys game top-ups and gift cards for you in plain chat — and locks every payment in escrow so the seller can't scam you.

Built for the **Dev3pack Global Hackathon** (27–29 Nov 2026, Solana track). Devnet demo, not real money.

## The problem

Nigerian gamers buy COD Mobile CP, Free Fire diamonds and gift cards through WhatsApp and Instagram sellers — and get scammed. Players lose ₦30,000–₦50,000 to sellers who take the Naira and never deliver. The existing stores (NaijaCP, KolaGold, Codashop) work, but they are centralised shops: you trust the shop. Mie removes the trust: the buyer pays USDC into a Solana escrow, the seller delivers, the buyer confirms, and only then is the seller paid. No delivery, no payment — enforced by code, not by customer support.

## Why Solana

A $0.50 CP top-up only makes sense where the payment plus escrow costs fractions of a cent. Solana does ~400ms blocks with ~$0.00025 fees — on other chains the gas alone would cost more than the item. That's the whole pitch: micropayments + escrow for tiny digital goods only work where fees are negligible.

## How it works

1. **Connect** a Phantom wallet (devnet). Set a daily spending limit (default $20).
2. **Chat**: "Buy me 80 CP" → Mie finds the item, checks your limit, creates an order and an escrow, and tells you the escrow address.
3. **Escrow**: USDC locks in the on-chain escrow PDA. The seller delivers the code/CP.
4. **Confirm** delivery in chat → funds release to the seller. No delivery in 30 minutes → automatic refund.
5. Also: "Convert 0.5 SOL to USDC" (live Jupiter quote), "What's my balance?", "Mint this NFT at 6pm" (scheduled job, run by a keeper).
6. **Voice**: every agent reply can be spoken aloud (ElevenLabs).

## Tech stack

| Layer | Tech |
| --- | --- |
| Frontend | Next.js 16 (App Router) + TypeScript + Tailwind, mobile-first, Vercel |
| Wallet | @solana/wallet-adapter (Phantom), devnet |
| On-chain | Anchor escrow program (Rust) — `programs/mie-escrow` |
| Swaps | Jupiter Aggregator API (quotes) |
| Agent | Intent router + tool calls; optional OpenAI polish; guardrails enforce spending limits |
| Backend / DB | Supabase (auth + Postgres + Realtime) — falls back to in-memory when unconfigured |
| Voice | ElevenLabs TTS/STT |
| Live prices | Firecrawl (scrapes real store pages) |
| Micropayments | x402 v2 on Solana (USDC) for the agent's paid data calls |

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in what you have; all keys optional for the demo
npm run dev                  # http://localhost:3000
```

Get free devnet SOL: https://faucet.solana.com — use a **separate dev wallet**, never one holding real funds.

## Architecture

```
                ┌─────────────────────────────┐
                │  Next.js app (Vercel)       │
                │  app/ routes (thin)         │
                │  components/ (one per UI)   │
                │  lib/agent/ (intents, tools,│
                │   guardrails, prompts)      │
                └──────┬──────────┬───────────┘
                       │          │
        ┌──────────────┘          └──────────────┐
        ▼                                        ▼
┌──────────────────┐                   ┌──────────────────┐
│ Off-chain        │                   │ On-chain (devnet)│
│ Supabase: users, │                   │ mie-escrow:      │
│ orders, escrows, │                   │ initialize /     │
│ jobs, limits     │                   │ confirm / refund │
│ Jupiter quotes   │                   │ Jupiter (quotes) │
│ ElevenLabs voice │                   │ x402 USDC pays   │
│ Firecrawl prices │                   └──────────────────┘
└──────────────────┘
```

Code map: `app/` routes only call into `lib/`; `lib/solana.ts` is the connection, `lib/jupiter.ts` swaps, `lib/escrow.ts` the Anchor client, `lib/agent/` the brain (split by concern), `lib/elevenlabs.ts` / `lib/firecrawl.ts` / `lib/x402.ts` one integration each. The Anchor program splits instructions into `programs/mie-escrow/src/instructions/`.

## Deployed URL & program address

- **App:** _TBD — deploy to Vercel_ (not deployed yet)
- **Escrow program (devnet):** _NOT DEPLOYED YET_ — placeholder ID `9yzUpxqWDZp8QjcHQukfuaqpgAcLyXdf2eqaAkKq5f1s` (sha256("mie-escrow"), not a real program). See `programs/mie-escrow/README.md` for deploy steps. The app refuses to build escrow transactions until the real address is set.

## What is real vs stubbed (honest status)

- ✅ Real: wallet connect + devnet balances, intent router, spending-limit guardrails, order/job persistence (Supabase or in-memory), Jupiter price quotes, catalog with real seed prices, escrow program source.
- 🟡 Partial: Jupiter swap _transactions_ can't execute on devnet (Jupiter's swap endpoint targets mainnet) — quotes are real, execution is a post-hackathon step. Game-code delivery is a mock supplier in the demo (real prices via Firecrawl); a real supplier API (e.g. Reloadly) is the next step.
- ❌ Not yet: escrow program deployment (needs Anchor CLI), scheduled-job keeper execution, NoahAI endpoint wiring, mainnet anything (intentionally — devnet only).

## Team

- **Timi Cypher** (solo) — @timi_cypher, timi01cypher@gmail.com

## License

MIT — see [LICENSE](LICENSE).
