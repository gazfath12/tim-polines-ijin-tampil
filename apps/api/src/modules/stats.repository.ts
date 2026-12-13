import { supabase } from "../config/supabase.js";
import type { SafeCountResult, StatsRepository } from "./stats.types.js";

const SESSIONS_TABLE = "evacuation_sessions";
const SAFE_STATUSES = ["SAFE_EVACUATED", "SAFE_AT_SHELTER"];

export const supabaseStatsRepository: StatsRepository = {
  async countSafeByRegency(regency: string): Promise<SafeCountResult> {
    const { count, error } = await supabase
      .from(SESSIONS_TABLE)
      .select("id", { count: "exact", head: true })
      .eq("regency_snapshot", regency)
      .in("safety_status", SAFE_STATUSES);

    if (error) {
      throw new Error(`safe-count query failed: ${error.message}`);
    }

    const { data, error: latestError } = await supabase
      .from(SESSIONS_TABLE)
      .select("confirmed_safe_at")
      .eq("regency_snapshot", regency)
      .in("safety_status", SAFE_STATUSES)
      .not("confirmed_safe_at", "is", null)
      .order("confirmed_safe_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestError) {
      throw new Error(`safe-count latest query failed: ${latestError.message}`);
    }

    return {
      safeCount: count ?? 0,
      updatedAt: (data as { confirmed_safe_at: string } | null)
        ?.confirmed_safe_at ?? null,
    };
  },
};
