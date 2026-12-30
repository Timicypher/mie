/**
 * Agent tools, one function per thing mie can do.
 * Tools do the work; intents.ts decides which tool runs; guardrails.ts
 * decides whether money tools are allowed to run.
 */
import { PublicKey } from "@solana/web3.js";
import { getConnection, getSolBalance, getUsdcBalance } from "../solana";
import { getRaydiumQuote, buildRaydiumSwap } from "../raydium";
import {
  deriveEscrowPda,
  isEscrowProgramDeployed,
  buildInitializeEscrowInstruction,
} from "../escrow";
import {
  createOrder,
  createEscrowRecord,
  createScheduledJob,
  updateOrderStatus,
} from "../queries";
import type { ToolResult as Result } from "../types";
import type { CatalogItem } from "../catalog";

/**
 * Demo seller (the mock top-up supplier). Derived from sha256("mie-demo-seller")
 * so it is a valid address that nobody owns. In production the seller is the
 * real supplier's wallet. Override with DEMO_SELLER_WALLET.
 */
export const DEMO_SELLER_ADDRESS =
  process.env.DEMO_SELLER_WALLET ??
  "7Ap6YmfH4ARzPF6LnrWEtM28buBWLPmF8KRtyjSyK3eP";

/** Escrow auto-refund window for demo orders: 30 minutes. */
const ESCROW_EXPIRY_SECONDS = 30 * 60;

// ---------------------------------------------------------------------------
// swap, "convert 0.5 SOL to USDC"
// Runs on the Raydium devnet pool, not Jupiter: Jupiter quotes market
// prices but cannot execute on devnet, while the pool quote is the
// amount the swap really pays. Devnet prices are test prices.
// ---------------------------------------------------------------------------
export async function swapTool(input: {
  walletAddress: string | null;
  amountSol: number;
}): Promise<Result> {
  try {
    const quote = await getRaydiumQuote(input.amountSol);
    const outUsdc = quote.outUsdc;
    if (!input.walletAddress) {
      return {
        ok: true,
        reply:
          `${input.amountSol} SOL is about ${outUsdc.toFixed(2)} USDC in the Raydium devnet pool right now ` +
          `(about ${quote.priceUsdcPerSol.toFixed(2)} USDC per SOL). ` +
          `Devnet prices are test prices, not market prices. ` +
          `Connect your wallet and I'll build the swap for you to sign.`,
        data: { quote, outUsdc },
      };
    }
    const built = await buildRaydiumSwap(
      input.amountSol,
      new PublicKey(input.walletAddress)
    );
    if (!built.supported) {
      return {
        ok: true,
        reply:
          `${input.amountSol} SOL is about ${outUsdc.toFixed(2)} USDC in the Raydium devnet pool right now. ` +
          `${built.reason}`,
        data: { quote, outUsdc, swapSupported: false },
      };
    }
    return {
      ok: true,
      reply:
        `Ready: ${input.amountSol} SOL → about ${outUsdc.toFixed(2)} USDC in the Raydium devnet pool ` +
        `(about ${quote.priceUsdcPerSol.toFixed(2)} USDC per SOL, a devnet test price). ` +
        `Tap Sign swap below to finish it in your wallet.`,
      data: { quote, outUsdc, swapTransaction: built.swapTransaction },
    };
  } catch (error) {
    return {
      ok: false,
      reply: `I couldn't get a swap quote just now (${(error as Error).message}). Try again in a moment.`,
    };
  }
}

// ---------------------------------------------------------------------------
// buy_topup, "buy me 80 CP"
// ---------------------------------------------------------------------------
export async function buyTopupTool(input: {
  walletAddress: string | null;
  item: CatalogItem;
  quantity: number;
}): Promise<Result> {
  if (!input.walletAddress) {
    return {
      ok: false,
      reply:
        `Connect your wallet first. The escrow needs your address to lock the payment.`,
    };
  }
  const totalUsd = input.item.priceUsd * input.quantity;
  const buyer = new PublicKey(input.walletAddress);
  const seller = new PublicKey(DEMO_SELLER_ADDRESS);
  const order = await createOrder({
    walletAddress: input.walletAddress,
    itemId: input.item.id,
    itemName: input.item.name,
    amountUsd: totalUsd,
    quantity: input.quantity,
  });
  const [escrowPda] = await deriveEscrowPda(buyer, order.id);
  const expiry = new Date(Date.now() + ESCROW_EXPIRY_SECONDS * 1000);
  await createEscrowRecord({
    orderId: order.id,
    escrowAddress: escrowPda.toBase58(),
    buyer: input.walletAddress,
    seller: DEMO_SELLER_ADDRESS,
    amountUsd: totalUsd,
    expiry: expiry.toISOString(),
  });
  await updateOrderStatus(order.id, "created", escrowPda.toBase58());

  // If the program is deployed, build the real funding instruction for the
  // wallet to sign. Otherwise say so plainly, no fake transaction.
  let funding: { supported: boolean; reason?: string; instruction?: string } = {
    supported: false,
    reason:
      "The escrow program is not deployed yet, so this order is recorded " +
      "but no on-chain escrow was funded. Deploy it (programs/mie-escrow) " +
      "and set ESCROW_PROGRAM_ID to fund real escrows.",
  };
  if (isEscrowProgramDeployed()) {
    try {
      const connection = getConnection();
      const { instruction } = await buildInitializeEscrowInstruction(
        connection,
        {
          buyer,
          seller,
          orderId: order.id,
          amountUsdc: totalUsd,
          expiry: Math.floor(expiry.getTime() / 1000),
        }
      );
      funding = {
        supported: true,
        instruction: Buffer.from(instruction.data).toString("base64"),
      };
    } catch (error) {
      funding = {
        supported: false,
        reason: `Escrow instruction failed to build: ${(error as Error).message}`,
      };
    }
  }

  return {
    ok: true,
    reply:
      `Order ${order.id.slice(0, 8)}: ${input.quantity} × ${input.item.name} ` +
      `(${input.item.game}) for $${totalUsd.toFixed(2)}. ` +
      `The payment locks in a Solana escrow at ${escrowPda.toBase58().slice(0, 8)}… ` +
      `and releases to the seller only when you confirm delivery, ` +
      `or refunds you automatically after 30 minutes. ${funding.reason ?? "Sign the funding transaction in your wallet to lock it in."}`,
    data: {
      orderId: order.id,
      escrowAddress: escrowPda.toBase58(),
      totalUsd,
      funding,
    },
  };
}

// ---------------------------------------------------------------------------
// schedule, "mint this NFT at 6pm"
// ---------------------------------------------------------------------------
export async function scheduleTool(input: {
  walletAddress: string | null;
  action: string;
  runAt: Date;
}): Promise<Result> {
  if (!input.walletAddress) {
    return {
      ok: false,
      reply: "Connect your wallet first so I know whose schedule this is.",
    };
  }
  const job = await createScheduledJob({
    walletAddress: input.walletAddress,
    action: input.action,
    runAt: input.runAt.toISOString(),
  });
  const when = input.runAt.toLocaleString("en-NG", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
  return {
    ok: true,
    reply:
      `Scheduled: "${input.action}" for ${when}. ` +
      `I'll run it then, inside your spending limit. ` +
      `(Demo note: a keeper executes scheduled jobs, see lib/x402.ts and the README.)`,
    data: { jobId: job.id, runAt: job.runAt },
  };
}

// ---------------------------------------------------------------------------
// check_balance, "what's my balance?"
// ---------------------------------------------------------------------------
export async function checkBalanceTool(input: {
  walletAddress: string | null;
}): Promise<Result> {
  if (!input.walletAddress) {
    return {
      ok: false,
      reply: "Connect your wallet and I'll show your devnet balance.",
    };
  }
  try {
    const connection = getConnection();
    const owner = new PublicKey(input.walletAddress);
    const [sol, usdc] = await Promise.all([
      getSolBalance(connection, owner),
      getUsdcBalance(connection, owner),
    ]);
    return {
      ok: true,
      reply: `Your devnet balance: ${sol.toFixed(4)} SOL and ${usdc.toFixed(2)} USDC.`,
      data: { sol, usdc },
    };
  } catch (error) {
    return {
      ok: false,
      reply: `I couldn't read your balance just now (${(error as Error).message}).`,
    };
  }
}
