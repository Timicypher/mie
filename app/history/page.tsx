"use client";

import { useOrders } from "@/hooks/useOrders";
import { useSessionWallet } from "@/hooks/useSession";
import OrderCard from "@/components/OrderCard";

/**
 * History page: every past transaction for the signed-in wallet,
 * taken from /api/orders. On-chain swaps are not recorded here yet,
 * they only show in the wallet itself, so this list is orders only.
 */
export default function HistoryPage() {
  const { orders, loading } = useOrders();
  const sessionWallet = useSessionWallet();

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
          Your past transactions, newest first.
        </p>
        <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
          On-chain swaps are not recorded here yet, they only show in your
          wallet. This list is your orders through mie.
        </p>
      </div>
      {!sessionWallet ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Sign in with your wallet to see your history.
        </p>
      ) : loading && orders.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          No transactions yet. Ask mie to buy you something.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </main>
  );
}
