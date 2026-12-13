import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Env } from "./types.js";

/**
 * Server-side Supabase client. The worker uses the service role key, which must
 * only ever exist as a Cloudflare secret.
 */
export function createSupabase(env: Env): SupabaseClient | null {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
