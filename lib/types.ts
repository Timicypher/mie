/**
 * Shared domain types for Gumi.
 * Kept in one small file so lib/, components/ and routes all import from here
 * instead of defining their own copies.
 */

export type OrderStatus =
  | "created"
  | "escrow_funded"
  | "delivered"
  | "completed"
  | "refunded"
  | "cancelled";

export interface Order {
  id: string;
  walletAddress: string;
  itemId: string;
  itemName: string;
  amountUsd: number;
  quantity: number;
  status: OrderStatus;
  escrowAddress?: string | null;
  createdAt: string;
}

export type EscrowStatus = "funded" | "released" | "refunded" | "pending";

export interface EscrowRecord {
  id: string;
  orderId: string;
  escrowAddress: string;
  buyer: string;
  seller: string;
  amountUsd: number;
  status: EscrowStatus;
  expiry: string;
  createdAt: string;
}

export type JobStatus = "scheduled" | "executed" | "cancelled" | "failed";

export interface ScheduledJob {
  id: string;
  walletAddress: string;
  action: string;
  runAt: string;
  status: JobStatus;
  createdAt: string;
}

export interface SpendingLimit {
  walletAddress: string;
  dailyLimitUsd: number;
  updatedAt: string;
}

export interface ToolResult {
  ok: boolean;
  /** Text the agent shows the user. */
  reply: string;
  /** Machine-readable payload for the UI (order, quote, tx, ...). */
  data?: Record<string, unknown>;
}
