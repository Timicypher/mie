"use client";

import { useEffect, useState } from "react";
import ChatPanel from "@/components/ChatPanel";
import MieHead from "@/components/MieHead";
import { NAME_CHANGED_EVENT } from "@/components/UsernameSettings";
import { useActiveWallet, useSessionWallet } from "@/hooks/useSession";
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
 * Home page: one centred chat. A compact greeting at the top, the
 * main chat below it, and the message box pinned above the bottom
 * bar. First visit asks for the visitor's name in one small line;
 * every visit after that greets them by name.
 */
export default function Home() {
  const [name, setName] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [editing, setEditing] = useState(false);
  const [mainMessages, setMainMessages] = useState<ChatMessage[] | null>(
    null
  );
  const sessionWallet = useSessionWallet();
  const activeWallet = useActiveWallet();

  function readName() {
    try {
      return (
        localStorage.getItem(NAME_KEY) ??
        localStorage.getItem(LEGACY_NAME_KEY)
      );
    } catch {
      return null;
    }
  }

  useEffect(() => {
    setName(readName());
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
    const onNameChanged = () => setName(readName());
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

  const status = sessionWallet
    ? activeWallet?.mode === "agentic"
      ? "Agentic wallet signed in, I can act inside your limit."
      : "Wallet connected and signed in, I can spend inside your limit."
    : activeWallet
      ? "Wallet connected. Sign in from the wallet menu so I can buy and swap for you."
      : "Connect your wallet so I can buy and swap for you.";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col px-4 pt-6 pb-10">
      <section className="flex flex-col items-center px-1 pb-5 text-center">
        <MieHead size={74} float />
        <h1 className="mt-3 text-2xl font-bold tracking-tight">
          {name ? `Hi, ${name}.` : "Hi, I'm mie."}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          What can I do for you today?
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          {status}
        </p>

        {loaded && (!name || editing) && (
          <form
            className="mt-3 flex w-full max-w-sm gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              saveName();
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="What should I call you?"
              autoFocus
              className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm outline-none focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
            >
              Save
            </button>
          </form>
        )}

        {loaded && name && !editing && (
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
        )}
      </section>

      {mainMessages !== null && (
        <ChatPanel
          key={MAIN_CHAT_ID}
          compact
          pinnedInput
          initialMessages={mainMessages}
          onMessagesChange={(msgs) => {
            setMainMessages(msgs);
            saveChats(updateChatMessages(loadChats(), MAIN_CHAT_ID, msgs));
          }}
        />
      )}
    </main>
  );
}
