/**
 * /api/limits, thin route handlers for the daily spending limit.
 * GET ?wallet=… → current limit. POST → set it.
 */
import { getSpendingLimit, setSpendingLimit } from "@/lib/queries";
import { DEFAULT_DAILY_LIMIT_USD } from "@/lib/agent/guardrails";
import { requireWalletSession } from "@/lib/auth";

export async function GET(request: Request) {
  const wallet = new URL(request.url).searchParams.get("wallet");
  if (!wallet) {
    return Response.json({ error: "Missing ?wallet= address." }, { status: 400 });
  }
  const authError = requireWalletSession(request, wallet);
  if (authError) return authError;
  const saved = await getSpendingLimit(wallet);
  return Response.json({
    dailyLimitUsd: saved?.dailyLimitUsd ?? DEFAULT_DAILY_LIMIT_USD,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      walletAddress?: unknown;
      dailyLimitUsd?: unknown;
    };
    const walletAddress =
      typeof body.walletAddress === "string" ? body.walletAddress : "";
    const dailyLimitUsd =
      typeof body.dailyLimitUsd === "number" ? body.dailyLimitUsd : NaN;
    if (!walletAddress || !Number.isFinite(dailyLimitUsd) || dailyLimitUsd <= 0) {
      return Response.json(
        { error: "walletAddress and a dailyLimitUsd above 0 are required." },
        { status: 400 }
      );
    }
    const authError = requireWalletSession(request, walletAddress);
    if (authError) return authError;
    const limit = await setSpendingLimit(walletAddress, dailyLimitUsd);
    return Response.json({ dailyLimitUsd: limit.dailyLimitUsd });
  } catch (error) {
    return Response.json(
      { error: `Could not save limit: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}
