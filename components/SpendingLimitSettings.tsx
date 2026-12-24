"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { DEFAULT_DAILY_LIMIT_USD } from "@/lib/agent/guardrails";

/**
 * Daily spending limit setting. Gumi refuses any action that would pass it.
 * Saved per wallet via /api/limits.
 */
export default function SpendingLimitSettings() {
  const { publicKey } = useWallet();
  const [limit, setLimit] = useState<number>(DEFAULT_DAILY_LIMIT_USD);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!publicKey) return;
    fetch(`/api/limits?wallet=${publicKey.toBase58()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { dailyLimitUsd?: number } | null) => {
        if (data?.dailyLimitUsd) setLimit(data.dailyLimitUsd);
      })
      .catch(() => undefined);
  }, [publicKey]);

  async function save() {
    if (!publicKey) return;
    setSaving(true);
    try {
      const res = await fetch("/api/limits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletAddress: publicKey.toBase58(),
          dailyLimitUsd: limit,
        }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-semibold">Spending limit</h2>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        Gumi never spends past this in a day. Defaults to $
        {DEFAULT_DAILY_LIMIT_USD}.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <label className="text-sm text-zinc-600 dark:text-zinc-300">$</label>
        <input
          type="number"
          min={1}
          step={1}
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value) || 0)}
          disabled={!publicKey}
          className="w-24 rounded-lg border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-violet-500 disabled:opacity-50 dark:border-zinc-700"
        />
        <span className="text-xs text-zinc-500">per day</span>
        <button
          type="button"
          onClick={() => void save()}
          disabled={!publicKey || saving}
          className="rounded-full bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
        >
          {saving ? "Saving…" : saved ? "Saved ✓" : "Save"}
        </button>
      </div>
      {!publicKey && (
        <p className="mt-2 text-xs text-zinc-400">
          Connect your wallet to set your limit.
        </p>
      )}
    </section>
  );
}
