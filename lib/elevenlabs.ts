/**
 * ElevenLabs voice — text-to-speech and speech-to-text only.
 * No agent logic, no UI. The chat route calls `speak()` to voice replies.
 *
 * Docs: https://elevenlabs.io/docs
 * Requires ELEVENLABS_API_KEY. Without it every function throws a clear
 * error instead of silently failing — the UI then hides the voice button.
 */
const ELEVENLABS_API = "https://api.elevenlabs.io/v1";

/** Default voice: a warm, steady narrator. Override per call if needed. */
export const DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM"; // "Rachel"

function requireApiKey(): string {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    throw new Error(
      "ELEVENLABS_API_KEY is not set. Add it to .env.local to enable voice."
    );
  }
  return key;
}

export function isElevenLabsConfigured(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY);
}

/**
 * Text → speech audio (MP3 bytes). The caller streams these to the browser.
 */
export async function speak(
  text: string,
  voiceId: string = DEFAULT_VOICE_ID
): Promise<ArrayBuffer> {
  const apiKey = requireApiKey();
  const res = await fetch(
    `${ELEVENLABS_API}/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_turbo_v2_5",
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`ElevenLabs TTS failed: ${res.status} ${res.statusText}`);
  }
  return res.arrayBuffer();
}

/**
 * Speech → text. `audio` is a recorded blob (webm/mp3/wav).
 * Returns the transcript, or an empty string if nothing was heard.
 */
export async function transcribe(audio: Blob): Promise<string> {
  const apiKey = requireApiKey();
  const form = new FormData();
  form.append("file", audio, "voice.webm");
  form.append("model_id", "scribe_v1");
  const res = await fetch(`${ELEVENLABS_API}/speech-to-text`, {
    method: "POST",
    headers: { "xi-api-key": apiKey },
    body: form,
  });
  if (!res.ok) {
    throw new Error(`ElevenLabs STT failed: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as { text?: string };
  return data.text ?? "";
}
