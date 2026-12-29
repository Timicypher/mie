/**
 * Database queries for orders, escrows, scheduled jobs and spending limits.
 * This is the only place that talks to Supabase tables (or the demo fallback).
 *
 * Fallback: when Supabase env vars are not set, everything runs against
 * in-memory Maps so the demo still works end to end. That fallback is
 * clearly marked and must not be used in production, data is lost on
 * restart and there is no auth.
 */
import { createServerSupabase, isSupabaseConfigured } from "./supabase";
import type {
  EscrowRecord,
  Order,
  ScheduledJob,
  SpendingLimit,
} from "./types";

// ---------------------------------------------------------------------------
// Demo in-memory fallback (used only when Supabase is not configured)
// ---------------------------------------------------------------------------
const memory = {
  orders: new Map<string, Order>(),
  escrows: new Map<string, EscrowRecord>(),
  jobs: new Map<string, ScheduledJob>(),
  limits: new Map<string, SpendingLimit>(),
};

function id(): string {
  return `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function toOrder(row: Record<string, unknown>): Order {
  return {
    id: String(row.id),
    walletAddress: String(row.wallet_address),
    itemId: String(row.item_id),
    itemName: String(row.item_name),
    amountUsd: Number(row.amount_usd),
    quantity: Number(row.quantity ?? 1),
    status: row.status as Order["status"],
    escrowAddress: (row.escrow_address as string | null) ?? null,
    createdAt: String(row.created_at),
  };
}

function toJob(row: Record<string, unknown>): ScheduledJob {
  return {
    id: String(row.id),
    walletAddress: String(row.wallet_address),
    action: String(row.action),
    runAt: String(row.run_at),
    status: row.status as ScheduledJob["status"],
    createdAt: String(row.created_at),
  };
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
/** Record a wallet as a user on sign-in. No-op when Supabase is not set. */
export async function upsertUser(walletAddress: string): Promise<void> {
  const db = createServerSupabase();
  if (!db) return;
  const { error } = await db
    .from("users")
    .upsert(
      { wallet_address: walletAddress },
      { onConflict: "wallet_address" }
    );
  if (error) throw new Error(`upsertUser failed: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
export async function createOrder(input: {
  walletAddress: string;
  itemId: string;
  itemName: string;
  amountUsd: number;
  quantity?: number;
}): Promise<Order> {
  const db = createServerSupabase();
  if (!db) {
    const order: Order = {
      id: id(),
      walletAddress: input.walletAddress,
      itemId: input.itemId,
      itemName: input.itemName,
      amountUsd: input.amountUsd,
      quantity: input.quantity ?? 1,
      status: "created",
      escrowAddress: null,
      createdAt: nowIso(),
    };
    memory.orders.set(order.id, order);
    return order;
  }
  const { data, error } = await db
    .from("orders")
    .insert({
      wallet_address: input.walletAddress,
      item_id: input.itemId,
      item_name: input.itemName,
      amount_usd: input.amountUsd,
      quantity: input.quantity ?? 1,
      status: "created",
    })
    .select()
    .single();
  if (error) throw new Error(`createOrder failed: ${error.message}`);
  return toOrder(data as Record<string, unknown>);
}

export async function listOrders(walletAddress: string): Promise<Order[]> {
  const db = createServerSupabase();
  if (!db) {
    return [...memory.orders.values()]
      .filter((o) => o.walletAddress === walletAddress)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const { data, error } = await db
    .from("orders")
    .select("*")
    .eq("wallet_address", walletAddress)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`listOrders failed: ${error.message}`);
  return (data as Record<string, unknown>[]).map(toOrder);
}

export async function updateOrderStatus(
  orderId: string,
  status: Order["status"],
  escrowAddress?: string
): Promise<void> {
  const db = createServerSupabase();
  if (!db) {
    const order = memory.orders.get(orderId);
    if (order) {
      order.status = status;
      if (escrowAddress) order.escrowAddress = escrowAddress;
    }
    return;
  }
  const patch: Record<string, unknown> = { status };
  if (escrowAddress) patch.escrow_address = escrowAddress;
  const { error } = await db.from("orders").update(patch).eq("id", orderId);
  if (error) throw new Error(`updateOrderStatus failed: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Escrows
// ---------------------------------------------------------------------------
export async function createEscrowRecord(input: {
  orderId: string;
  escrowAddress: string;
  buyer: string;
  seller: string;
  amountUsd: number;
  expiry: string;
}): Promise<EscrowRecord> {
  const db = createServerSupabase();
  if (!db) {
    const record: EscrowRecord = {
      id: id(),
      orderId: input.orderId,
      escrowAddress: input.escrowAddress,
      buyer: input.buyer,
      seller: input.seller,
      amountUsd: input.amountUsd,
      status: "pending",
      expiry: input.expiry,
      createdAt: nowIso(),
    };
    memory.escrows.set(record.id, record);
    return record;
  }
  const { data, error } = await db
    .from("escrows")
    .insert({
      order_id: input.orderId,
      escrow_address: input.escrowAddress,
      buyer: input.buyer,
      seller: input.seller,
      amount_usd: input.amountUsd,
      status: "pending",
      expiry: input.expiry,
    })
    .select()
    .single();
  if (error) throw new Error(`createEscrowRecord failed: ${error.message}`);
  const row = data as Record<string, unknown>;
  return {
    id: String(row.id),
    orderId: String(row.order_id),
    escrowAddress: String(row.escrow_address),
    buyer: String(row.buyer),
    seller: String(row.seller),
    amountUsd: Number(row.amount_usd),
    status: row.status as EscrowRecord["status"],
    expiry: String(row.expiry),
    createdAt: String(row.created_at),
  };
}

// ---------------------------------------------------------------------------
// Scheduled jobs
// ---------------------------------------------------------------------------
export async function createScheduledJob(input: {
  walletAddress: string;
  action: string;
  runAt: string;
}): Promise<ScheduledJob> {
  const db = createServerSupabase();
  if (!db) {
    const job: ScheduledJob = {
      id: id(),
      walletAddress: input.walletAddress,
      action: input.action,
      runAt: input.runAt,
      status: "scheduled",
      createdAt: nowIso(),
    };
    memory.jobs.set(job.id, job);
    return job;
  }
  const { data, error } = await db
    .from("scheduled_jobs")
    .insert({
      wallet_address: input.walletAddress,
      action: input.action,
      run_at: input.runAt,
      status: "scheduled",
    })
    .select()
    .single();
  if (error) throw new Error(`createScheduledJob failed: ${error.message}`);
  return toJob(data as Record<string, unknown>);
}

export async function listScheduledJobs(
  walletAddress: string
): Promise<ScheduledJob[]> {
  const db = createServerSupabase();
  if (!db) {
    return [...memory.jobs.values()]
      .filter((j) => j.walletAddress === walletAddress)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const { data, error } = await db
    .from("scheduled_jobs")
    .select("*")
    .eq("wallet_address", walletAddress)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`listScheduledJobs failed: ${error.message}`);
  return (data as Record<string, unknown>[]).map(toJob);
}

// ---------------------------------------------------------------------------
// Spending limits
// ---------------------------------------------------------------------------
export async function getSpendingLimit(
  walletAddress: string
): Promise<SpendingLimit | null> {
  const db = createServerSupabase();
  if (!db) return memory.limits.get(walletAddress) ?? null;
  const { data, error } = await db
    .from("spending_limits")
    .select("*")
    .eq("wallet_address", walletAddress)
    .single();
  if (error || !data) return null;
  const row = data as Record<string, unknown>;
  return {
    walletAddress: String(row.wallet_address),
    dailyLimitUsd: Number(row.daily_limit_usd),
    updatedAt: String(row.updated_at),
  };
}

export async function setSpendingLimit(
  walletAddress: string,
  dailyLimitUsd: number
): Promise<SpendingLimit> {
  const db = createServerSupabase();
  if (!db) {
    const limit: SpendingLimit = {
      walletAddress,
      dailyLimitUsd,
      updatedAt: nowIso(),
    };
    memory.limits.set(walletAddress, limit);
    return limit;
  }
  const { data, error } = await db
    .from("spending_limits")
    .upsert(
      {
        wallet_address: walletAddress,
        daily_limit_usd: dailyLimitUsd,
        updated_at: nowIso(),
      },
      { onConflict: "wallet_address" }
    )
    .select()
    .single();
  if (error) throw new Error(`setSpendingLimit failed: ${error.message}`);
  const row = data as Record<string, unknown>;
  return {
    walletAddress: String(row.wallet_address),
    dailyLimitUsd: Number(row.daily_limit_usd),
    updatedAt: String(row.updated_at),
  };
}

/** Total USD spent on orders created today (UTC) by this wallet. */
export async function getTodaySpentUsd(
  walletAddress: string
): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const orders = await listOrders(walletAddress);
  return orders
    .filter(
      (o) =>
        new Date(o.createdAt) >= startOfDay &&
        o.status !== "cancelled" &&
        o.status !== "refunded"
    )
    .reduce((sum, o) => sum + o.amountUsd * o.quantity, 0);
}

export function usingSupabase(): boolean {
  return isSupabaseConfigured();
}
