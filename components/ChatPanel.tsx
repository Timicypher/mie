"use client";

import { useEffect, useRef, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { VersionedTransaction } from "@solana/web3.js";
import MessageBubble, { type ChatMessage } from "./MessageBubble";
import { authHeaders, getSession } from "@/lib/client-auth";
import { useSessionWallet, useSignIn } from "@/hooks/useSession";

const QUICK_ACTIONS = [
  "Buy me 80 CP",
  "Convert 0.5 SOL to USDC",
  "What's my balance?",
  "Mint this NFT at 6pm",
];

const NAME_KEY = "mie-user-name";
const LEGACY_NAME_KEY = "gumi-user-name";

// Words that mark a message as a wallet action (balance, buy, swap and
// the like). Only those trigger a sign-in first, casual chat does not.
const WALLET_ACTION_WORDS = [
  "balance",
  "buy",
  "swap",
  "convert",
  "send",
  "withdraw",
  "pay",
  "schedule",
  "limit",
  "mint",
  "top-up",
  "top up",
  "usdc",
  "diamond",
];

function looksLikeWalletAction(text: string): boolean {
  const lower = text.toLowerCase();
  return WALLET_ACTION_WORDS.some((word) => lower.includes(word));
}

/** Base64 to bytes without Buffer, so this works in the browser. */
function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function greetingFor(name: string | null): ChatMessage {
  const hello = name
    ? `Hi ${name}, I'm mie, your agent wallet on Solana.`
    : `Hi, I'm mie, your agent wallet on Solana.`;
  return {
    role: "agent",
    text:
      `${hello} Tell me what to buy, swap or schedule, and I'll handle it ` +
      `inside your spending limit.\n\nTry: “Buy me 80 CP” or “Convert 0.5 SOL to USDC”.`,
  };
}

/**
 * The chat panel, mie's home screen. Sends messages to /api/chat and
 * renders the agent's replies. Voice-out uses /api/voice.
 * `externalMessage` lets the catalog send a message ("Buy me 80 CP").
 * `initialMessages` and `onMessagesChange` let a parent own the
 * message list, so several chats can each keep their own history.
 */
export default function ChatPanel({
  onOrderCreated,
  externalMessage,
  initialMessages,
  onMessagesChange,
}: {
  onOrderCreated?: () => void;
  externalMessage?: { text: string; nonce: number } | null;
  initialMessages?: ChatMessage[];
  onMessagesChange?: (messages: ChatMessage[]) => void;
}) {
  const { publicKey, signTransaction } = useWallet();
  const { connection } = useConnection();
  const sessionWallet = useSessionWallet();
  const { signIn } = useSignIn();
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialMessages && initialMessages.length > 0
      ? initialMessages
      : [greetingFor(null)]
  );
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [signingSwap, setSigningSwap] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sendRef = useRef(send);
  sendRef.current = send;
  const onMessagesChangeRef = useRef(onMessagesChange);
  onMessagesChangeRef.current = onMessagesChange;

  // Report every message change to the parent, so the active chat's
  // history is saved. Runs on mount too, with the initial list.
  useEffect(() => {
    onMessagesChangeRef.current?.(messages);
    // Only re-run when the message list itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    // The wallet is connected but not signed in, and this looks like a
    // wallet action. Sign in first, so the chat knows whose wallet it
    // is. Without a session the server sees no wallet at all and just
    // asks to connect one, even though one is already connected.
    let walletAddress = sessionWallet;
    if (publicKey && !sessionWallet && looksLikeWalletAction(trimmed)) {
      await signIn();
      const session = getSession();
      if (session?.wallet === publicKey.toBase58()) {
        walletAddress = session.wallet;
      } else {
        setInput("");
        setMessages((m) => [...m, { role: "user", text: trimmed }]);
        setMessages((m) => [
          ...m,
          {
            role: "agent",
            text: "I need you to sign in with your wallet first, so I know it's really you. Tap Sign in in the wallet menu and try again.",
          },
        ]);
        return;
      }
    }
    setInput("");
    setMessages((m) => [...m, { role: "user", text: trimmed }]);
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          message: trimmed,
          // Only a signed-in wallet acts. Without a session the chat
          // runs anonymously, so it cannot buy or spend for anyone.
          walletAddress: walletAddress ?? null,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        error?: string;
        data?: { swapTransaction?: string };
      };
      const reply =
        data.reply ?? data.error ?? "Something went wrong. Try again.";
      const swapTx =
        typeof data.data?.swapTransaction === "string"
          ? data.data.swapTransaction
          : undefined;
      setMessages((m) => [
        ...m,
        { role: "agent", text: reply, ...(swapTx ? { swapTx } : {}) },
      ]);
      if (data.reply) onOrderCreated?.();
    } catch {
      setMessages((m) => [
        ...m,
        { role: "agent", text: "I couldn't reach the server. Try again." },
      ]);
    } finally {
      setSending(false);
    }
  }

  /**
   * Sign and send a swap the agent built. The transaction is only good
   * for a minute or so (its blockhash expires), so a late tap fails
   * and the user asks again for a fresh quote. A rejected signature
   * stops here, nothing retries on its own.
   */
  async function signSwap(txBase64: string) {
    if (signingSwap || !publicKey || !signTransaction) return;
    setSigningSwap(true);
    const clearButton = () =>
      setMessages((m) =>
        m.map((msg) =>
          msg.swapTx === txBase64 ? { ...msg, swapTx: undefined } : msg
        )
      );
    try {
      const tx = VersionedTransaction.deserialize(base64ToBytes(txBase64));
      const signed = await signTransaction(tx);
      const signature = await connection.sendRawTransaction(
        signed.serialize()
      );
      await connection.confirmTransaction(signature, "confirmed");
      clearButton();
      setMessages((m) => [
        ...m,
        {
          role: "agent",
          text: `Swap sent. Signature: ${signature}. Your USDC should show up in your wallet in a moment.`,
        },
      ]);
    } catch (err) {
      const detail = (err as Error).message || "Swap failed.";
      clearButton();
      const rejected = /reject|denied|cancelled/i.test(detail);
      setMessages((m) => [
        ...m,
        {
          role: "agent",
          text: rejected
            ? "You rejected the signature, so the swap did not run. Ask me again when you are ready."
            : `The swap did not go through (${detail}). Ask me again for a fresh quote.`,
        },
      ]);
    } finally {
      setSigningSwap(false);
    }
  }

  // Greet by name when the landing page knows it, only while the
  // greeting is still the only message.
  useEffect(() => {
    try {
      const name =
        localStorage.getItem(NAME_KEY) ??
        localStorage.getItem(LEGACY_NAME_KEY);
      if (!name) return;
      setMessages((m) =>
        m.length === 1 && m[0].role === "agent" ? [greetingFor(name)] : m
      );
    } catch {
      // No storage, the plain greeting stays.
    }
  }, []);

  // Messages sent from outside the panel (e.g. the catalog's Buy button).
  useEffect(() => {
    if (externalMessage) void sendRef.current(externalMessage.text);
    // Only re-run when a new external message arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalMessage?.nonce]);

  /** Stop any reply that is playing, ElevenLabs audio or the
   * browser voice. Tapping the speaker icon again stops it. */
  function stopSpeaking() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  async function speak(text: string) {
    // Tapping the speaker icon while it is playing stops it.
    if (speaking) {
      stopSpeaking();
      return;
    }
    stopSpeaking();
    setSpeaking(true);
    try {
      // Send the voice picked in Settings, so the server speaks in
      // that Gemini voice. An old browser voice saved before the
      // upgrade is ignored by the server, which uses its default.
      let voice = "";
      try {
        voice = localStorage.getItem("mie-voice") ?? "";
      } catch {
        // No storage, the server uses its default voice.
      }
      const res = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        if (audioRef.current) audioRef.current.pause();
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setSpeaking(false);
        audio.onerror = () => setSpeaking(false);
        await audio.play();
        return;
      }
      // ElevenLabs is not configured on the server (or it failed), fall
      // back to the browser's built-in voice so Listen still works.
      speakWithBrowserVoice(text);
    } catch {
      setSpeaking(false);
    }
  }

  /** No-key fallback: the device reads the reply aloud, in the
   * voice picked in Settings when one is saved. */
  function speakWithBrowserVoice(text: string) {
    if (!("speechSynthesis" in window)) {
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    try {
      const savedVoice = localStorage.getItem("mie-voice");
      if (savedVoice) {
        const voice = window.speechSynthesis
          .getVoices()
          .find((v) => v.voiceURI === savedVoice);
        if (voice) utterance.voice = voice;
      }
    } catch {
      // No storage, the default voice reads instead.
    }
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  return (
    <section className="flex flex-col rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <h2 className="text-sm font-semibold">Chat with mie</h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {sessionWallet
            ? "Wallet connected and signed in, I can spend inside your limit."
            : publicKey
              ? "Wallet connected. Sign in from the wallet menu so I can buy and swap for you."
              : "Connect your wallet so I can buy and swap for you."}
        </p>
      </div>

      <div className="flex max-h-[420px] flex-col gap-3 overflow-y-auto px-4 py-4">
        {messages.map((message, i) => (
          <MessageBubble
            key={i}
            message={message}
            onSpeak={speak}
            speaking={speaking}
            onSignSwap={signSwap}
            signingSwap={signingSwap}
          />
        ))}
        {sending && (
          <div className="text-xs text-zinc-400">mie is thinking…</div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 px-4 pb-3">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action}
            type="button"
            onClick={() => void send(action)}
            disabled={sending}
            className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {action}
          </button>
        ))}
      </div>

      <form
        className="flex gap-2 border-t border-zinc-200 p-3 dark:border-zinc-800"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask mie… e.g. buy me 80 CP"
          className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-transparent px-4 py-2 text-sm outline-none focus:border-sky-500 dark:border-zinc-700"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </section>
  );
}
