/**
 * Supabase client setup only, no queries live here.
 * Queries live in lib/queries.ts.
 *
 * All credentials come from env vars. No secret is ever hard-coded.
 * If the env vars are missing, `isSupabaseConfigured()` is false and the
 * query layer falls back to an in-memory store (demo only).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/** Browser client (anon key, RLS applies). */
export function createBrowserSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
  );
}

/**
 * Server client for API routes. Prefers the service-role key when set,
 * otherwise the anon key.
 *
 * SUPABASE_SERVICE_ROLE_KEY must be the legacy JWT service_role key from
 * Supabase Settings, API, not the newer sb_secret_ key. The server uses
 * it for upserts, and Supabase rejects any other value with
 * "Invalid API key", which breaks sign-in at upsertUser. The first paste
 * on 30 Dec 2026 saved a wrong value and was deleted and re-saved.
 */
export function createServerSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    key as string
  );
}
