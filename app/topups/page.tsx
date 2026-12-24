"use client";

import { useRouter } from "next/navigation";
import CatalogGrid from "@/components/CatalogGrid";

/** Top-ups page. Buying one jumps to chat with the order ready. */
export default function TopupsPage() {
  const router = useRouter();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Top-ups</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Game credit and gift cards. Buying one asks Gumi in chat.
        </p>
      </div>
      <CatalogGrid
        onBuy={(item) =>
          router.push(`/chat?say=${encodeURIComponent(`Buy me ${item.name}`)}`)
        }
      />
    </main>
  );
}
