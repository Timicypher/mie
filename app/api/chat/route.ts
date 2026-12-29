/**
 * POST /api/chat, thin route handler.
 * Parses the body, hands it to the agent, returns the reply.
 * All logic lives in lib/agent/.
 */
import { handleMessage } from "@/lib/agent/handler";
import { requireWalletSession } from "@/lib/auth";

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
    // A wallet may only act through a signed-in session. Without one,
    // the chat still works, but as an anonymous chat with no wallet.
    if (walletAddress) {
      const authError = requireWalletSession(request, walletAddress);
      if (authError) return authError;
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
