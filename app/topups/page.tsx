"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import CatalogGrid from "@/components/CatalogGrid";

export type TopupKind = "game" | "gift";

/** Top-ups page. Buying one jumps to chat with the order ready. */
export default function TopupsPage() {
  const router = useRouter();
  const [kind, setKind] = useState<TopupKind>("game");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
      <section className="rounded-3xl bg-gradient-to-br from-sky-400 via-sky-500 to-sky-700 p-5 text-white shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">
          Top-ups and gift cards
        </h1>
        <p className="mt-1 text-sm text-sky-100">
          mie pays from the agent wallet and you confirm once. Pick a
          pack and mie handles the rest.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {["Fast delivery", "Escrow protected", "Paid in USDC"].map(
            (pill) => (
              <span
                key={pill}
                className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold"
              >
                {pill}
              </span>
            )
          )}
        </div>
      </section>

      <div className="flex rounded-full bg-sky-100 p-1 dark:bg-sky-900/30">
        {(
          [
            { id: "game", label: "Game top-ups" },
            { id: "gift", label: "Gift cards" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setKind(tab.id)}
            aria-pressed={kind === tab.id}
            className={`flex-1 rounded-full px-3 py-1.5 text-sm font-semibold ${
              kind === tab.id
                ? "bg-white text-sky-700 shadow-sm dark:bg-zinc-900 dark:text-sky-300"
                : "text-sky-800/70 hover:text-sky-800 dark:text-sky-200/70 dark:hover:text-sky-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <CatalogGrid
        kind={kind}
        onBuy={(item) =>
          router.push(`/chat?say=${encodeURIComponent(`Buy me ${item.name}`)}`)
        }
      />
    </main>
  );
}
