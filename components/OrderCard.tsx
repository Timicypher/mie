"use client";

import type { Order } from "@/lib/types";
import { shortenAddress } from "@/lib/solana";

const STATUS_STYLE: Record<Order["status"], string> = {
  created: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  escrow_funded:
    "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  delivered:
    "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300",
  completed:
    "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  refunded: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
};

/** One order row. Read-only display — actions happen in chat. */
export default function OrderCard({ order }: { order: Order }) {
  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold">
            {order.quantity} × {order.itemName}
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Order {order.id.slice(0, 8)} ·{" "}
            {new Date(order.createdAt).toLocaleString("en-NG", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </p>
          {order.escrowAddress && (
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Escrow: {shortenAddress(order.escrowAddress, 6)}
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold">
            ${(order.amountUsd * order.quantity).toFixed(2)}
          </p>
          <span
            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[order.status]}`}
          >
            {order.status.replace("_", " ")}
          </span>
        </div>
      </div>
    </article>
  );
}
