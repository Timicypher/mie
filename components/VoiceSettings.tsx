"use client";

import { useEffect, useRef, useState } from "react";
import {
  GEMINI_VOICES,
  DEFAULT_GEMINI_VOICE,
} from "@/lib/gemini-voices";

export const VOICE_KEY = "mie-voice";

/** One short sample sentence, spoken to preview a voice. */
const SAMPLE_TEXT = "Hi, I'm mie, your AI agent wallet on Solana.";

/**
 * AI voice picker. Lists Gemini's 30 prebuilt voices, the voices mie
 * actually speaks with, made by the same Gemini key as the chat brain.
 * The choice is saved by voice name and the chat sends it to /api/voice
 * with every reply it reads aloud. Picking a voice plays a short sample
 * in it, so you hear it before you settle on it. When the voice service
 * is unavailable, the chat falls back to the browser's built-in voice.
 */
export default function VoiceSettings() {
  const [selected, setSelected] = useState("");
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VOICE_KEY) ?? "";
      // Only a Gemini voice name counts now. An old browser voice
      // saved before the upgrade is treated as the default.
      setSelected(GEMINI_VOICES.some((v) => v.name === saved) ? saved : "");
    } catch {
      // No storage, the default voice stays.
    }
    return () => {
      if (audioRef.current) audioRef.current.pause();
    };
    // Only on mount and unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopPreview() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPreviewing(false);
  }

  /** Speak the sample sentence in the given Gemini voice, via the server. */
  async function previewVoice(voiceName: string) {
    stopPreview();
    setPreviewError("");
    setPreviewing(true);
    try {
      const res = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: SAMPLE_TEXT, voice: voiceName }),
      });
      if (!res.ok) throw new Error("Voice service failed.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        setPreviewing(false);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setPreviewing(false);
        URL.revokeObjectURL(url);
      };
      await audio.play();
    } catch {
      setPreviewing(false);
      setPreviewError(
        "Preview failed, the voice service is not available right now."
      );
    }
  }

  function pick(voiceName: string) {
    setSelected(voiceName);
    try {
      if (voiceName) {
        localStorage.setItem(VOICE_KEY, voiceName);
      } else {
        localStorage.removeItem(VOICE_KEY);
      }
    } catch {
      // No storage, the choice only lasts for this visit.
    }
    void previewVoice(voiceName);
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-semibold">AI voice</h2>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        The voice mie speaks with, made by Gemini. Tap a voice to hear a
        short sample in it right away.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => pick("")}
          aria-pressed={selected === ""}
          className={`rounded-xl border p-2.5 text-left ${
            selected === ""
              ? "border-sky-500 bg-sky-50 dark:border-sky-400 dark:bg-sky-900/30"
              : "border-zinc-200 hover:border-sky-300 dark:border-zinc-700 dark:hover:border-sky-700"
          }`}
        >
          <span className="block text-xs font-bold">
            Default ({DEFAULT_GEMINI_VOICE})
          </span>
          <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
            Firm
          </span>
        </button>
        {GEMINI_VOICES.map((voice) => (
          <button
            key={voice.name}
            type="button"
            onClick={() => pick(voice.name)}
            aria-pressed={selected === voice.name}
            className={`rounded-xl border p-2.5 text-left ${
              selected === voice.name
                ? "border-sky-500 bg-sky-50 dark:border-sky-400 dark:bg-sky-900/30"
                : "border-zinc-200 hover:border-sky-300 dark:border-zinc-700 dark:hover:border-sky-700"
            }`}
          >
            <span className="block text-xs font-bold">{voice.name}</span>
            <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
              {voice.tag}
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() =>
          previewing ? stopPreview() : void previewVoice(selected)
        }
        className="mt-2 rounded-full border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        {previewing ? "Stop preview" : "Hear sample"}
      </button>
      {previewError && (
        <p className="mt-2 text-xs text-red-500">{previewError}</p>
      )}
    </section>
  );
}
