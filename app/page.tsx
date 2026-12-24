"use client";

import { useCallback, useState } from "react";
import WalletBar from "@/components/WalletBar";
import SupportedWallets from "@/components/SupportedWallets";
import ChatPanel from "@/components/ChatPanel";
import CatalogGrid from "@/components/CatalogGrid";
import OrderCard from "@/components/OrderCard";
import SpendingLimitSettings from "@/components/SpendingLimitSettings";
import ScheduleForm from "@/components/ScheduleForm";
import { useOrders } from "@/hooks/useOrders";
import type { CatalogItem } from "@/lib/catalog";

/**
 * Home screen: chat first, shop shelf below, orders + settings after.
 * Mobile-first — single column, max width for readability on a phone.
 */
export default function Home() {
  const { orders, refresh } = useOrders();
  const [chatSeed, setChatSeed] = useState<{ text: string; nonce: number } | null>(null);

  const buyFromCatalog = useCallback((item: CatalogItem) => {
    setChatSeed({ text: `Buy me ${item.name}`, nonce: Date.now() });
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <WalletBar />
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mie</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Ask Mie. Mie buys it for you. — an AI agent wallet on Solana
            (devnet demo).
          </p>
        </div>

        <SupportedWallets />
        <ChatPanel externalMessage={chatSeed} onOrderCreated={refresh} />
        <CatalogGrid onBuy={buyFromCatalog} />

        <section>
          <h2 className="mb-2 text-sm font-semibold">Your orders</h2>
          {orders.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No orders yet — ask Mie to buy you something.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {orders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          )}
        </section>

        <SpendingLimitSettings />
        <ScheduleForm onScheduled={refresh} />

        <footer className="pt-2 text-center text-[11px] text-zinc-400">
          Devnet demo for the Dev3pack Global Hackathon · Not real money ·
          Escrow protects every purchase
        </footer>
      </main>
    </div>
  );
}
