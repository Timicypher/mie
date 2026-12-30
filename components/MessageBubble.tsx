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
            ? "rounded-br-sm bg-violet-600 text-white"
            : "rounded-bl-sm bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.text}</p>
        {!isUser && message.swapTx && onSignSwap && (
          <button
            type="button"
            onClick={() => onSignSwap(message.swapTx as string)}
            disabled={signingSwap}
            className="mt-2 w-full rounded-full bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {signingSwap ? "Waiting for your wallet…" : "Sign swap in your wallet"}
          </button>
        )}
        {!isUser && onSpeak && (
          <button
            type="button"
            onClick={() => onSpeak(message.text)}
            disabled={speaking}
            className="mt-1.5 text-xs font-medium text-violet-600 underline-offset-2 hover:underline disabled:opacity-50 dark:text-violet-400"
          >
            {speaking ? "Speaking…" : "Listen"}
          </button>
        )}
      </div>
    </div>
  );
}
