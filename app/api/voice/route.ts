/**
 * POST /api/voice, text-to-speech for the agent's replies.
 * ElevenLabs first when its key is set, otherwise Gemini TTS with the
 * same key as the chat brain. Without either, it returns 500 and the
 * chat falls back to the browser's built-in voice.
 * Body: { text, voice? } where voice is a Gemini prebuilt voice name
 * (Kore, Puck, ...). Returns audio, MP3 from ElevenLabs, WAV from Gemini.
 */
import { speak, isElevenLabsConfigured } from "@/lib/elevenlabs";
import {
  speakWithGemini,
  isGeminiTtsConfigured,
} from "@/lib/gemini-tts";
import { DEFAULT_GEMINI_VOICE } from "@/lib/gemini-voices";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: unknown; voice?: unknown };
    const text = typeof body.text === "string" ? body.text : "";
    if (!text.trim()) {
      return Response.json({ error: "Missing text." }, { status: 400 });
    }
    const voice =
      typeof body.voice === "string" ? body.voice : DEFAULT_GEMINI_VOICE;
    if (isElevenLabsConfigured()) {
      const audio = await speak(text.slice(0, 1000));
      return new Response(audio, {
        headers: { "Content-Type": "audio/mpeg" },
      });
    }
    if (isGeminiTtsConfigured()) {
      const result = await speakWithGemini(text.slice(0, 1000), voice);
      if (result) {
        return new Response(result.audio, {
          headers: { "Content-Type": result.contentType },
        });
      }
    }
    return Response.json(
      { error: "Voice failed: no voice service is configured." },
      { status: 500 }
    );
  } catch (error) {
    return Response.json(
      { error: `Voice failed: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}
