"use client";

export interface ChatMessage {
  role: "user" | "agent";
  text: string;
}

/** One chat bubble. The agent's bubble can speak via the voice button. */
export default function MessageBubble({
  message,
  onSpeak,
  speaking,
}: {
  message: ChatMessage;
  onSpeak?: (text: string) => void;
  speaking?: boolean;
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
