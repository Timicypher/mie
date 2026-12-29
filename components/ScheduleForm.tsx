"use client";

import { useState } from "react";
import { authHeaders } from "@/lib/client-auth";
import { useSessionWallet } from "@/hooks/useSession";

/**
 * Schedule a future action ("mint this NFT at 6pm").
 * The keeper executes it at the set time, inside the spending limit.
 */
export default function ScheduleForm({
  onScheduled,
}: {
  onScheduled?: () => void;
}) {
  const sessionWallet = useSessionWallet();
  const [action, setAction] = useState("");
  const [runAt, setRunAt] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!sessionWallet || !action.trim() || !runAt) return;
    setSaving(true);
    setStatus("");
    try {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          walletAddress: sessionWallet,
          action: action.trim(),
          runAt: new Date(runAt).toISOString(),
        }),
      });
      if (res.ok) {
        setStatus("Scheduled. mie will run it at that time.");
        setAction("");
        setRunAt("");
        onScheduled?.();
      } else {
        setStatus("Could not schedule it. Try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-semibold">Schedule an action</h2>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        e.g. “Mint the new drop” at 6pm. You can also just type it in chat.
      </p>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
        <input
          value={action}
          onChange={(e) => setAction(e.target.value)}
          placeholder="What should mie do?"
          disabled={!sessionWallet}
          className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-violet-500 disabled:opacity-50 dark:border-zinc-700"
        />
        <div className="flex gap-2">
          <input
            type="datetime-local"
            value={runAt}
            onChange={(e) => setRunAt(e.target.value)}
            disabled={!sessionWallet}
            className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-violet-500 disabled:opacity-50 dark:border-zinc-700"
          />
          <button
            type="submit"
            disabled={!sessionWallet || saving || !action.trim() || !runAt}
            className="rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Schedule"}
          </button>
        </div>
      </form>
      {status && <p className="mt-2 text-xs text-zinc-500">{status}</p>}
      {!sessionWallet && (
        <p className="mt-2 text-xs text-zinc-400">
          Sign in with your wallet to schedule actions.
        </p>
      )}
    </section>
  );
}
