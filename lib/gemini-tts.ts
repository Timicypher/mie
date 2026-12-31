/**
 * Gemini text-to-speech, the voice mie speaks with.
 * Uses the same GEMINI_API_KEY as the chat brain, no new key.
 * Model comes from GEMINI_TTS_MODEL, default gemini-3.8-flash-lite-tts,
 * the fast, cost-efficient TTS model built for voice agents.
 * gemini-3.8-flash-tts is the flagship if you want studio-grade
 * fidelity instead. Both went GA 22 Sep 2026.
 *
 * The native API returns raw 16-bit PCM at 24 kHz (audio/l16), not a
 * WAV file, so speakWithGemini wraps the bytes in a WAV header before
 * returning them, and the browser can play the result directly.
 * If Google ever returns a WAV already, it is passed through.
 */
import {
  DEFAULT_GEMINI_VOICE,
  isGeminiVoice,
} from "@/lib/gemini-voices";

const DEFAULT_TTS_MODEL = "gemini-3.8-flash-lite-tts";

export function isGeminiTtsConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

/** Wrap raw 16-bit mono PCM in a WAV header. */
function pcmToWav(pcm: Buffer, sampleRate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24); // sample rate
  header.writeUInt32LE(sampleRate * 2, 28); // byte rate
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

/** Copy a Buffer into a plain ArrayBuffer, so Response accepts it. */
function toArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(
    buf.byteOffset,
    buf.byteOffset + buf.byteLength
  ) as ArrayBuffer;
}

/**
 * Text → spoken audio, as a WAV. Returns null when the key is missing
 * or the call fails, so the caller can fall back (the browser voice).
 * Never logs the key.
 */
export async function speakWithGemini(
  text: string,
  voiceName: string = DEFAULT_GEMINI_VOICE
): Promise<{ audio: ArrayBuffer; contentType: string } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.GEMINI_TTS_MODEL || DEFAULT_TTS_MODEL;
  const voice = isGeminiVoice(voiceName) ? voiceName : DEFAULT_GEMINI_VOICE;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
            },
          },
        }),
      }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Gemini TTS error:", res.status, errText.slice(0, 200));
      return null;
    }
    const data = (await res.json()) as {
      candidates?: {
        content?: {
          parts?: { inlineData?: { mimeType?: string; data?: string } }[];
        };
      }[];
    };
    const inlineData = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inlineData?.data) {
      console.error("Gemini TTS error: no audio in the reply");
      return null;
    }
    const bytes = Buffer.from(inlineData.data, "base64");
    const mimeType = inlineData.mimeType ?? "";
    if (
      mimeType.startsWith("audio/wav") ||
      mimeType.startsWith("audio/x-wav")
    ) {
      return { audio: toArrayBuffer(bytes), contentType: "audio/wav" };
    }
    // Raw PCM (audio/l16, 16-bit, mono). The sample rate rides in the
    // mime type, e.g. "audio/l16;rate=24000", default 24 kHz.
    const rateMatch = /rate=(\d+)/.exec(mimeType);
    const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
    return {
      audio: toArrayBuffer(pcmToWav(bytes, sampleRate)),
      contentType: "audio/wav",
    };
  } catch (e) {
    console.error(
      "Gemini TTS fetch failed:",
      e instanceof Error ? e.message : String(e)
    );
    return null;
  }
}
