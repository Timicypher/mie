/**
 * Solana connection + devnet config.
 * Nothing else lives here — no swaps, no escrow, no agent logic.
 *
 * Gumi is a DEVNET-ONLY demo for the Dev3pack hackathon. Never point this at
 * mainnet and never use a wallet that holds real funds.
 */
import { Connection, PublicKey, clusterApiUrl } from "@solana/web3.js";

/** Devnet RPC. Override with NEXT_PUBLIC_SOLANA_RPC_URL if needed. */
export const DEVNET_RPC_URL: string =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? clusterApiUrl("devnet");

/** Wrapped SOL mint (same address on devnet and mainnet). */
export const SOL_MINT = new PublicKey(
  "So11111111111111111111111111111111111111112"
);

/** Circle USDC on devnet (faucet: https://faucet.circle.com). */
export const USDC_MINT_DEVNET = new PublicKey(
  "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"
);

/** Circle USDC on mainnet — used only for Jupiter price quotes. */
export const USDC_MINT_MAINNET = new PublicKey(
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
);

/** Lamports per SOL. */
export const LAMPORTS_PER_SOL = 1_000_000_000;

export function getConnection(): Connection {
  return new Connection(DEVNET_RPC_URL, "confirmed");
}

/** "7xKX...9f2a" style shortening for display. */
export function shortenAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

/** SOL balance of a wallet on devnet. */
export async function getSolBalance(
  connection: Connection,
  owner: PublicKey
): Promise<number> {
  const lamports = await connection.getBalance(owner);
  return lamports / LAMPORTS_PER_SOL;
}

/** USDC balance of a wallet on devnet (sums all USDC token accounts). */
export async function getUsdcBalance(
  connection: Connection,
  owner: PublicKey
): Promise<number> {
  const accounts = await connection.getParsedTokenAccountsByOwner(owner, {
    mint: USDC_MINT_DEVNET,
  });
  let total = 0;
  for (const { account } of accounts.value) {
    const info = account.data.parsed.info as {
      tokenAmount?: { uiAmount?: number | null };
    };
    total += info.tokenAmount?.uiAmount ?? 0;
  }
  return total;
}
