"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletBalance } from "@/hooks/useWalletBalance";
import { shortenAddress } from "@/lib/solana";
import ThemeToggle from "@/components/ThemeToggle";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/chat", label: "Chat" },
  { href: "/topups", label: "Top-ups" },
  { href: "/orders", label: "Orders" },
  { href: "/schedule", label: "Schedule" },
  { href: "/settings", label: "Settings" },
];

/**
 * Top bar on every page: hamburger menu, brand, devnet badge, theme
 * toggle, wallet connect button, balances. The menu lists every page
 * so the one-page home is now a small multi-page app.
 */
export default function WalletBar() {
  const { publicKey } = useWallet();
  const { sol, usdc, loading } = useWalletBalance();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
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
              {menuOpen ? (
                <path d="M18 6 6 18M6 6l12 12" />
              ) : (
                <>
                  <path d="M4 6h16" />
                  <path d="M4 12h16" />
                  <path d="M4 18h16" />
                </>
              )}
            </svg>
          </button>
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight">Gumi</span>
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
              DEVNET
            </span>
          </Link>
        </div>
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
      {menuOpen && (
        <nav className="border-t border-zinc-200 dark:border-zinc-800">
          <div className="mx-auto flex max-w-2xl flex-col px-4 py-2">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? "bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300"
                      : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
