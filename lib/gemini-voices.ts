/**
 * Gemini's prebuilt voices. Client-safe, no key, no fetch, so the
 * Settings picker can import it directly. The server TTS helper in
 * lib/gemini-tts.ts imports the same list, so the two never drift.
 */

/** The 30 prebuilt Gemini voices, with Google's one-word tag each. */
export const GEMINI_VOICES: { name: string; tag: string }[] = [
  { name: "Zephyr", tag: "Bright" },
  { name: "Puck", tag: "Upbeat" },
  { name: "Charon", tag: "Informative" },
  { name: "Kore", tag: "Firm" },
  { name: "Fenrir", tag: "Excitable" },
  { name: "Leda", tag: "Youthful" },
  { name: "Orus", tag: "Firm" },
  { name: "Aoede", tag: "Breezy" },
  { name: "Callirrhoe", tag: "Easy-going" },
  { name: "Autonoe", tag: "Bright" },
  { name: "Enceladus", tag: "Breathy" },
  { name: "Iapetus", tag: "Clear" },
  { name: "Umbriel", tag: "Easy-going" },
  { name: "Algieba", tag: "Smooth" },
  { name: "Despina", tag: "Smooth" },
  { name: "Erinome", tag: "Clear" },
  { name: "Algenib", tag: "Gravelly" },
  { name: "Rasalgethi", tag: "Informative" },
  { name: "Laomedeia", tag: "Upbeat" },
  { name: "Achernar", tag: "Soft" },
  { name: "Alnilam", tag: "Firm" },
  { name: "Schedar", tag: "Even" },
  { name: "Gacrux", tag: "Mature" },
  { name: "Pulcherrima", tag: "Forward" },
  { name: "Achird", tag: "Friendly" },
  { name: "Zubenelgenubi", tag: "Casual" },
  { name: "Vindemiatrix", tag: "Gentle" },
  { name: "Sadachbia", tag: "Lively" },
  { name: "Sadaltager", tag: "Knowledgeable" },
  { name: "Sulafat", tag: "Warm" },
];

/** The default voice, the one Gemini itself uses as its TTS default. */
export const DEFAULT_GEMINI_VOICE = "Kore";

/** True when the name is one of the 30 prebuilt Gemini voices. */
export function isGeminiVoice(name: string): boolean {
  return GEMINI_VOICES.some((v) => v.name === name);
}
