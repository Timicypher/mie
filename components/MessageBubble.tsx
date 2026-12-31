"use client";

export interface ChatMessage {
  role: "user" | "agent";
  text: string;
  /** Base64 unsigned versioned swap transaction, set on the agent reply that built it. */
  swapTx?: string;
}

/** One chat bubble. The agent's bubble can speak via the voice button. */
export default function MessageBubble({
  message,
  onSpeak,
  speaking,
  onSignSwap,
  signingSwap,
}: {
  message: ChatMessage;
  onSpeak?: (text: string) => void;
  speaking?: boolean;
  onSignSwap?: (tx: string) => void;
  signingSwap?: boolean;
}) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
          isUser
            ? "rounded-br-sm bg-sky-600 text-white"
            : "rounded-bl-sm bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.text}</p>
        {!isUser && message.swapTx && onSignSwap && (
          <button
            type="button"
            onClick={() => onSignSwap(message.swapTx as string)}
            disabled={signingSwap}
            className="mt-2 w-full rounded-full bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            {signingSwap ? "Waiting for your wallet…" : "Sign swap in your wallet"}
          </button>
        )}
        {!isUser && onSpeak && (
          <button
            type="button"
            onClick={() => onSpeak(message.text)}
            aria-label={speaking ? "Stop speaking" : "Listen to this reply"}
            title={speaking ? "Stop speaking" : "Listen to this reply"}
            className={`mt-1.5 flex h-7 w-7 items-center justify-center rounded-full ${
              speaking
                ? "bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-400"
                : "text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-600 dark:hover:bg-zinc-700/60 dark:hover:text-zinc-300"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-4 w-4 ${speaking ? "animate-pulse" : ""}`}
              aria-hidden="true"
            >
              <path d="M11 5 6 9H2v6h4l5 4V5Z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
