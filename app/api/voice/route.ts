/**
 * POST /api/voice — thin route handler for ElevenLabs text-to-speech.
 * Returns MP3 audio for the agent's reply.
 */
import { speak } from "@/lib/elevenlabs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: unknown };
    const text = typeof body.text === "string" ? body.text : "";
    if (!text.trim()) {
      return Response.json({ error: "Missing text." }, { status: 400 });
    }
    const audio = await speak(text.slice(0, 1000));
    return new Response(audio, {
      headers: { "Content-Type": "audio/mpeg" },
    });
  } catch (error) {
    return Response.json(
      { error: `Voice failed: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}
