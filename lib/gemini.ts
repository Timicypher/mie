/**
 * Gemini helper, the agent's only LLM call.
 * Uses the Google Gemini REST API directly, no SDK, no new packages.
 * Key and model come from env: GEMINI_API_KEY, and GEMINI_MODEL which
 * defaults to gemini-3.5-flash-lite, the free-tier Flash model (no card
 * needed, key from Google AI Studio). gemini-2.5-flash was retired for
 * new users on 31 Dec 2026: the API returns 404 "no longer available
 * to new users" and names gemini-3.5-flash-lite as the replacement.
 *
 * Key format: new keys from AI Studio start with AQ. (auth keys, since
 * 28 May 2026), not the old AIza standard keys. AQ. keys work on the
 * native endpoint with the x-goog-api-key header, which is how this
 * helper sends the key. The key was re-saved on Vercel 31 Dec 2026.
 */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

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
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Gemini API error:", res.status, errText.slice(0, 200));
      return null;
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim();
    return text || null;
  } catch (e) {
    console.error(
      "Gemini fetch failed:",
      e instanceof Error ? e.message : String(e)
    );
    return null;
  }
}
