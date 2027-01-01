"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import ChatPanel from "@/components/ChatPanel";
import SupportedWallets from "@/components/SupportedWallets";
import {
  MAIN_CHAT_ID,
  createChat,
  ensureMainChat,
  loadChats,
  renameChat,
  saveChats,
  updateChatMessages,
  type ChatSession,
} from "@/lib/chats";
import type { ChatMessage } from "@/components/MessageBubble";

/** "Now" today, "Tue" this week, "31 Dec" older, from a timestamp. */
function timeLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfDate = new Date(date);
  startOfDate.setHours(0, 0, 0, 0);
  const daysAgo = Math.round(
    (startOfToday.getTime() - startOfDate.getTime()) / 86_400_000
  );
  if (daysAgo <= 0) return "Now";
  if (daysAgo === 1) return "Yesterday";
  if (daysAgo < 7) {
    return date.toLocaleDateString("en-NG", { weekday: "short" });
  }
  return date.toLocaleDateString("en-NG", { month: "short", day: "numeric" });
}

/**
 * Chat page: a searchable list of chats the user can create, name
 * and switch between, with the active chat open below. Each chat
 * keeps its own messages in localStorage. A `?say=` link (from the
 * Top-ups page) sends that message to mie once when the page loads;
 * switching chats does not resend it. The `?say=` value is read on
 * the client, so this page needs no server-side searchParams handling.
 */
function ChatList() {
  const searchParams = useSearchParams();
  const say = searchParams.get("say");
  // The seed is consumed once, when the first chat panel mounts.
  const seedRef = useRef<{ text: string; nonce: number } | null>(
    say ? { text: say, nonce: Date.now() } : null
  );

  const [chats, setChats] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string>(MAIN_CHAT_ID);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameTitle, setRenameTitle] = useState("");

  useEffect(() => {
    const list = ensureMainChat(loadChats());
    setChats(list);
    saveChats(list);
    setLoaded(true);
  }, []);

  // Clear the seed after the first panel has mounted (child effects
  // run before this one), so a later chat switch never resends it.
  useEffect(() => {
    if (loaded) seedRef.current = null;
  }, [loaded]);

  const active = chats.find((c) => c.id === activeId) ?? chats[0] ?? null;

  const visible = chats.filter((chat) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const last = chat.messages[chat.messages.length - 1]?.text ?? "";
    return (
      chat.title.toLowerCase().includes(q) || last.toLowerCase().includes(q)
    );
  });

  function saveMessages(id: string, messages: ChatMessage[]) {
    setChats((prev) => {
      const next = updateChatMessages(prev, id, messages);
      saveChats(next);
      return next;
    });
  }

  function create() {
    const chat = createChat(chats, newTitle);
    const next = [...chats, chat];
    setChats(next);
    saveChats(next);
    setActiveId(chat.id);
    setNewTitle("");
  }

  function saveRename(id: string) {
    const next = renameChat(chats, id, renameTitle);
    setChats(next);
    saveChats(next);
    setRenamingId(null);
    setRenameTitle("");
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
      <SupportedWallets />

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Your chats</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Every conversation with mie, kept separate. Home is always your
          main chat.
        </p>
      </div>

      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search chats"
          className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm outline-none focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>

      <div className="flex flex-col gap-2">
        {loaded &&
          visible.map((chat) => {
            const isActive = active?.id === chat.id;
            const last = chat.messages[chat.messages.length - 1];
            return (
              <div
                key={chat.id}
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 ${
                  isActive
                    ? "border-sky-300 bg-sky-50 dark:border-sky-700 dark:bg-sky-900/20"
                    : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveId(chat.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 truncate text-sm font-semibold">
                      {chat.title}
                      {chat.id === MAIN_CHAT_ID && (
                        <span className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                          HOME
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-[11px] text-zinc-400">
                      {timeLabel(chat.updatedAt ?? chat.createdAt)}
                    </span>
                  </span>
                  <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {last
                      ? `${last.role === "user" ? "You: " : "mie: "}${last.text}`
                      : `${chat.messages.length} message${chat.messages.length === 1 ? "" : "s"}`}
                  </span>
                </button>
                {renamingId === chat.id ? (
                  <span className="flex shrink-0 items-center gap-1">
                    <input
                      value={renameTitle}
                      onChange={(e) => setRenameTitle(e.target.value)}
                      autoFocus
                      className="w-28 rounded-lg border border-zinc-300 bg-transparent px-2 py-1 text-xs outline-none focus:border-sky-500 dark:border-zinc-700"
                    />
                    <button
                      type="button"
                      onClick={() => saveRename(chat.id)}
                      className="rounded-full bg-sky-600 px-2 py-1 text-xs font-semibold text-white hover:bg-sky-700"
                    >
                      Save
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(chat.id);
                      setRenameTitle(chat.title);
                    }}
                    className="shrink-0 text-xs font-medium text-sky-600 underline-offset-2 hover:underline dark:text-sky-400"
                  >
                    Rename
                  </button>
                )}
              </div>
            );
          })}
        {loaded && visible.length === 0 && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            No chat matches that search.
          </p>
        )}
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Name a new chat (optional)"
          className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm outline-none focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          type="submit"
          className="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
        >
          New chat
        </button>
      </form>

      {active && (
        <ChatPanel
          key={active.id}
          initialMessages={active.messages}
          onMessagesChange={(msgs) => saveMessages(active.id, msgs)}
          externalMessage={seedRef.current}
        />
      )}
    </main>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Loading chats…
          </p>
        </main>
      }
    >
      <ChatList />
    </Suspense>
  );
}
