"use client";

import { CATALOG, type CatalogItem } from "@/lib/catalog";
import type { TopupKind } from "@/app/topups/page";

/** Steam cards are the gift cards; everything else is a game top-up. */
function isGift(item: CatalogItem): boolean {
  return item.game === "Steam";
}

/**
 * The shop shelf: game top-ups and gift cards from the seed catalog.
 * "Buy" just asks mie in chat, the agent runs the escrow flow.
 */
export default function CatalogGrid({
  kind,
  onBuy,
}: {
  kind: TopupKind;
  onBuy: (item: CatalogItem) => void;
}) {
  const items = CATALOG.filter((item) =>
    kind === "gift" ? isGift(item) : !isGift(item)
  );

  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold">
        {kind === "gift" ? "Gift cards" : "Game top-ups"}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm transition hover:border-sky-300 hover:shadow dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-sky-700"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400">
              {item.game}
            </p>
            <h3 className="mt-0.5 text-sm font-bold">{item.name}</h3>
            <p className="mt-0.5 flex-1 text-xs text-zinc-500 dark:text-zinc-400">
              {item.detail}
            </p>
            <p className="mt-2 text-sm font-semibold">
              ${item.priceUsd.toFixed(2)}
              <span className="ml-1 text-xs font-normal text-zinc-500">
                · ₦{item.priceNgn.toLocaleString()}
              </span>
            </p>
            <button
              type="button"
              onClick={() => onBuy(item)}
              className="mt-2 rounded-full bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
            >
              Buy with mie
            </button>
          </article>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-zinc-400">
        Seed prices from real Nigerian stores (Codashop, KolaGold, XP Arena).
        Live prices via Firecrawl once configured.
      </p>
    </section>
  );
}
