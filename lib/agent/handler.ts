/**
 * Agent handler — the thin orchestrator.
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
} from "./tools";
import { setSpendingLimit } from "../queries";
import { SYSTEM_PROMPT, FALLBACK_REPLY } from "./prompts";
import type { ToolResult } from "../types";

export interface ChatInput {
  message: string;
  walletAddress: string | null;
}

/**
 * Optional LLM polish: when an OpenAI key is set, the tool reply is
 * rewritten in Gumi's voice. Without a key the tool reply is returned as-is,
 * so the demo works with no API key at all. NoahAI keys are accepted in env
 * but the Noah endpoint is not wired yet — that is a post-hackathon step.
 */
async function maybeRefineWithLlm(
  toolReply: string,
  userMessage: string
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return toolReply;
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content:
              `The user said: "${userMessage}".\n` +
              `The factual answer to give is: "${toolReply}".\n` +
              `Rewrite it briefly in your own voice, keeping every number and fact exactly the same.`,
          },
        ],
        max_tokens: 200,
      }),
    });
    if (!res.ok) return toolReply;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const refined = data.choices?.[0]?.message?.content?.trim();
    return refined || toolReply;
  } catch {
    return toolReply;
  }
}

export async function handleMessage(input: ChatInput): Promise<ToolResult> {
  const intent = parseIntent(input.message);
  let result: ToolResult;

  switch (intent.kind) {
    case "swap": {
      // Price the swap first so the guardrail can check the real USD value.
      // Without a wallet, the quote itself is the answer — no guardrail needed.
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
      result = { ok: true, reply: FALLBACK_REPLY };
      break;
    }
  }

  if (result.ok) {
    result.reply = await maybeRefineWithLlm(result.reply, input.message);
  }
  return result;
}
