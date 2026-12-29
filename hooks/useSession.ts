"use client";

import { useCallback, useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import {
  SESSION_EVENT,
  clearSession,
  getSession,
  saveSession,
} from "@/lib/client-auth";

/**
 * The wallet with a valid session for the currently connected wallet,
 * or null. Re-reads whenever the session changes or the wallet changes.
 */
export function useSessionWallet(): string | null {
  const { publicKey } = useWallet();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const onChange = () => setVersion((v) => v + 1);
    window.addEventListener(SESSION_EVENT, onChange);
    return () => window.removeEventListener(SESSION_EVENT, onChange);
  }, []);
  void version;
  const session = getSession();
  if (!session || !publicKey) return null;
  return session.wallet === publicKey.toBase58() ? session.wallet : null;
}

/** Sign in with the connected wallet, or sign out. */
export function useSignIn() {
  const { publicKey, signMessage } = useWallet();
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState("");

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
    } catch (err) {
      setError((err as Error).message || "Sign-in failed.");
    } finally {
      setSigning(false);
    }
  }, [publicKey, signMessage]);

  const signOut = useCallback(() => {
    clearSession();
    setError("");
  }, []);

  return { signIn, signOut, signing, error };
}
