"use client";

import { useState } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletBalance } from "@/hooks/useWalletBalance";
import { shortenAddress } from "@/lib/solana";
import ThemeToggle from "@/components/ThemeToggle";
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
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="flex items-center gap-2"
          >
            <span className="text-xl font-bold tracking-tight">mie</span>
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
              DEVNET
            </span>
          </button>
          <div className="flex items-center gap-2">
            {publicKey && (
              <div className="text-right text-xs leading-tight text-zinc-600 dark:text-zinc-400">
                <div>{shortenAddress(publicKey.toBase58())}</div>
                <div>
                  {loading
                    ? "…"
                    : `${sol?.toFixed(2) ?? "—"} SOL · ${usdc?.toFixed(2) ?? "—"} USDC`}
                </div>
                {!loading && sol === 0 && usdc === 0 && (
                  <div className="max-w-44 text-[11px] leading-tight text-amber-600 dark:text-amber-400">
                    No devnet funds on this wallet — connect the dev wallet
                    (3L2A…EeC) or claim SOL/USDC from the faucet.
                  </div>
                )}
              </div>
            )}
            <ThemeToggle />
            <WalletMultiButton className="!rounded-full !bg-violet-600 !text-sm hover:!bg-violet-700" />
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
