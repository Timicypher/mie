/**
 * GET /api/agent-wallet?wallet=<user wallet>, the agent wallet for a
 * signed-in user: its address and its devnet balances, so Settings can
 * show it and the user can fund it. Guarded by the wallet session, so
 * a user only ever sees their own agent wallet.
 */
import { requireWalletSession } from "@/lib/auth";
import { getAgentKeypair } from "@/lib/agent-wallet";
import { getConnection, getSolBalance, getUsdcBalance } from "@/lib/solana";

export async function GET(request: Request) {
  const wallet = new URL(request.url).searchParams.get("wallet") ?? "";
  const denied = requireWalletSession(request, wallet);
  if (denied) return denied;
  try {
    const agent = getAgentKeypair(wallet);
    const connection = getConnection();
    const [sol, usdc] = await Promise.all([
      getSolBalance(connection, agent.publicKey),
      getUsdcBalance(connection, agent.publicKey),
    ]);
    return Response.json({
      agentWallet: agent.publicKey.toBase58(),
      sol,
      usdc,
    });
  } catch (error) {
    return Response.json(
      { error: `Agent wallet failed: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}
