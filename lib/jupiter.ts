/**
 * Jupiter Aggregator API — swap quotes + swap-transaction building only.
 * No escrow logic, no agent logic, no UI.
 *
 * Docs: https://dev.jup.ag/docs/api
 *
 * Honest devnet note: Jupiter's public quote API returns real price quotes
 * (it quotes against mainnet mints), which is what the demo uses for price
 * discovery. The swap-transaction endpoint builds transactions for mainnet
 * programs, so on devnet `buildSwapTransaction` refuses and explains why
 * instead of returning a transaction that could never land. Real on-chain
 * swaps are a post-hackathon step (mainnet + a real supplier flow).
 *
 * 28 Nov 2026: Jupiter retired the v6 quote API (quote-api.jup.ag/v6
 * returns an empty reply, which surfaced in the app as "fetch failed").
 * Migrated to the v1 API at api.jup.ag/swap/v1 — verified live, same
 * response shape, no API key needed for quotes.
 */
import { PublicKey } from "@solana/web3.js";
import { USDC_MINT_MAINNET, SOL_MINT } from "./solana";

const JUPITER_QUOTE_API = "https://api.jup.ag/swap/v1/quote";
const JUPITER_SWAP_API = "https://api.jup.ag/swap/v1/swap";

export interface JupiterQuote {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  slippageBps: number;
  priceImpactPct: string;
  routePlan: unknown[];
}

export interface SwapBuildResult {
  supported: boolean;
  /** Base64 unsigned swap transaction — the user's wallet signs it. */
  swapTransaction?: string;
  reason?: string;
  quote?: JupiterQuote;
}

/**
 * Real Jupiter quote: how much USDC `amountSol` SOL buys right now.
 * `amountSol` is in SOL (converted to lamports here).
 */
export async function getJupiterQuote(
  amountSol: number,
  slippageBps = 50
): Promise<JupiterQuote> {
  const lamports = Math.floor(amountSol * 1_000_000_000);
  const url =
    `${JUPITER_QUOTE_API}?inputMint=${SOL_MINT.toBase58()}` +
    `&outputMint=${USDC_MINT_MAINNET.toBase58()}` +
    `&amount=${lamports}&slippageBps=${slippageBps}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Jupiter quote failed: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as JupiterQuote;
}

/** USDC (6 decimals) out for a quote, as a human number. */
export function quoteOutUsdc(quote: JupiterQuote): number {
  return Number(quote.outAmount) / 1_000_000;
}

/**
 * Build the unsigned swap transaction for `userPublicKey` from a quote.
 * Returns `supported: false` on devnet (see the note at the top of this file).
 */
export async function buildSwapTransaction(
  quote: JupiterQuote,
  userPublicKey: PublicKey
): Promise<SwapBuildResult> {
  const rpc = process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "";
  if (rpc.includes("devnet") || rpc === "") {
    return {
      supported: false,
      quote,
      reason:
        "Jupiter swap transactions target mainnet programs, so they cannot " +
        "execute on devnet. The quote above is real price discovery; " +
        "on-chain execution is a post-hackathon step.",
    };
  }
  const res = await fetch(JUPITER_SWAP_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      quoteResponse: quote,
      userPublicKey: userPublicKey.toBase58(),
      wrapAndUnwrapSol: true,
    }),
  });
  if (!res.ok) {
    throw new Error(`Jupiter swap build failed: ${res.status}`);
  }
  const data = (await res.json()) as { swapTransaction: string };
  return { supported: true, swapTransaction: data.swapTransaction, quote };
}
