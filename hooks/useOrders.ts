"use client";

import { useCallback, useEffect, useState } from "react";
import type { Order } from "@/lib/types";
import { authHeaders } from "@/lib/client-auth";
import { useSessionWallet } from "@/hooks/useSession";

/** Orders for the signed-in wallet, from /api/orders. */
export function useOrders() {
  const sessionWallet = useSessionWallet();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!sessionWallet) {
      setOrders([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/orders?wallet=${sessionWallet}`, {
        headers: authHeaders(),
      });
      if (res.ok) {
        const data = (await res.json()) as { orders: Order[] };
        setOrders(data.orders ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [sessionWallet]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { orders, loading, refresh };
}
