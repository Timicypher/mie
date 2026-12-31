"use client";

import { useEffect, useState } from "react";
import ChatPanel from "@/components/ChatPanel";
import { NAME_CHANGED_EVENT } from "@/components/UsernameSettings";
import {
  MAIN_CHAT_ID,
  ensureMainChat,
  loadChats,
  saveChats,
  updateChatMessages,
} from "@/lib/chats";
import type { ChatMessage } from "@/components/MessageBubble";

const NAME_KEY = "mie-user-name";
const LEGACY_NAME_KEY = "gumi-user-name";

/**
 * Landing page: just the intro, blended into the page with no panels.
 * mie introduces himself. First visit asks for the visitor's name;
 * every visit after that greets them by name and the main chat runs
 * right here on the home page. Separate chats live on the Chat page.
 */
export default function Home() {
  const [name, setName] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [editing, setEditing] = useState(false);
  const [mainMessages, setMainMessages] = useState<ChatMessage[] | null>(
    null
  );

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

  // Load the main chat's saved messages once, so the home chat
  // keeps its history across visits.
  useEffect(() => {
    const list = ensureMainChat(loadChats());
    saveChats(list);
    setMainMessages(
      list.find((c) => c.id === MAIN_CHAT_ID)?.messages ?? []
    );
  }, []);

  // Re-read the name when it is changed in Settings, so the greeting
  // updates without a reload.
  useEffect(() => {
    const onNameChanged = () => {
      try {
        setName(
          localStorage.getItem(NAME_KEY) ??
            localStorage.getItem(LEGACY_NAME_KEY)
        );
      } catch {
        // No storage, the greeting keeps the old name.
      }
    };
    window.addEventListener(NAME_CHANGED_EVENT, onNameChanged);
    return () => window.removeEventListener(NAME_CHANGED_EVENT, onNameChanged);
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
        <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400">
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
              className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-transparent px-4 py-2 text-sm outline-none focus:border-sky-500 dark:border-zinc-700"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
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
              className="mt-1 text-xs font-medium text-sky-600 underline-offset-2 hover:underline dark:text-sky-400"
            >
              Not {name}? Change name
            </button>
          </div>
        )}
      </section>

      {loaded && name && !editing && mainMessages !== null && (
        <ChatPanel
          key={MAIN_CHAT_ID}
          initialMessages={mainMessages}
          onMessagesChange={(msgs) => {
            setMainMessages(msgs);
            saveChats(updateChatMessages(loadChats(), MAIN_CHAT_ID, msgs));
          }}
        />
      )}

      <footer className="pt-2 text-center text-[11px] text-zinc-400">
        Devnet demo · Not real money · Escrow protects every purchase
      </footer>
    </main>
  );
}
