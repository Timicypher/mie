/**
 * GET /api/auth/nonce?wallet=...
 * Issues a one-time sign-in message for the wallet to sign.
 * The message is only valid for 10 minutes.
 */
import { PublicKey } from "@solana/web3.js";
import { issueNonce } from "@/lib/auth";

export async function GET(request: Request) {
  const wallet = new URL(request.url).searchParams.get("wallet");
  if (!wallet) {
    return Response.json({ error: "Missing ?wallet= address." }, { status: 400 });
  }
  try {
    // Throws on an invalid address, so a bad wallet never gets a nonce.
    new PublicKey(wallet);
    const { nonce, message } = issueNonce(wallet);
    return Response.json({ nonce, message });
  } catch (error) {
    return Response.json(
      {
        error: `Could not issue a sign-in message: ${(error as Error).message}`,
      },
      { status: 500 }
    );
  }
}
