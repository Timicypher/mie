"use client";

import { Suspense, useMemo, useState } from "react";
import { useOrders } from "@/hooks/useOrders";
import { useSessionWallet } from "@/hooks/useSession";
import { useWalletBalance } from "@/hooks/useWalletBalance";
import { useAgentWallet } from "@/hooks/useAgentWallet";
import type { Order } from "@/lib/types";

type Filter = "all" | "swap" | "send" | "topup";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "swap", label: "Swaps" },
  { id: "send", label: "Sends" },
  { id: "topup", label: "Top-ups" },
];

/** Agent actions are recorded as orders, so the kind comes from the id. */
function kindOf(order: Order): Filter {
  if (order.itemId === "agent-swap") return "swap";
  if (order.itemId === "agent-send") return "send";
  return "topup";
}

const KIND_LABEL: Record<Filter, string> = {
  all: "Action",
  swap: "Swap",
  send: "Send",
  topup: "Top-up",
};

/** "Today", "Yesterday", or "31 Dec 2026", for the timeline headers. */
function dayLabel(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfDate = new Date(date);
  startOfDate.setHours(0, 0, 0, 0);
  const daysAgo = Math.round(
    (startOfToday.getTime() - startOfDate.getTime()) / 86_400_000
  );
  if (daysAgo <= 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  return date.toLocaleDateString("en-NG", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

/**
 * History page: everything mie has done with the signed-in wallet's
 * money, in one timeline. Agent swaps and sends are recorded here as
 * they happen. Swaps signed by hand in Phantom are not.
 *
 * Wrapped in Suspense like the Chat page: the timeline reads the
 * current time while rendering, which cannot be baked into a static
 * page, so it renders on the client instead.
 */
function HistoryList() {
  const { orders, loading } = useOrders();
  const sessionWallet = useSessionWallet();
  const { sol } = useWalletBalance();
  const agent = useAgentWallet();
  const [filter, setFilter] = useState<Filter>("all");

  const visible = orders.filter(
    (order) => filter === "all" || kindOf(order) === filter
  );

  const actionsThisWeek = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86_400_000;
    return orders.filter(
      (order) => new Date(order.createdAt).getTime() >= weekAgo
    ).length;
  }, [orders]);

  const groups = useMemo(() => {
    const map = new Map<string, Order[]>();
    for (const order of visible) {
      const label = dayLabel(order.createdAt);
      const list = map.get(label) ?? [];
      list.push(order);
      map.set(label, list);
    }
    return [...map.entries()];
  }, [visible]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
          History
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Everything mie has done with your money, in one timeline.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          {
            label: "Wallet balance",
            value: sol === null ? "…" : `${sol.toFixed(2)} SOL`,
          },
          {
            label: "Agent wallet",
            value: agent.sol === null ? "…" : `${agent.sol.toFixed(2)} SOL`,
          },
          {
            label: "Actions this week",
            value: String(actionsThisWeek),
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {stat.label}
            </p>
            <p className="mt-0.5 truncate text-sm font-bold">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            aria-pressed={filter === tab.id}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              filter === tab.id
                ? "bg-sky-600 text-white"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-sky-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!sessionWallet ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Sign in with your wallet to see your history.
        </p>
      ) : loading && orders.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Loading…</p>
      ) : visible.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {orders.length === 0
            ? "No transactions yet. Ask mie to buy you something."
            : "Nothing of that kind yet."}
        </p>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map(([day, dayOrders]) => (
            <section key={day}>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {day}
              </h2>
              <div className="relative ml-2 flex flex-col gap-2 border-l-2 border-sky-100 pl-4 dark:border-sky-900/50">
                {dayOrders.map((order) => {
                  const kind = kindOf(order);
                  return (
                    <article
                      key={order.id}
                      className="relative rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-[21px] top-4 h-3 w-3 rounded-full border-2 border-white bg-sky-500 dark:border-zinc-900"
                      />
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold">
                            {KIND_LABEL[kind]} · {order.itemName}
                          </h3>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            {new Date(order.createdAt).toLocaleString("en-NG", {
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                            {" · "}
                            {order.status.replace("_", " ")}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-semibold">
                          ${(order.amountUsd * order.quantity).toFixed(2)}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
      <p className="text-[11px] text-zinc-400">
        Agent swaps and sends are recorded here as they happen. Swaps you
        sign yourself in Phantom are not.
      </p>
    </main>
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Loading history…
          </p>
        </main>
      }
    >
      <HistoryList />
    </Suspense>
  );
}
