"use client";

import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletBalance } from "@/hooks/useWalletBalance";
import { shortenAddress } from "@/lib/solana";
import ThemeToggle from "@/components/ThemeToggle";
import ConnectButton from "@/components/ConnectButton";
import NavDrawer from "@/components/NavDrawer";

/**
 * Top bar on every page: mie logo (tap it to open the menu drawer),
 * devnet badge, theme toggle, wallet connect button, balances.
 * Navigation lives in the swipeable drawer, not a hamburger menu.
 */
export default function WalletBar() {
  const { publicKey } = useWallet();
  const { sol, usdc, loading } = useWalletBalance();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
        {/* On PC the bar spreads to the edges: logo and menu at the
          left corner, wallet controls at the right corner. On mobile
          it stays the same centred narrow bar. */}
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-4 py-3 md:max-w-none md:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="mie-icon-hover flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 8h16" />
                <path d="M4 16h16" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="flex items-center gap-2"
            >
              <span className="text-xl font-bold tracking-tight">mie</span>
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                DEVNET
              </span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            {publicKey && (
              <div className="text-right text-xs leading-tight text-zinc-600 dark:text-zinc-400">
                <div>{shortenAddress(publicKey.toBase58())}</div>
                <div>
                  {loading
                    ? "…"
                    : `${sol?.toFixed(2) ?? "-"} SOL · ${usdc?.toFixed(2) ?? "-"} USDC`}
                </div>
                {!loading && sol === 0 && usdc === 0 && (
                  <div className="max-w-44 text-[11px] leading-tight text-amber-600 dark:text-amber-400">
                    No devnet funds on this wallet, connect the dev wallet
                    (3L2A…EeC) or claim SOL/USDC from the faucet.
                  </div>
                )}
              </div>
            )}
            <ThemeToggle />
            <ConnectButton />
          </div>
        </div>
      </header>
      <NavDrawer
        open={drawerOpen}
        onOpen={() => setDrawerOpen(true)}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}
