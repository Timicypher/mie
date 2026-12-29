/**
 * POST /api/auth/verify
 * Verifies a signed sign-in message, returns a session token good for
 * 24 hours. The client sends the token as a Bearer header on later calls.
 */
import { verifySignIn } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      walletAddress?: unknown;
      message?: unknown;
      signature?: unknown;
    };
    const walletAddress =
      typeof body.walletAddress === "string" ? body.walletAddress : "";
    const message = typeof body.message === "string" ? body.message : "";
    const signature =
      typeof body.signature === "string" ? body.signature : "";
    if (!walletAddress || !message || !signature) {
      return Response.json(
        { error: "walletAddress, message and signature are required." },
        { status: 400 }
      );
    }
    const token = await verifySignIn({ walletAddress, message, signature });
    return Response.json({ token, walletAddress });
  } catch (error) {
    const message = (error as Error).message;
    // A missing server secret or a database failure is a server problem,
    // not a bad signature, so it gets a 500.
    const isServerError =
      message.includes("SESSION_SECRET") || message.includes("upsertUser");
    return Response.json(
      { error: `Sign-in failed: ${message}` },
      { status: isServerError ? 500 : 401 }
    );
  }
}
