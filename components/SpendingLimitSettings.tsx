"use client";

import { useEffect, useState } from "react";
import { DEFAULT_DAILY_LIMIT_USD } from "@/lib/agent/guardrails";
import { authHeaders } from "@/lib/client-auth";
import { useSessionWallet } from "@/hooks/useSession";

/**
 * Daily spending limit setting. mie refuses any action that would pass it.
 * Saved per wallet via /api/limits.
 */
export default function SpendingLimitSettings() {
  const sessionWallet = useSessionWallet();
  const [limit, setLimit] = useState<number>(DEFAULT_DAILY_LIMIT_USD);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!sessionWallet) return;
    fetch(`/api/limits?wallet=${sessionWallet}`, {
      headers: authHeaders(),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { dailyLimitUsd?: number } | null) => {
        if (data?.dailyLimitUsd) setLimit(data.dailyLimitUsd);
      })
      .catch(() => undefined);
  }, [sessionWallet]);

  async function save() {
    if (!sessionWallet) return;
    setSaving(true);
    try {
      const res = await fetch("/api/limits", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          walletAddress: sessionWallet,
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
        mie never spends past this in a day. Defaults to $
        {DEFAULT_DAILY_LIMIT_USD}.
      </p>
      <div className="mt-3 flex flex-col gap-2">
        <input
          type="range"
          min={1}
          max={100}
          step={1}
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value) || 0)}
          disabled={!sessionWallet}
          aria-label="Daily spending limit in dollars"
          className="w-full accent-sky-600 disabled:opacity-50"
        />
        <div className="flex items-center gap-2">
          <label className="text-sm text-zinc-600 dark:text-zinc-300">
            $
          </label>
          <input
            type="number"
            min={1}
            step={1}
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value) || 0)}
            disabled={!sessionWallet}
            className="w-24 rounded-lg border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-sky-500 disabled:opacity-50 dark:border-zinc-700"
          />
          <span className="text-xs text-zinc-500">per day</span>
          <button
            type="button"
            onClick={() => void save()}
            disabled={!sessionWallet || saving}
            className="rounded-full bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            {saving ? "Saving…" : saved ? "Saved ✓" : "Save"}
          </button>
        </div>
      </div>
      {!sessionWallet && (
        <p className="mt-2 text-xs text-zinc-400">
          Sign in with your wallet to set your limit.
        </p>
      )}
    </section>
  );
}
