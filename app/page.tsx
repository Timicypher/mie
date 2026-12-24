"use client";

import { useEffect, useState } from "react";

const NAME_KEY = "mie-user-name";
const LEGACY_NAME_KEY = "gumi-user-name";

/**
 * Landing page: just the intro, blended into the page with no panels.
 * mie introduces himself. First visit asks for the visitor's name;
 * every visit after that greets them by name and asks what mie can
 * do today. Everything else lives behind the drawer and the bottom
 * bar.
 */
export default function Home() {
  const [name, setName] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    try {
      setName(
        localStorage.getItem(NAME_KEY) ??
          localStorage.getItem(LEGACY_NAME_KEY)
      );
    } catch {
      // No storage, ask for the name every visit.
    }
    setLoaded(true);
  }, []);

  function saveName() {
    const trimmed = input.trim();
    if (!trimmed) return;
    try {
      localStorage.setItem(NAME_KEY, trimmed);
    } catch {
      // No storage, keep the name for this visit only.
    }
    setName(trimmed);
    setEditing(false);
    setInput("");
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
      <section className="px-1 pt-8">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-400">
          Your AI agent on Solana
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">
          Hi, I&apos;m mie.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          I buy game top-ups for you, swap SOL to USDC, and run things on
          a schedule, all through an escrow on Solana, inside a spending
          limit you set. Devnet demo, so no real money moves.
        </p>

        {loaded && (!name || editing) && (
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              saveName();
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="What is your name?"
              autoFocus
              className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-transparent px-4 py-2 text-sm outline-none focus:border-violet-500 dark:border-zinc-700"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
            >
              That&apos;s me
            </button>
          </form>
        )}

        {loaded && name && !editing && (
          <div className="mt-4">
            <p className="text-lg font-semibold">Hi, {name}.</p>
            <p className="text-sm text-zinc-600 dark:text-zinc-300">
              What can I do for you today?
            </p>
            <button
              type="button"
              onClick={() => {
                setInput(name);
                setEditing(true);
              }}
              className="mt-1 text-xs font-medium text-violet-600 underline-offset-2 hover:underline dark:text-violet-400"
            >
              Not {name}? Change name
            </button>
          </div>
        )}
      </section>

      <footer className="pt-2 text-center text-[11px] text-zinc-400">
        Devnet demo · Not real money · Escrow protects every purchase
      </footer>
    </main>
  );
}
