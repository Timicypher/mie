"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import MieHead from "@/components/MieHead";
import ConnectButton from "@/components/ConnectButton";
import { useSessionWallet } from "@/hooks/useSession";

const FEATURES = [
  {
    title: "Game top-ups",
    body: "Buy COD CP, diamonds and gift cards. You pay USDC, and the money sits in escrow until the item is delivered.",
  },
  {
    title: "Swap SOL to USDC",
    body: "Swap SOL to USDC in the Raydium devnet pool, priced from the pool itself.",
  },
  {
    title: "Send SOL",
    body: "Tell mie to send SOL to any address, and it goes.",
  },
  {
    title: "Agent wallet",
    body: "mie has its own wallet and acts on your word, no signing every step.",
  },
  {
    title: "Spending limits",
    body: "Set a daily cap in Settings. mie never spends past it.",
  },
];

/**
 * The landing page, shown when not signed in. It says plainly what
 * mie does, with Sign in and Sign up buttons that both open the
 * existing Connect Wallet choice sheet. Once the session appears,
 * it sends the user to the main chat home.
 */
export default function Welcome() {
  const router = useRouter();
  const sessionWallet = useSessionWallet();

  useEffect(() => {
    if (sessionWallet) router.replace("/");
  }, [sessionWallet, router]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 pb-10 pt-10 text-center">
      <MieHead size={84} float />
      <span className="mt-4 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
        DEVNET
      </span>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">
        Hi, I&apos;m mie.
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
        Your AI agent wallet on Solana. Tell me what you want in plain
        words, and I do it: buy top-ups, swap, and send, without asking
        you to sign every step.
      </p>

      <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row">
        <ConnectButton label="Sign in" />
        <ConnectButton label="Sign up" variant="secondary" />
      </div>

      <section className="mt-8 grid w-full gap-3 text-left sm:grid-cols-2">
        {FEATURES.map((f) => (
          <article
            key={f.title}
            className="rounded-2xl border border-sky-100 bg-white p-4 dark:border-sky-900/40 dark:bg-zinc-900"
          >
            <h2 className="text-sm font-bold">{f.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              {f.body}
            </p>
          </article>
        ))}
        <article className="rounded-2xl border border-sky-100 bg-sky-50 p-4 dark:border-sky-900/40 dark:bg-sky-900/20 sm:col-span-2">
          <h2 className="text-sm font-bold">Devnet for now</h2>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            Everything here is test money. Nothing real moves until
            mainnet.
          </p>
        </article>
      </section>
    </main>
  );
}
