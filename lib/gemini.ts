/**
 * Gemini helper, the agent's only LLM call.
 * Uses the Google Gemini REST API directly, no SDK, no new packages.
 * Key and model come from env: GEMINI_API_KEY, and GEMINI_MODEL which
 * defaults to gemini-2.5-flash, the free-tier Flash model (no card
 * needed, key from Google AI Studio). Returns the reply text, or null
 * when the key is missing or anything fails, so callers can fall back
 * to their canned reply.
 */
const DEFAULT_MODEL = "gemini-2.5-flash";

export async function askGemini(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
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
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 300 },
        }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim();
    return text || null;
  } catch {
    return null;
  }
}
