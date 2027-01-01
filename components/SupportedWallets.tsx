"use client";

import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useActiveWallet } from "@/hooks/useSession";

/**
 * Mini rectangle showing the wallets mie supports.
 * Tap a wallet to connect it directly; tap the connected one to
 * disconnect. If a wallet isn't installed, its install page opens
 * instead. The list comes from the adapters registered in
 * WalletProvider, so it never drifts from what the app can connect.
 */

/**
 * The kit calls it "Trust"; people know it as Trust Wallet.
 * Identity and connecting still use adapter.name, this is display only.
 */
const DISPLAY_NAMES: Record<string, string> = {
  Trust: "Trust Wallet",
};
export default function SupportedWallets() {
  const { wallets, wallet, connected, connecting, disconnect } = useWallet();
  const active = useActiveWallet();
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  // Once a wallet is in use this panel has nothing to say: the
  // header button shows the wallet and the menu handles disconnect
  // and change. So the whole strip hides until the wallet is gone.
  // That covers the Agentic wallet too, which needs no extension.
  if (connected || active) return null;

  async function onTap(name: string, url: string, readyState: string) {
    if (connected && wallet?.adapter.name === name) {
      await disconnect();
      return;
    }
    if (readyState === "NotDetected") {
      window.open(url, "_blank", "noopener");
      return;
    }
    const entry = wallets.find((w) => w.adapter.name === name);
    if (!entry) return;
    setBusy(name);
    setFailed(null);
    try {
      await entry.adapter.connect();
    } catch {
      setFailed(name);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Connect a wallet</h2>
        <span className="text-[11px] text-zinc-400">
          {connected
            ? `Connected: ${wallet?.adapter.name}`
            : "Devnet only, pick one"}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {wallets.map(({ adapter, readyState }) => {
          const isActive = connected && wallet?.adapter.name === adapter.name;
          const isBusy = busy === adapter.name;
          return (
            <button
              key={adapter.name}
              type="button"
              onClick={() =>
                void onTap(adapter.name, adapter.url, readyState)
              }
              disabled={connecting || busy !== null}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium disabled:opacity-50 ${
                isActive
                  ? "border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-900/30 dark:text-sky-300"
                  : "border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={adapter.icon}
                alt=""
                className="h-6 w-6 rounded-full"
              />
              <span>{DISPLAY_NAMES[adapter.name] ?? adapter.name}</span>
              {isActive && <span aria-label="connected">●</span>}
              {isBusy && <span>…</span>}
            </button>
          );
        })}
      </div>
      {failed && (
        <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
          Could not connect {failed}. Is the wallet unlocked and set to
          devnet?
        </p>
      )}
    </section>
  );
}
