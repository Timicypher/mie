"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useActiveWallet, useSessionWallet } from "@/hooks/useSession";
import { NAME_CHANGED_EVENT } from "@/components/UsernameSettings";
import ThemeToggle from "@/components/ThemeToggle";

const NAME_KEY = "mie-user-name";
const LEGACY_NAME_KEY = "gumi-user-name";

/**
 * Settings profile card: who is signed in and how, plus the dark
 * theme switch. The name stays in step with the username setting.
 */
export default function SettingsProfile() {
  const { wallet } = useWallet();
  const active = useActiveWallet();
  const sessionWallet = useSessionWallet();
  const [name, setName] = useState("");

  useEffect(() => {
    const read = () => {
      try {
        setName(
          localStorage.getItem(NAME_KEY) ??
            localStorage.getItem(LEGACY_NAME_KEY) ??
            ""
        );
      } catch {
        setName("");
      }
    };
    read();
    window.addEventListener(NAME_CHANGED_EVENT, read);
    return () => window.removeEventListener(NAME_CHANGED_EVENT, read);
  }, []);

  const badge = !active
    ? "NO WALLET YET"
    : active.mode === "agentic"
      ? "AGENTIC WALLET"
      : (wallet?.adapter.name ?? "WALLET").toUpperCase();

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-3xl bg-gradient-to-br from-sky-400 via-sky-500 to-sky-700 p-5 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/25 text-lg font-bold">
            {name ? name.charAt(0).toUpperCase() : "?"}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold leading-tight">
              {name || "Your name"}
            </h2>
            <p className="text-xs text-sky-100">
              {sessionWallet ? "Signed in, devnet" : "Not signed in, devnet"}
            </p>
          </div>
          <span className="ml-auto shrink-0 rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold tracking-wide">
            {badge}
          </span>
        </div>
      </section>

      <section className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <h3 className="text-sm font-semibold">Dark theme</h3>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Dark blue at night, sky blue and white in the day.
          </p>
        </div>
        <ThemeToggle />
      </section>
    </div>
  );
}
