"use client";

import { useState } from "react";
import { useActiveWallet } from "@/hooks/useSession";
import { useWalletBalance } from "@/hooks/useWalletBalance";
import { useAgentWallet } from "@/hooks/useAgentWallet";
import ThemeToggle from "@/components/ThemeToggle";
import ConnectButton from "@/components/ConnectButton";
import NavDrawer from "@/components/NavDrawer";
import MieHead from "@/components/MieHead";

/**
 * Top bar on every page: the logo mark (tap it to open the menu
 * drawer), devnet badge, theme toggle, wallet connect button, and the
 * balance only, never the wallet address. In Agentic mode the balance
 * shown is the agent wallet's, with an Agentic label. Navigation
 * lives in the swipeable drawer, not a hamburger menu.
 */
export default function WalletBar() {
  const active = useActiveWallet();
  const { sol, usdc, loading } = useWalletBalance();
  const agent = useAgentWallet();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Connected mode shows the connected wallet's balance. Agentic mode
  // shows the agent wallet's balance, the money mie spends from.
  const isAgentic = active?.mode === "agentic";
  const shownSol = isAgentic ? agent.sol : sol;
  const shownUsdc = isAgentic ? agent.usdc : usdc;
  const shownLoading = isAgentic ? agent.loading : loading;

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-sky-100 bg-[#f4fbff]/90 backdrop-blur dark:border-sky-900/40 dark:bg-[#051c30]/90">
        {/* On PC the bar spreads to the edges: logo at the left
          corner, wallet controls at the right corner. On mobile
          it stays the same centred narrow bar. */}
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-4 py-3 md:max-w-none md:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              title="Menu"
              className="mie-icon-hover flex shrink-0 items-center justify-center rounded-xl"
            >
              <MieHead size={36} badge />
            </button>
            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
              DEVNET
            </span>
          </div>
          <div className="flex items-center gap-2">
            {active && (
              <div className="text-right text-xs leading-tight text-zinc-600 dark:text-zinc-400">
                <div>
                  {shownLoading
                    ? "…"
                    : `${shownSol?.toFixed(2) ?? "-"} SOL · ${shownUsdc?.toFixed(2) ?? "-"} USDC`}
                </div>
                {isAgentic && (
                  <div className="text-[11px] font-medium text-sky-600 dark:text-sky-400">
                    Agentic wallet
                  </div>
                )}
                {!isAgentic && !shownLoading && sol === 0 && usdc === 0 && (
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
