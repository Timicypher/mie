/**
 * Spending-limit guardrails — the safety layer of the agent.
 * Every money action passes through here before any tool runs.
 * No swaps, no escrow calls, no purchases live in this file.
 */
import {
  getSpendingLimit,
  getTodaySpentUsd,
} from "../queries";

/** Default daily limit (USD) for wallets that never set one. */
export const DEFAULT_DAILY_LIMIT_USD = 20;

export interface GuardrailCheck {
  allowed: boolean;
  /** Short human reason, used verbatim in the agent's reply when refused. */
  reason: string;
  spentTodayUsd: number;
  dailyLimitUsd: number;
}

export async function getDailyLimitUsd(
  walletAddress: string
): Promise<number> {
  const saved = await getSpendingLimit(walletAddress);
  return saved?.dailyLimitUsd ?? DEFAULT_DAILY_LIMIT_USD;
}

/**
 * Refuses any single action that would push today's spend over the limit.
 * A wallet with no connected address gets a "connect your wallet" refusal
 * instead of a silent pass.
 */
export async function checkSpendingLimit(
  walletAddress: string | null,
  amountUsd: number
): Promise<GuardrailCheck> {
  if (!walletAddress) {
    return {
      allowed: false,
      reason: "Connect your wallet first so I know whose limit to check.",
      spentTodayUsd: 0,
      dailyLimitUsd: DEFAULT_DAILY_LIMIT_USD,
    };
  }
  const dailyLimitUsd = await getDailyLimitUsd(walletAddress);
  const spentTodayUsd = await getTodaySpentUsd(walletAddress);
  if (spentTodayUsd + amountUsd > dailyLimitUsd) {
    return {
      allowed: false,
      reason:
        `That would cost $${(spentTodayUsd + amountUsd).toFixed(2)} today, ` +
        `but your daily limit is $${dailyLimitUsd.toFixed(2)} ` +
        `(you've spent $${spentTodayUsd.toFixed(2)} already). ` +
        `Raise your limit or pick something smaller.`,
      spentTodayUsd,
      dailyLimitUsd,
    };
  }
  return {
    allowed: true,
    reason: "",
    spentTodayUsd,
    dailyLimitUsd,
  };
}
