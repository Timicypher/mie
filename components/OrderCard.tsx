"use client";

import type { Order } from "@/lib/types";
import { shortenAddress } from "@/lib/solana";

const STATUS_STYLE: Record<Order["status"], string> = {
  created: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  escrow_funded:
    "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  delivered:
    "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  completed:
    "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  refunded: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
};

const STEPS = ["Paid", "In escrow", "Delivered"] as const;

/** Which step the order is on: -1 means the steps do not apply. */
function currentStep(status: Order["status"]): number {
  if (status === "created") return 1;
  if (status === "escrow_funded") return 2;
  if (status === "delivered" || status === "completed") return 3;
  return -1;
}

/** One order row with its escrow progress. Read-only display,
 * actions happen in chat. */
export default function OrderCard({ order }: { order: Order }) {
  const step = currentStep(order.status);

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
      {step > 0 && (
        <div className="mt-3 flex items-center">
          {STEPS.map((label, i) => {
            const index = i + 1;
            const done = index < step;
            const current = index === step;
            return (
              <div key={label} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center gap-1">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      done
                        ? "bg-green-500 text-white"
                        : current
                          ? "bg-sky-600 text-white"
                          : "bg-zinc-200 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400"
                    }`}
                  >
                    {done ? "✓" : index}
                  </span>
                  <span
                    className={`whitespace-nowrap text-[10px] font-medium ${
                      current
                        ? "text-sky-700 dark:text-sky-300"
                        : done
                          ? "text-zinc-600 dark:text-zinc-300"
                          : "text-zinc-400"
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <span
                    className={`mx-1 mb-4 h-0.5 flex-1 rounded ${
                      index < step
                        ? "bg-green-500"
                        : "bg-zinc-200 dark:bg-zinc-700"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
