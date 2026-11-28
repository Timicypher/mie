"use client";

import { useCallback, useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import type { Order } from "@/lib/types";

/** Orders for the connected wallet, from /api/orders. */
export function useOrders() {
  const { publicKey } = useWallet();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!publicKey) {
      setOrders([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders?wallet=${publicKey.toBase58()}`
      );
      if (res.ok) {
        const data = (await res.json()) as { orders: Order[] };
        setOrders(data.orders ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [publicKey]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { orders, loading, refresh };
}
