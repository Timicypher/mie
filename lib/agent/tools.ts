/**
 * Agent tools, one function per thing mie can do.
 * Tools do the work; intents.ts decides which tool runs; guardrails.ts
 * decides whether money tools are allowed to run.
 */
import {
  PublicKey,
  SystemProgram,
  Transaction,
  VersionedTransaction,
  sendAndConfirmTransaction,
  type Keypair,
} from "@solana/web3.js";
import {
  getConnection,
  getSolBalance,
  getUsdcBalance,
  shortenAddress,
  LAMPORTS_PER_SOL,
} from "../solana";
import { getAgentKeypair } from "../agent-wallet";
import {
  getRaydiumQuote,
  buildRaydiumSwap,
  type RaydiumQuote,
} from "../raydium";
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
    // The agent wallet acts on its own when it holds enough SOL, so the
    // user never sees a Sign popup. Any failure here falls through to
    // building the transaction for the user to sign in their wallet.
    try {
      const agent = getAgentKeypair(input.walletAddress);
      const agentConnection = getConnection();
      const agentBalance = await agentConnection.getBalance(agent.publicKey);
      const neededLamports =
        Math.floor(input.amountSol * LAMPORTS_PER_SOL) + 1_000_000;
      if (agentBalance >= neededLamports) {
        const executed = await executeAgentSwap(
          input.walletAddress,
          input.amountSol,
          agent,
          quote
        );
        if (executed) return executed;
      }
    } catch (error) {
      console.error(
        "Agent swap fell back to signing:",
        error instanceof Error ? error.message : String(error)
      );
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

/**
 * Record an agent-executed money action as an order, so the daily
 * spending limit counts it and it shows up in History. The money has
 * already moved by the time this runs, so a bookkeeping failure is
 * logged, never turned into an error reply.
 */
async function recordAgentOrder(input: {
  walletAddress: string;
  itemId: string;
  itemName: string;
  amountUsd: number;
}): Promise<void> {
  try {
    const order = await createOrder({
      walletAddress: input.walletAddress,
      itemId: input.itemId,
      itemName: input.itemName,
      amountUsd: input.amountUsd,
      quantity: 1,
    });
    await updateOrderStatus(order.id, "completed");
  } catch (error) {
    console.error(
      "recordAgentOrder failed:",
      error instanceof Error ? error.message : String(error)
    );
  }
}

/**
 * Run a Raydium swap from the agent wallet, signed on the server.
 * Returns null when nothing went on-chain, so the caller can fall back
 * to the user-signing flow. Once the transaction is sent, it always
 * returns a reply with the signature, never null, so the swap cannot
 * run twice.
 */
async function executeAgentSwap(
  userWallet: string,
  amountSol: number,
  agent: Keypair,
  quote: RaydiumQuote
): Promise<Result | null> {
  try {
    const built = await buildRaydiumSwap(amountSol, agent.publicKey);
    if (!built.supported || !built.swapTransaction) return null;
    const connection = getConnection();
    const tx = VersionedTransaction.deserialize(
      Buffer.from(built.swapTransaction, "base64")
    );
    tx.sign([agent]);
    const signature = await connection.sendRawTransaction(tx.serialize());
    try {
      await connection.confirmTransaction(signature, "confirmed");
    } catch {
      // Sent but the confirmation is uncertain, report the signature
      // and do not fall back, the swap may still land.
      return {
        ok: true,
        reply:
          `Swap sent from your agent wallet: ${amountSol} SOL → about ${quote.outUsdc.toFixed(2)} USDC. ` +
          `Signature: ${signature}. Confirmation is still pending, check the signature on-chain.`,
        data: { quote, outUsdc: quote.outUsdc, signature },
      };
    }
    await recordAgentOrder({
      walletAddress: userWallet,
      itemId: "agent-swap",
      itemName: `Swap ${amountSol} SOL to USDC (agent wallet)`,
      amountUsd: quote.outUsdc,
    });
    return {
      ok: true,
      reply:
        `Swapped from your agent wallet, no signing needed: ${amountSol} SOL → about ${quote.outUsdc.toFixed(2)} USDC ` +
        `(about ${quote.priceUsdcPerSol.toFixed(2)} USDC per SOL, a devnet test price). Signature: ${signature}.`,
      data: { quote, outUsdc: quote.outUsdc, signature },
    };
  } catch (error) {
    console.error(
      "executeAgentSwap failed:",
      error instanceof Error ? error.message : String(error)
    );
    return null;
  }
}

// ---------------------------------------------------------------------------
// send_sol, "send 0.1 SOL to 3L2A..."
// Runs from the agent wallet, signed on the server, no wallet popup.
// The handler already checked the spending limit before calling this.
// ---------------------------------------------------------------------------
export async function sendSolTool(input: {
  userWallet: string;
  toAddress: string;
  amountSol: number;
  amountUsd: number;
}): Promise<Result> {
  let to: PublicKey;
  try {
    to = new PublicKey(input.toAddress);
  } catch {
    return {
      ok: false,
      reply:
        "That address does not look like a Solana wallet address. Check it and try again.",
    };
  }
  if (input.amountSol <= 0) {
    return { ok: false, reply: "The amount has to be above zero." };
  }
  const agent = getAgentKeypair(input.userWallet);
  const connection = getConnection();
  const lamports = Math.floor(input.amountSol * LAMPORTS_PER_SOL);
  const balance = await connection.getBalance(agent.publicKey);
  if (balance < lamports + 5_000) {
    return {
      ok: false,
      reply:
        `The agent wallet holds ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL, not enough to send ${input.amountSol} SOL. ` +
        `Fund it first, its address is in Settings under Agent wallet.`,
    };
  }
  try {
    const tx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: agent.publicKey,
        toPubkey: to,
        lamports,
      })
    );
    const signature = await sendAndConfirmTransaction(connection, tx, [agent]);
    await recordAgentOrder({
      walletAddress: input.userWallet,
      itemId: "agent-send",
      itemName: `Send ${input.amountSol} SOL to ${shortenAddress(to.toBase58())}`,
      amountUsd: input.amountUsd,
    });
    return {
      ok: true,
      reply:
        `Sent ${input.amountSol} SOL to ${shortenAddress(to.toBase58())} from your agent wallet, no signing needed. Signature: ${signature}.`,
      data: { signature, amountSol: input.amountSol, to: to.toBase58() },
    };
  } catch (error) {
    return {
      ok: false,
      reply: `The send did not go through (${(error as Error).message}). Try again.`,
    };
  }
}

// ---------------------------------------------------------------------------
// withdraw, "withdraw my agent funds"
// Sends the agent wallet's SOL back to the user's own wallet. This is a
// refund of the user's own money, so it does not count against the
// spending limit and needs no guardrail.
// ---------------------------------------------------------------------------
export async function withdrawTool(input: {
  userWallet: string;
  amountSol: number | null;
}): Promise<Result> {
  const user = new PublicKey(input.userWallet);
  const agent = getAgentKeypair(input.userWallet);
  const connection = getConnection();
  const balance = await connection.getBalance(agent.publicKey);
  // Leave a little behind for future fees when withdrawing everything.
  const reserveLamports = 10_000;
  let lamports: number;
  if (input.amountSol === null) {
    lamports = balance - reserveLamports;
  } else {
    if (input.amountSol <= 0) {
      return { ok: false, reply: "The amount has to be above zero." };
    }
    lamports = Math.floor(input.amountSol * LAMPORTS_PER_SOL);
  }
  if (lamports <= 0) {
    return {
      ok: false,
      reply: `The agent wallet holds ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL, there is nothing to withdraw.`,
    };
  }
  if (balance < lamports + 5_000) {
    return {
      ok: false,
      reply:
        `The agent wallet holds ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL, not enough to withdraw ${(lamports / LAMPORTS_PER_SOL).toFixed(4)} SOL.`,
    };
  }
  try {
    const tx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: agent.publicKey,
        toPubkey: user,
        lamports,
      })
    );
    const signature = await sendAndConfirmTransaction(connection, tx, [agent]);
    return {
      ok: true,
      reply:
        `Withdrew ${(lamports / LAMPORTS_PER_SOL).toFixed(4)} SOL from your agent wallet back to your wallet. Signature: ${signature}.`,
      data: { signature, amountSol: lamports / LAMPORTS_PER_SOL },
    };
  } catch (error) {
    return {
      ok: false,
      reply: `The withdrawal did not go through (${(error as Error).message}). Try again.`,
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
