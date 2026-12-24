/**
 * x402 micropayments on Solana — payment-requirement building and
 * verification only.
 *
 * x402 (https://www.x402.org) is the HTTP 402 "payment required" protocol:
 * a server answers with what a resource costs, the client pays, then retries
 * with a payment signature header. Gumi uses it for the paid data calls the
 * agent makes (live price lookups, supplier calls) — tiny USDC amounts that
 * only make sense because Solana fees are fractions of a cent.
 *
 * This file builds the requirement payload and verifies a payment landed
 * on-chain. It does not move money by itself.
 */
import { Connection, PublicKey } from "@solana/web3.js";
import { USDC_MINT_DEVNET } from "./solana";

export interface X402PaymentRequirements {
  /** x402 protocol version. */
  x402Version: 2;
  /** Price in USDC (human units). */
  amount: string;
  /** Who gets paid. */
  payTo: string;
  /** Asset mint (devnet USDC here). */
  asset: string;
  /** What the payment buys, for the receipt. */
  description: string;
  /** Network identifier (CAIP-2). */
  network: "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1";
  /** Maximum seconds the quoted requirements stay valid. */
  maxTimeoutSeconds: number;
}

/** Build the payment requirements a server would return with HTTP 402. */
export function buildPaymentRequirements(input: {
  amountUsdc: number;
  payTo: string;
  description: string;
}): X402PaymentRequirements {
  return {
    x402Version: 2,
    amount: input.amountUsdc.toFixed(6),
    payTo: input.payTo,
    asset: USDC_MINT_DEVNET.toBase58(),
    description: input.description,
    network: "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1",
    maxTimeoutSeconds: 300,
  };
}

/** The header a paying client attaches when retrying the request. */
export function buildPaymentHeader(signature: string): string {
  // x402 v2 uses the PAYMENT-SIGNATURE header; the value is the base58
  // Solana transaction signature that settled the payment.
  return signature;
}

/**
 * Verify a payment signature actually landed and succeeded on devnet.
 * Returns true only when the transaction exists and has no error.
 */
export async function verifyPaymentSignature(
  connection: Connection,
  signature: string
): Promise<boolean> {
  try {
    const statuses = await connection.getSignatureStatuses([signature], {
      searchTransactionHistory: true,
    });
    const status = statuses.value[0];
    return Boolean(status && status.err === null);
  } catch {
    return false;
  }
}

/** Placeholder payee for demo price lookups — replace with the real payee. */
export function demoPayee(): PublicKey {
  return new PublicKey("7Ap6YmfH4ARzPF6LnrWEtM28buBWLPmF8KRtyjSyK3eP");
}
