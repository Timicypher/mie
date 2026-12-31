"use client";

import { useEffect, useState } from "react";

export const VOICE_KEY = "mie-voice";

/** One short sample sentence, spoken to preview a voice. */
const SAMPLE_TEXT = "Hi, I'm mie, your AI agent wallet on Solana.";

/**
 * AI voice picker. Lists the voices the browser itself offers
 * (speechSynthesis), so there is no new service or key. The choice
 * is saved by voiceURI and ChatPanel's browser-voice fallback reads
 * it when it speaks. ElevenLabs stays primary when its key is set
 * on the server, this only changes the fallback voice.
 * Picking a voice plays a short sample in it, so you hear it
 * before you settle on it.
 */
export default function VoiceSettings() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selected, setSelected] = useState("");
  const [supported, setSupported] = useState(true);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    try {
      setSelected(localStorage.getItem(VOICE_KEY) ?? "");
    } catch {
      // No storage, the default voice stays.
    }
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, []);

  function pick(voiceURI: string) {
    setSelected(voiceURI);
    try {
      if (voiceURI) {
        localStorage.setItem(VOICE_KEY, voiceURI);
      } else {
        localStorage.removeItem(VOICE_KEY);
      }
    } catch {
      // No storage, the choice only lasts for this visit.
    }
    previewVoice(voiceURI);
  }

  /** Speak the sample sentence in the given voice. */
  function previewVoice(voiceURI: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(SAMPLE_TEXT);
    if (voiceURI) {
      const voice = voices.find((v) => v.voiceURI === voiceURI);
      if (voice) utterance.voice = voice;
    }
    utterance.onend = () => setPreviewing(false);
    utterance.onerror = () => setPreviewing(false);
    setPreviewing(true);
    window.speechSynthesis.speak(utterance);
  }

  function stopPreview() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setPreviewing(false);
  }

  if (!supported) {
    return (
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold">AI voice</h2>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          This browser has no built-in voices to pick from.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-semibold">AI voice</h2>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        The voice mie uses when it reads a reply aloud and ElevenLabs is
        not set up. Pick one from your browser&apos;s voices, and you
        will hear a short sample in it right away.
      </p>
      <div className="mt-3">
        <select
          value={selected}
          onChange={(e) => pick(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-sky-500 dark:border-zinc-700"
        >
          <option value="">Default voice</option>
          {voices.map((voice) => (
            <option key={voice.voiceURI} value={voice.voiceURI}>
              {voice.name} ({voice.lang})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() =>
            previewing ? stopPreview() : previewVoice(selected)
          }
          className="mt-2 rounded-full border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {previewing ? "Stop preview" : "Hear sample"}
        </button>
        {voices.length === 0 && (
          <p className="mt-2 text-xs text-zinc-400">
            Loading voices… if this stays empty, your browser has none
            installed.
          </p>
        )}
      </div>
    </section>
  );
}
