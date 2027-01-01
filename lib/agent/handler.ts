/**
 * Agent handler, the thin orchestrator.
 * Message → intent → guardrail → tool → reply. No business logic here;
 * every step lives in its own file.
 */
import { parseIntent } from "./intents";
import { checkSpendingLimit } from "./guardrails";
import {
  swapTool,
  buyTopupTool,
  scheduleTool,
  checkBalanceTool,
  sendSolTool,
  withdrawTool,
} from "./tools";
import { getRaydiumQuote } from "../raydium";
import { setSpendingLimit } from "../queries";
import { askGemini } from "../gemini";
import { SYSTEM_PROMPT, FALLBACK_REPLY } from "./prompts";
import type { ToolResult } from "../types";

export interface ChatInput {
  message: string;
  walletAddress: string | null;
}

/**
 * Optional LLM polish: when a Gemini key is set, the tool reply is
 * rewritten in mie's voice. Without a key the tool reply is returned as-is,
 * so the demo works with no API key at all. NoahAI keys are accepted in env
 * but the Noah endpoint is not wired yet, that is a post-hackathon step.
 */
async function maybeRefineWithLlm(
  toolReply: string,
  userMessage: string
): Promise<string> {
  const prompt =
    SYSTEM_PROMPT +
    `\n\nThe user said: "${userMessage}".\n` +
    `The factual answer to give is: "${toolReply}".\n` +
    `Rewrite it briefly in your own voice, keeping every number and fact exactly the same.`;
  const refined = await askGemini(prompt);
  return refined || toolReply;
}

/**
 * General chat: greetings, the time, and questions that match no tool.
 * Answers with the same Gemini path as the reply polish, with the
 * current time and the wallet state in context, so "hi" gets a real
 * greeting and "what time is it" gets the time instead of the canned
 * "I can help you buy..." reply. Without a Gemini key, or if the
 * call fails, the canned reply stands, so the demo still works.
 */
async function answerGeneralWithLlm(
  userMessage: string,
  walletAddress: string | null
): Promise<string> {
  const now = new Date().toLocaleString("en-NG", {
    timeZone: "Africa/Lagos",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const walletLine = walletAddress
    ? `The user has a wallet connected (${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}).`
    : "The user has no wallet connected.";
  const prompt =
    SYSTEM_PROMPT +
    `\n\nContext: the current date and time is ${now} (West Africa Time). ${walletLine}\n\n` +
    `The user said: "${userMessage}". Answer briefly in your own voice.`;
  const answer = await askGemini(prompt);
  return answer || FALLBACK_REPLY;
}

export async function handleMessage(input: ChatInput): Promise<ToolResult> {
  const intent = parseIntent(input.message);
  let result: ToolResult;
  // The general-chat reply already comes from the LLM, so it skips the
  // polish pass below. Tool replies still get polished.
  let skipRefine = false;

  switch (intent.kind) {
    case "swap": {
      // Price the swap first so the guardrail can check the real USD value.
      // Without a wallet, the quote itself is the answer, no guardrail needed.
      const priced = await swapTool({
        walletAddress: null,
        amountSol: intent.amountSol,
      });
      if (!input.walletAddress) {
        result = priced;
        break;
      }
      const outUsdc = (priced.data?.outUsdc as number | undefined) ?? 0;
      const guard = await checkSpendingLimit(input.walletAddress, outUsdc);
      if (!guard.allowed) {
        result = { ok: false, reply: guard.reason };
        break;
      }
      result = await swapTool({
        walletAddress: input.walletAddress,
        amountSol: intent.amountSol,
      });
      break;
    }
    case "send": {
      if (!input.walletAddress) {
        result = {
          ok: false,
          reply:
            "Connect your wallet first so I know whose agent wallet to send from.",
        };
        break;
      }
      if (!intent.amountSol || !intent.toAddress) {
        result = {
          ok: false,
          reply:
            "Tell me how much SOL and which address, like: send 0.1 SOL to 3L2A3NYaAX2EGqrTxQ3FbGgWVgunpromviCxpWVWiEeC.",
        };
        break;
      }
      // Price the SOL for the spending-limit guardrail, from the pool.
      let amountUsd: number;
      try {
        const price = await getRaydiumQuote(1);
        amountUsd = intent.amountSol * price.priceUsdcPerSol;
      } catch {
        result = {
          ok: false,
          reply: "I couldn't price the send just now, try again in a moment.",
        };
        break;
      }
      const guard = await checkSpendingLimit(input.walletAddress, amountUsd);
      if (!guard.allowed) {
        result = { ok: false, reply: guard.reason };
        break;
      }
      result = await sendSolTool({
        userWallet: input.walletAddress,
        toAddress: intent.toAddress,
        amountSol: intent.amountSol,
        amountUsd,
      });
      break;
    }
    case "withdraw": {
      if (!input.walletAddress) {
        result = {
          ok: false,
          reply:
            "Connect your wallet first so I know where to send the funds back to.",
        };
        break;
      }
      result = await withdrawTool({
        userWallet: input.walletAddress,
        amountSol: intent.amountSol,
      });
      break;
    }
    case "buy_topup": {
      const totalUsd = intent.item.priceUsd * intent.quantity;
      const guard = await checkSpendingLimit(input.walletAddress, totalUsd);
      if (!guard.allowed) {
        result = { ok: false, reply: guard.reason };
        break;
      }
      result = await buyTopupTool({
        walletAddress: input.walletAddress,
        item: intent.item,
        quantity: intent.quantity,
      });
      break;
    }
    case "schedule": {
      result = await scheduleTool({
        walletAddress: input.walletAddress,
        action: intent.action,
        runAt: intent.runAt,
      });
      break;
    }
    case "check_balance": {
      result = await checkBalanceTool({ walletAddress: input.walletAddress });
      break;
    }
    case "set_limit": {
      if (!input.walletAddress) {
        result = {
          ok: false,
          reply: "Connect your wallet first so I know whose limit to set.",
        };
        break;
      }
      await setSpendingLimit(input.walletAddress, intent.dailyLimitUsd);
      result = {
        ok: true,
        reply: `Daily spending limit set to $${intent.dailyLimitUsd.toFixed(2)}. I won't spend past it.`,
        data: { dailyLimitUsd: intent.dailyLimitUsd },
      };
      break;
    }
    case "unknown":
    default: {
      result = {
        ok: true,
        reply: await answerGeneralWithLlm(input.message, input.walletAddress),
      };
      skipRefine = true;
      break;
    }
  }

  if (result.ok && !skipRefine) {
    result.reply = await maybeRefineWithLlm(result.reply, input.message);
  }
  return result;
}
