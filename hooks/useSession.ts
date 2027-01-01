"use client";

import { useCallback, useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import {
  SESSION_EVENT,
  clearSession,
  getSession,
  saveSession,
} from "@/lib/client-auth";
import {
  WALLET_MODE_EVENT,
  getLocalWalletAddress,
  getOrCreateLocalWallet,
  getWalletMode,
  setWalletMode,
  signWithLocalWallet,
  type WalletMode,
} from "@/lib/local-wallet";

export interface ActiveWallet {
  address: string;
  mode: WalletMode;
}

/**
 * The wallet in use right now: the connected adapter wallet when one
 * is connected, or the device wallet when the user continued with the
 * Agentic wallet. Re-reads whenever the mode or the session changes.
 */
export function useActiveWallet(): ActiveWallet | null {
  const { publicKey } = useWallet();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(WALLET_MODE_EVENT, bump);
    window.addEventListener(SESSION_EVENT, bump);
    return () => {
      window.removeEventListener(WALLET_MODE_EVENT, bump);
      window.removeEventListener(SESSION_EVENT, bump);
    };
  }, []);
  void version;
  if (publicKey) return { address: publicKey.toBase58(), mode: "connected" };
  if (getWalletMode() === "agentic") {
    const address = getLocalWalletAddress();
    if (address) return { address, mode: "agentic" };
  }
  return null;
}

/**
 * The wallet with a valid session for the wallet in use, or null.
 * Works for both the connected wallet and the device wallet.
 */
export function useSessionWallet(): string | null {
  const active = useActiveWallet();
  const session = getSession();
  if (!session || !active) return null;
  return session.wallet === active.address ? session.wallet : null;
}

/** Sign in with the connected wallet or the device wallet, or sign out. */
export function useSignIn() {
  const { publicKey, signMessage } = useWallet();
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState("");

  /** Verify a signature with the server and save the session. */
  async function verifyAndSave(
    wallet: string,
    message: string,
    signature: Uint8Array
  ): Promise<void> {
    const base64 = btoa(String.fromCharCode(...signature));
    const verifyRes = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        walletAddress: wallet,
        message,
        signature: base64,
      }),
    });
    if (!verifyRes.ok) {
      const data = (await verifyRes.json()) as { error?: string };
      throw new Error(data.error ?? "Sign-in failed.");
    }
    const { token } = (await verifyRes.json()) as { token: string };
    saveSession(token, wallet);
  }

  const signIn = useCallback(async () => {
    if (!publicKey) {
      setError("Connect your wallet first.");
      return;
    }
    if (!signMessage) {
      setError("This wallet cannot sign messages.");
      return;
    }
    setSigning(true);
    setError("");
    try {
      const wallet = publicKey.toBase58();
      const nonceRes = await fetch(`/api/auth/nonce?wallet=${wallet}`);
      if (!nonceRes.ok) throw new Error("Could not get a sign-in message.");
      const { message } = (await nonceRes.json()) as { message: string };
      const signature = await signMessage(new TextEncoder().encode(message));
      await verifyAndSave(wallet, message, signature);
      setWalletMode("connected");
    } catch (err) {
      setError((err as Error).message || "Sign-in failed.");
    } finally {
      setSigning(false);
    }
  }, [publicKey, signMessage]);

  /**
   * Sign in with the device wallet, creating it first when needed.
   * The server verifies the signature the same way as any wallet's,
   * so no server change is needed. Returns true when the session
   * was saved.
   */
  const signInWithLocal = useCallback(async (): Promise<boolean> => {
    setSigning(true);
    setError("");
    try {
      const wallet = getOrCreateLocalWallet().publicKey.toBase58();
      const nonceRes = await fetch(`/api/auth/nonce?wallet=${wallet}`);
      if (!nonceRes.ok) throw new Error("Could not get a sign-in message.");
      const { message } = (await nonceRes.json()) as { message: string };
      const signature = signWithLocalWallet(new TextEncoder().encode(message));
      if (!signature) {
        throw new Error("Could not sign with the device wallet.");
      }
      await verifyAndSave(wallet, message, signature);
      setWalletMode("agentic");
      return true;
    } catch (err) {
      setError((err as Error).message || "Sign-in failed.");
      return false;
    } finally {
      setSigning(false);
    }
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    setError("");
  }, []);

  return { signIn, signInWithLocal, signOut, signing, error };
}
