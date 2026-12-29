-- Mie — Supabase schema
-- Run in the Supabase SQL editor (or `supabase db push`).
-- Tables mirror lib/types.ts. The app works without Supabase too (it falls
-- back to an in-memory store), but real persistence needs this schema.

-- ---------------------------------------------------------------------------
-- users: one row per wallet that has used Mie.
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  wallet_address text primary key,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- spending_limits: daily USD cap per wallet. Default is $20 (see
-- lib/agent/guardrails.ts) when no row exists.
-- ---------------------------------------------------------------------------
create table if not exists public.spending_limits (
  wallet_address text primary key references public.users (wallet_address),
  daily_limit_usd numeric not null default 20,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- orders: top-up / gift-card purchases.
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  wallet_address text not null,
  item_id text not null,
  item_name text not null,
  amount_usd numeric not null,
  quantity int not null default 1,
  status text not null default 'created',
  escrow_address text,
  created_at timestamptz not null default now()
);
create index if not exists orders_wallet_idx on public.orders (wallet_address);

-- ---------------------------------------------------------------------------
-- escrows: one row per on-chain escrow, linked to its order.
-- ---------------------------------------------------------------------------
create table if not exists public.escrows (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id),
  escrow_address text not null,
  buyer text not null,
  seller text not null,
  amount_usd numeric not null,
  status text not null default 'pending',
  expiry timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists escrows_order_idx on public.escrows (order_id);

-- ---------------------------------------------------------------------------
-- scheduled_jobs: actions the keeper runs at a set time.
-- ---------------------------------------------------------------------------
create table if not exists public.scheduled_jobs (
  id uuid primary key default gen_random_uuid(),
  wallet_address text not null,
  action text not null,
  run_at timestamptz not null,
  status text not null default 'scheduled',
  created_at timestamptz not null default now()
);
create index if not exists jobs_wallet_idx on public.scheduled_jobs (wallet_address);

-- ---------------------------------------------------------------------------
-- Row-level security.
-- LOCKED DOWN (step 2, wallet sign-in): the anon key can read and write
-- nothing directly. Only the server talks to these tables, using the
-- service-role key, which bypasses RLS. The server only acts for the
-- wallet that signed in, checked in lib/auth.ts on every API route.
-- ---------------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.spending_limits enable row level security;
alter table public.orders enable row level security;
alter table public.escrows enable row level security;
alter table public.scheduled_jobs enable row level security;

drop policy if exists "demo: all access" on public.users;
drop policy if exists "demo: all access" on public.spending_limits;
drop policy if exists "demo: all access" on public.orders;
drop policy if exists "demo: all access" on public.escrows;
drop policy if exists "demo: all access" on public.scheduled_jobs;

create policy "server only" on public.users for all using (false) with check (false);
create policy "server only" on public.spending_limits for all using (false) with check (false);
create policy "server only" on public.orders for all using (false) with check (false);
create policy "server only" on public.escrows for all using (false) with check (false);
create policy "server only" on public.scheduled_jobs for all using (false) with check (false);
