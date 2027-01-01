/**
 * The device wallet: a wallet mie creates for the user on this device,
 * used by the "Continue with Agentic wallet" path. Its secret key lives
 * in localStorage as base58, so it survives reloads on this device only.
 *
 * This is a devnet test wallet. The secret key is the recovery phrase:
 * anyone with it controls the wallet, so Settings shows it behind a
 * reveal button and tells the user to save it somewhere safe. It is
 * never sent to the server; the server only ever sees the public
 * address and a signature over the sign-in message.
 *
 * Signing uses @noble/curves (already installed through web3.js), not
 * a new dependency. web3.js 1.99 Keypair has no sign method, so the
 * 32-byte seed signs directly with Ed25519.
 */
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import { ed25519 } from "@noble/curves/ed25519.js";

/** localStorage key for the device wallet's base58 secret key. */
export const LOCAL_WALLET_KEY = "mie-local-wallet";

/** localStorage key for which wallet is in use. */
export const WALLET_MODE_KEY = "mie-wallet-mode";

/** Event fired whenever the wallet mode changes. */
export const WALLET_MODE_EVENT = "mie-wallet-mode-changed";

export type WalletMode = "connected" | "agentic";

/** The device wallet's keypair, or null when none was created yet. */
export function getLocalKeypair(): Keypair | null {
  try {
    const raw = localStorage.getItem(LOCAL_WALLET_KEY);
    if (!raw) return null;
    return Keypair.fromSecretKey(bs58.decode(raw));
  } catch {
    return null;
  }
}

/** The device wallet's address, or null when none was created yet. */
export function getLocalWalletAddress(): string | null {
  return getLocalKeypair()?.publicKey.toBase58() ?? null;
}

/**
 * Create the device wallet and store its secret key, or return the
 * existing one. Creating is free and local, nothing goes on-chain.
 */
export function getOrCreateLocalWallet(): Keypair {
  const existing = getLocalKeypair();
  if (existing) return existing;
  const fresh = Keypair.generate();
  try {
    localStorage.setItem(LOCAL_WALLET_KEY, bs58.encode(fresh.secretKey));
  } catch {
    // Storage unavailable, the wallet only lasts for this visit.
  }
  return fresh;
}

/** The base58 secret key, the recovery phrase. Never send it anywhere. */
export function getLocalWalletSecret(): string | null {
  try {
    return localStorage.getItem(LOCAL_WALLET_KEY);
  } catch {
    return null;
  }
}

/** Which wallet is in use, or null when none is picked yet. */
export function getWalletMode(): WalletMode | null {
  try {
    const raw = localStorage.getItem(WALLET_MODE_KEY);
    return raw === "agentic" || raw === "connected" ? raw : null;
  } catch {
    return null;
  }
}

export function setWalletMode(mode: WalletMode | null): void {
  try {
    if (mode) {
      localStorage.setItem(WALLET_MODE_KEY, mode);
    } else {
      localStorage.removeItem(WALLET_MODE_KEY);
    }
    window.dispatchEvent(new Event(WALLET_MODE_EVENT));
  } catch {
    // Storage unavailable, the mode only lasts for this visit.
  }
}

/** Sign a message with the device wallet, or null when there is none. */
export function signWithLocalWallet(message: Uint8Array): Uint8Array | null {
  const kp = getLocalKeypair();
  if (!kp) return null;
  return ed25519.sign(message, kp.secretKey.slice(0, 32));
}
