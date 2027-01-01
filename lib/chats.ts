import type { ChatMessage } from "@/components/MessageBubble";

/**
 * Chat sessions, stored in localStorage. The home page is the main
 * chat (id "main"); the Chat page lists every session and lets the
 * user create, name and switch between them. Messages live here,
 * not on the server, so each chat survives reloads on this device.
 */

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  /** Last time a message was added, for the list's time label. */
  updatedAt?: string;
  messages: ChatMessage[];
}

export const CHATS_KEY = "mie-chats";
export const MAIN_CHAT_ID = "main";
export const MAIN_CHAT_TITLE = "Main chat";

function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `chat-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
  }
}

export function loadChats(): ChatSession[] {
  try {
    const raw = localStorage.getItem(CHATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatSession[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c) => c && typeof c.id === "string" && Array.isArray(c.messages)
    );
  } catch {
    return [];
  }
}

export function saveChats(chats: ChatSession[]): void {
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
  } catch {
    // No storage, chats only last for this visit.
  }
}

/** The list always contains the main chat, creating it when missing. */
export function ensureMainChat(chats: ChatSession[]): ChatSession[] {
  if (chats.some((c) => c.id === MAIN_CHAT_ID)) return chats;
  return [
    {
      id: MAIN_CHAT_ID,
      title: MAIN_CHAT_TITLE,
      createdAt: new Date().toISOString(),
      messages: [],
    },
    ...chats,
  ];
}

export function createChat(chats: ChatSession[], title: string): ChatSession {
  const trimmed = title.trim();
  const numbered = chats.filter((c) => c.id !== MAIN_CHAT_ID).length + 1;
  const now = new Date().toISOString();
  return {
    id: newId(),
    title: trimmed || `Chat ${numbered}`,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export function renameChat(
  chats: ChatSession[],
  id: string,
  title: string
): ChatSession[] {
  const trimmed = title.trim();
  if (!trimmed) return chats;
  return chats.map((c) => (c.id === id ? { ...c, title: trimmed } : c));
}

export function updateChatMessages(
  chats: ChatSession[],
  id: string,
  messages: ChatMessage[]
): ChatSession[] {
  const list = ensureMainChat(chats);
  const now = new Date().toISOString();
  return list.map((c) =>
    c.id === id ? { ...c, messages, updatedAt: now } : c
  );
}
