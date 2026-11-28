/**
 * POST /api/chat — thin route handler.
 * Parses the body, hands it to the agent, returns the reply.
 * All logic lives in lib/agent/.
 */
import { handleMessage } from "@/lib/agent/handler";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      message?: unknown;
      walletAddress?: unknown;
    };
    const message = typeof body.message === "string" ? body.message : "";
    const walletAddress =
      typeof body.walletAddress === "string" ? body.walletAddress : null;
    if (!message.trim()) {
      return Response.json({ error: "Message is empty." }, { status: 400 });
    }
    const result = await handleMessage({ message, walletAddress });
    return Response.json(result);
  } catch (error) {
    return Response.json(
      { error: `Chat failed: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}
