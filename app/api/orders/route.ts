/**
 * /api/orders, thin route handlers.
 * GET ?wallet=… → list orders. POST → create an order via the buy tool.
 */
import { listOrders } from "@/lib/queries";
import { buyTopupTool } from "@/lib/agent/tools";
import { findCatalogItem } from "@/lib/catalog";
import { checkSpendingLimit } from "@/lib/agent/guardrails";
import { requireWalletSession } from "@/lib/auth";

export async function GET(request: Request) {
  const wallet = new URL(request.url).searchParams.get("wallet");
  if (!wallet) {
    return Response.json({ error: "Missing ?wallet= address." }, { status: 400 });
  }
  const authError = requireWalletSession(request, wallet);
  if (authError) return authError;
  try {
    const orders = await listOrders(wallet);
    return Response.json({ orders });
  } catch (error) {
    return Response.json(
      { error: `Could not list orders: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      walletAddress?: unknown;
      itemId?: unknown;
      quantity?: unknown;
    };
    const walletAddress =
      typeof body.walletAddress === "string" ? body.walletAddress : null;
    const item =
      typeof body.itemId === "string"
        ? findCatalogItem(body.itemId)
        : undefined;
    const quantity =
      typeof body.quantity === "number" && body.quantity > 0
        ? Math.floor(body.quantity)
        : 1;
    if (!item) {
      return Response.json({ error: "Unknown catalog item." }, { status: 400 });
    }
    // A wallet may only buy through a signed-in session. Without a
    // wallet at all, the tool below refuses with "Connect your wallet first."
    if (walletAddress) {
      const authError = requireWalletSession(request, walletAddress);
      if (authError) return authError;
    }
    const guard = await checkSpendingLimit(
      walletAddress,
      item.priceUsd * quantity
    );
    if (!guard.allowed) {
      return Response.json({ error: guard.reason }, { status: 403 });
    }
    const result = await buyTopupTool({ walletAddress, item, quantity });
    return Response.json(result, { status: result.ok ? 200 : 400 });
  } catch (error) {
    return Response.json(
      { error: `Order failed: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}
