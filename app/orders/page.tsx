"use client";

import { useOrders } from "@/hooks/useOrders";
import OrderCard from "@/components/OrderCard";

/** Orders page: every order for the connected wallet. */
export default function OrdersPage() {
  const { orders, loading } = useOrders();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Your orders</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          What you bought, and where each order stands.
        </p>
      </div>
      {loading && orders.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          No orders yet — ask Gumi to buy you something.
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
