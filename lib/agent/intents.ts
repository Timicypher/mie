/**
 * Message → intent parsing. Pure functions, no I/O, no side effects.
 * The LLM is optional in this skeleton; this router is what actually
 * decides what the agent does, so the demo works with no API key at all.
 */
import { matchCatalogItem } from "../catalog";
import type { CatalogItem } from "../catalog";

export type Intent =
  | { kind: "swap"; amountSol: number }
  | { kind: "buy_topup"; item: CatalogItem; quantity: number }
  | { kind: "schedule"; action: string; runAt: Date }
  | { kind: "check_balance" }
  | { kind: "set_limit"; dailyLimitUsd: number }
  | { kind: "send"; amountSol: number | null; toAddress: string | null }
  | { kind: "withdraw"; amountSol: number | null }
  | { kind: "unknown"; text: string };

function extractSolAmount(text: string): number | null {
  const match = text.match(/(\d+(?:\.\d+)?)\s*sol\b/);
  return match ? Number(match[1]) : null;
}

function extractTime(text: string): Date | null {
  // "at 6pm", "at 18:00", "at 6:30 pm", today, or tomorrow if past.
  const match = text.match(
    /at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i
  );
  if (!match) return null;
  let hour = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;
  const runAt = new Date();
  runAt.setHours(hour, minutes, 0, 0);
  if (runAt.getTime() <= Date.now()) {
    runAt.setDate(runAt.getDate() + 1); // already past today → tomorrow
  }
  return runAt;
}

export function parseIntent(message: string): Intent {
  const text = message.trim();
  const lower = text.toLowerCase();

  // Spending limit: "set my limit to $20" / "limit 50"
  const limitMatch = lower.match(/limit[^0-9]*\$?(\d+(?:\.\d+)?)/);
  if (lower.includes("limit") && limitMatch) {
    return { kind: "set_limit", dailyLimitUsd: Number(limitMatch[1]) };
  }

  // Send: "send 0.1 SOL to 3L2A..."
  if (lower.includes("send") && lower.includes("sol")) {
    const amountSol = extractSolAmount(lower);
    const toMatch = text.match(/to\s+([1-9A-HJ-NP-Za-km-z]{32,44})/);
    return {
      kind: "send",
      amountSol,
      toAddress: toMatch ? toMatch[1] : null,
    };
  }

  // Withdraw: "withdraw my agent funds", "withdraw 0.2 SOL"
  if (lower.includes("withdraw")) {
    return { kind: "withdraw", amountSol: extractSolAmount(lower) };
  }

  // Balance: "balance", "how much do I have"
  if (
    lower.includes("balance") ||
    lower.includes("how much") ||
    lower.includes("what do i have")
  ) {
    return { kind: "check_balance" };
  }

  // Schedule: "mint this NFT at 6pm", "buy 80 CP at 6pm", "swap at 18:00"
  const runAt = extractTime(lower);
  if (
    runAt &&
    (lower.includes("schedule") ||
      lower.includes(" at ") ||
      lower.startsWith("mint") ||
      lower.startsWith("remind"))
  ) {
    const action = text.replace(/at\s+\d{1,2}(?::\d{2})?\s*(am|pm)?/i, "").trim();
    return { kind: "schedule", action: action || text, runAt };
  }

  // Swap: "convert 0.5 SOL to USDC", "swap 1 SOL"
  if (
    (lower.includes("convert") || lower.includes("swap")) &&
    lower.includes("sol")
  ) {
    const amountSol = extractSolAmount(lower) ?? 0.1;
    return { kind: "swap", amountSol };
  }

  // Buy top-up: "buy me 80 CP", "get a $10 steam card", "buy 100 diamonds"
  if (
    lower.includes("buy") ||
    lower.includes("get ") ||
    lower.includes("top up") ||
    lower.includes("topup")
  ) {
    const item = matchCatalogItem(lower);
    if (item) {
      const qtyMatch = lower.match(/(\d+)\s*x\b/);
      return {
        kind: "buy_topup",
        item,
        quantity: qtyMatch ? Number(qtyMatch[1]) : 1,
      };
    }
  }

  return { kind: "unknown", text };
}
