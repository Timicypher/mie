/**
 * Raydium CPMM swap on devnet.
 * Jupiter cannot execute on devnet (its program is not deployed there),
 * so swaps run against a real Raydium pool instead. Jupiter stays only
 * for market-price quotes elsewhere, never for swap amounts here.
 *
 * Pool, verified on-chain 30 Dec 2026: FeRts7d5DfXKXq1hGMkeiGEHayDdjsmSyJ41rHVcKo8t,
 * wSOL + Circle devnet USDC, program DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb.
 *
 * Devnet prices are test prices, not market prices. The pool prices SOL
 * near 7 USDC at the time of writing, while the market is near 60 USDC,
 * so the reply must quote the pool amount and say so plainly.
 */
import BN from "bn.js";
import { PublicKey } from "@solana/web3.js";
import {
  Raydium,
  TxVersion,
  CurveCalculator,
  FeeOn,
  type ApiV3PoolInfoStandardItemCpmm,
  type CpmmKeys,
  type CpmmParsedRpcData,
} from "@raydium-io/raydium-sdk-v2";
import {
  DEVNET_RPC_URL,
  SOL_MINT,
  USDC_MINT_DEVNET,
  getConnection,
  LAMPORTS_PER_SOL,
} from "./solana";

/** Raydium CPMM program on devnet (verified on-chain). */
export const RAYDIUM_CPMM_PROGRAM_ID =
  "DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb";

/** Funded wSOL + Circle devnet USDC pool (verified on-chain). */
export const RAYDIUM_SWAP_POOL_ID =
  "FeRts7d5DfXKXq1hGMkeiGEHayDdjsmSyJ41rHVcKo8t";

/** Slippage for the thin devnet pool: 100 bps = 1%. */
export const RAYDIUM_SWAP_SLIPPAGE = 0.01;

/** USDC has 6 decimals. */
const USDC_DECIMALS = 6;

export interface RaydiumQuote {
  /** SOL in, as the user typed it. */
  amountSol: number;
  /** USDC out, human number, from the pool. */
  outUsdc: number;
  /** USDC per SOL at the pool, decimal adjusted. */
  priceUsdcPerSol: number;
  /** Share of value lost to the curve and fees, 0 to 1. */
  priceImpact: number;
}

export interface RaydiumSwapBuild {
  supported: boolean;
  /** Base64 unsigned versioned transaction, the user's wallet signs it. */
  swapTransaction?: string;
  reason?: string;
  quote?: RaydiumQuote;
}

interface PoolData {
  poolInfo: ApiV3PoolInfoStandardItemCpmm;
  poolKeys: CpmmKeys;
  rpcData: CpmmParsedRpcData;
}

// The pool is fetched twice for one swap (quote for the guardrail, then
// build), so keep it for a few seconds. The quote and the build then use
// the same pool state, and the reply stays fast on a slow public RPC.
let cachedPool: { at: number; data: PoolData } | null = null;
const POOL_CACHE_MS = 20_000;

function loadRaydium(owner?: PublicKey): Promise<Raydium> {
  return Raydium.load({
    connection: getConnection(),
    cluster: "devnet",
    owner,
  });
}

async function getPool(raydium: Raydium): Promise<PoolData> {
  const now = Date.now();
  if (cachedPool && now - cachedPool.at < POOL_CACHE_MS) return cachedPool.data;
  const { poolInfo, poolKeys, rpcData } =
    await raydium.cpmm.getPoolInfoFromRpc(RAYDIUM_SWAP_POOL_ID);
  if (rpcData.programId.toBase58() !== RAYDIUM_CPMM_PROGRAM_ID) {
    throw new Error("Raydium pool is not owned by the devnet CPMM program.");
  }
  const data = { poolInfo, poolKeys, rpcData };
  cachedPool = { at: now, data };
  return data;
}

/**
 * Quote a SOL to USDC swap from the pool itself, using the curve
 * calculator with the pool's own fee rates. Never uses Jupiter.
 * Input is always wSOL (mintA), output is Circle devnet USDC (mintB).
 */
function quoteFromPool(rpcData: CpmmParsedRpcData, amountSol: number): {
  swapResult: ReturnType<typeof CurveCalculator.swapBaseInput>;
  quote: RaydiumQuote;
} {
  if (rpcData.mintA.toBase58() !== SOL_MINT.toBase58()) {
    throw new Error("Raydium pool does not start with wSOL.");
  }
  if (rpcData.mintB.toBase58() !== USDC_MINT_DEVNET.toBase58()) {
    throw new Error("Raydium pool does not end with Circle devnet USDC.");
  }
  // getPoolInfoFromRpc fetches the config, but the type leaves it
  // optional, so fail loudly instead of reading a missing fee table.
  const config = rpcData.configInfo;
  if (!config) {
    throw new Error("Raydium pool config is missing, try again.");
  }
  const amountIn = new BN(Math.floor(amountSol * LAMPORTS_PER_SOL));
  if (amountIn.lten(0)) throw new Error("Swap amount must be above zero.");
  // Input is the base mint (mintA), output is the quote mint (mintB).
  const isBaseIn = true;
  const isCreatorFeeOnInput =
    rpcData.feeOn === FeeOn.BothToken ||
    (rpcData.feeOn === FeeOn.OnlyTokenA && isBaseIn) ||
    (rpcData.feeOn === FeeOn.OnlyTokenB && !isBaseIn);
  const creatorFeeRate = rpcData.enableCreatorFee
    ? config.creatorFeeRate
    : new BN(0);
  const swapResult = CurveCalculator.swapBaseInput(
    amountIn,
    rpcData.baseReserve,
    rpcData.quoteReserve,
    config.tradeFeeRate,
    creatorFeeRate,
    config.protocolFeeRate,
    config.fundFeeRate,
    isCreatorFeeOnInput
  );
  const outUsdc =
    Number(swapResult.outputAmount.toString()) / 10 ** USDC_DECIMALS;
  const priceUsdcPerSol =
    Number(swapResult.outputAmount.toString()) /
    10 ** USDC_DECIMALS /
    amountSol;
  const poolPrice = rpcData.poolPrice.toNumber();
  const priceImpact =
    poolPrice > 0
      ? Math.max(0, (poolPrice - priceUsdcPerSol) / poolPrice)
      : 0;
  return {
    swapResult,
    quote: { amountSol, outUsdc, priceUsdcPerSol, priceImpact },
  };
}

/** Pool quote for `amountSol` SOL, no wallet needed. */
export async function getRaydiumQuote(amountSol: number): Promise<RaydiumQuote> {
  const raydium = await loadRaydium();
  const { rpcData } = await getPool(raydium);
  return quoteFromPool(rpcData, amountSol).quote;
}

/**
 * Quote and build the unsigned swap transaction for `userPublicKey`.
 * The SDK wraps the user's SOL into a temporary wSOL account, swaps,
 * and closes it, so the user only signs once in their wallet.
 */
export async function buildRaydiumSwap(
  amountSol: number,
  userPublicKey: PublicKey
): Promise<RaydiumSwapBuild> {
  const raydium = await loadRaydium(userPublicKey);
  const { poolInfo, poolKeys, rpcData } = await getPool(raydium);
  const { swapResult, quote } = quoteFromPool(rpcData, amountSol);
  if (swapResult.outputAmount.lten(0)) {
    return {
      supported: false,
      quote,
      reason: "The pool quote came back empty, so there is nothing to swap.",
    };
  }
  const built = await raydium.cpmm.swap({
    poolInfo,
    poolKeys,
    baseIn: true,
    swapResult: {
      inputAmount: swapResult.inputAmount,
      outputAmount: swapResult.outputAmount,
    },
    inputAmount: new BN(Math.floor(amountSol * LAMPORTS_PER_SOL)),
    slippage: RAYDIUM_SWAP_SLIPPAGE,
    config: { associatedOnly: true },
    txVersion: TxVersion.V0,
  });
  const swapTransaction = Buffer.from(
    built.transaction.serialize()
  ).toString("base64");
  return { supported: true, swapTransaction, quote };
}

/** Devnet RPC in use, for debugging. */
export function raydiumRpcUrl(): string {
  return DEVNET_RPC_URL;
}
