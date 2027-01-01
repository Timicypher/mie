"use client";

import { useEffect, useState } from "react";
import { authHeaders } from "@/lib/client-auth";
import { useSessionWallet } from "@/hooks/useSession";

/**
 * Agent wallet setting. mie's own wallet per user, derived on the server,
 * so the agent can send and swap without asking for a signature each time.
 * Shows its address (so the user can fund it) and its balances.
 */
export default function AgentWalletSettings() {
  const sessionWallet = useSessionWallet();
  const [agentWallet, setAgentWallet] = useState("");
  const [sol, setSol] = useState<number | null>(null);
  const [usdc, setUsdc] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    if (!sessionWallet) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/agent-wallet?wallet=${sessionWallet}`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Could not load the agent wallet.");
      const data = (await res.json()) as {
        agentWallet?: string;
        sol?: number;
        usdc?: number;
      };
      setAgentWallet(data.agentWallet ?? "");
      setSol(typeof data.sol === "number" ? data.sol : null);
      setUsdc(typeof data.usdc === "number" ? data.usdc : null);
    } catch {
      setError("Could not load the agent wallet right now.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (sessionWallet) void load();
    // Only when the signed-in wallet changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionWallet]);

  async function copy() {
    if (!agentWallet) return;
    try {
      await navigator.clipboard.writeText(agentWallet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable, the address is still shown to copy by hand.
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-semibold">Agent wallet</h2>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        mie&apos;s own wallet, just for you. Fund it once from your Phantom
        and mie can send and swap without asking you to sign each time.
        Only fund a small test amount, the server can spend whatever sits
        here.
      </p>
      {!sessionWallet && (
        <p className="mt-2 text-xs text-zinc-400">
          Sign in with your wallet to see your agent wallet.
        </p>
      )}
      {sessionWallet && agentWallet && (
        <div className="mt-3">
          <p className="break-all text-xs text-zinc-600 dark:text-zinc-300">
            {agentWallet}
          </p>
          <p className="mt-1 text-sm font-medium">
            {sol === null ? "…" : `${sol.toFixed(4)} SOL`}
            {usdc !== null && ` and ${usdc.toFixed(2)} USDC`}
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => void copy()}
              className="rounded-full bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
            >
              {copied ? "Copied ✓" : "Copy address"}
            </button>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {loading ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
    </section>
  );
}
