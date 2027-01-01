"use client";

import { useState } from "react";
import { useOrders } from "@/hooks/useOrders";
import OrderCard from "@/components/OrderCard";
import type { Order } from "@/lib/types";

type Filter = "all" | "active" | "delivered";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "In progress" },
  { id: "delivered", label: "Delivered" },
];

function matches(order: Order, filter: Filter): boolean {
  if (filter === "all") return true;
  if (filter === "active") {
    return order.status === "created" || order.status === "escrow_funded";
  }
  return order.status === "delivered" || order.status === "completed";
}

/** Orders page: every order for the signed-in wallet. */
export default function OrdersPage() {
  const { orders, loading } = useOrders();
  const [filter, setFilter] = useState<Filter>("all");
  const visible = orders.filter((order) => matches(order, filter));

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Top-ups and gift cards mie is handling for you, from payment to
          delivery.
        </p>
      </div>

      <div className="flex gap-2">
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

      {loading && orders.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Loading…</p>
      ) : visible.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {orders.length === 0
            ? "No orders yet. Ask mie to buy you something."
            : "Nothing here yet. New orders from Top-ups will land on this screen."}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {visible.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </main>
  );
}
