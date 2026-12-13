import { createSupabase } from "./supabase.js";
import type { Env } from "./types.js";

/**
 * Server-side Dead-Man's Switch. Flips PENDING sessions past grace_expires_at
 * to UNCONFIRMED_NEED_RESCUE via an atomic RPC (FOR UPDATE SKIP LOCKED).
 */
export async function sweepExpiredEvacuations(env: Env): Promise<number | null> {
  const supabase = createSupabase(env);
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.rpc("process_expired_evacuations");
  if (error) {
    throw new Error(`process_expired_evacuations failed: ${error.message}`);
  }

  if (typeof data === "number") {
    return data;
  }
  if (Array.isArray(data)) {
    return data.length;
  }
  return null;
}
