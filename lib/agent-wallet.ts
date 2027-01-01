/**
 * The agent wallet, mie's own wallet per user.
 *
 * Derived deterministically from SESSION_SECRET plus the user's wallet
 * address, so no key is stored anywhere and no new secret needs copying
 * to the server. Seed = SHA-256(SESSION_SECRET + ":agent-wallet:" + user).
 * The server signs with it; the user funds it once from their own wallet.
 *
 * Only small test amounts belong here. The server can spend whatever the
 * agent wallet holds, so it is funded like a prepaid balance, never like
 * a savings account. Rotate SESSION_SECRET and every agent wallet
 * address changes, so funds would need moving first.
 *
 * Server side only. The keypair never leaves the server.
 */
import { createHash } from "node:crypto";
import { Keypair, PublicKey } from "@solana/web3.js";

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not set on the server.");
  }
  return secret;
}

/** The agent wallet's keypair for a user. Server side only. */
export function getAgentKeypair(userWallet: string): Keypair {
  // Throws on an invalid address, so a bad wallet never gets further.
  new PublicKey(userWallet);
  const seed = createHash("sha256")
    .update(`${getSessionSecret()}:agent-wallet:${userWallet}`)
    .digest();
  return Keypair.fromSeed(new Uint8Array(seed));
}

/** The agent wallet's address, safe to show the user so they can fund it. */
export function getAgentWalletAddress(userWallet: string): string {
  return getAgentKeypair(userWallet).publicKey.toBase58();
}
