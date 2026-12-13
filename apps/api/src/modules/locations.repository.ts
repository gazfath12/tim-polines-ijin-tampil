import { supabase } from "../config/supabase.js";
import type {
  ActiveSessionRef,
  LocationInput,
  LocationsRepository,
  NewSessionInput,
  SessionLocationInput,
  SessionRef,
  UserBirthDate,
} from "./locations.types.js";

const USERS_TABLE = "users";
const LOCATIONS_TABLE = "user_locations";
const SESSIONS_TABLE = "evacuation_sessions";

export const supabaseLocationsRepository: LocationsRepository = {
  async findUserBirthDate(userId: string): Promise<UserBirthDate | null> {
    const { data, error } = await supabase
      .from(USERS_TABLE)
      .select("id, birth_date")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      throw new Error(`users lookup by id failed: ${error.message}`);
    }
    return (data as UserBirthDate | null) ?? null;
  },

  async insertLocation(input: LocationInput): Promise<void> {
    const { error } = await supabase.from(LOCATIONS_TABLE).insert({
      user_id: input.userId,
      latitude: input.latitude,
      longitude: input.longitude,
      province_name: input.provinceName,
      regency_name: input.regencyName,
    });

    if (error) {
      throw new Error(`user_locations insert failed: ${error.message}`);
    }
  },

  async findActiveSession(
    userId: string,
    disasterEventId: string,
    now: Date,
  ): Promise<ActiveSessionRef | null> {
    const { data, error } = await supabase
      .from(SESSIONS_TABLE)
      .select(
        "id, phase, safety_status, assigned_timer_seconds, timer_expires_at, grace_expires_at",
      )
      .eq("user_id", userId)
      .eq("disaster_event_id", disasterEventId)
      .eq("safety_status", "PENDING")
      .gt("grace_expires_at", now.toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`evacuation_sessions lookup failed: ${error.message}`);
    }
    return (data as ActiveSessionRef | null) ?? null;
  },

  async findLatestSessionForEvent(
    userId: string,
    disasterEventId: string,
  ): Promise<ActiveSessionRef | null> {
    const { data, error } = await supabase
      .from(SESSIONS_TABLE)
      .select(
        "id, phase, safety_status, assigned_timer_seconds, timer_expires_at, grace_expires_at",
      )
      .eq("user_id", userId)
      .eq("disaster_event_id", disasterEventId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(
        `evacuation_sessions latest lookup failed: ${error.message}`,
      );
    }
    return (data as ActiveSessionRef | null) ?? null;
  },

  async touchSession(
    sessionId: string,
    input: SessionLocationInput,
  ): Promise<void> {
    const { error } = await supabase
      .from(SESSIONS_TABLE)
      .update({
        latitude: input.latitude,
        longitude: input.longitude,
      })
      .eq("id", sessionId);

    if (error) {
      throw new Error(`evacuation_sessions update failed: ${error.message}`);
    }
  },

  async createSession(input: NewSessionInput): Promise<SessionRef> {
    const { data, error } = await supabase
      .from(SESSIONS_TABLE)
      .insert({
        user_id: input.userId,
        disaster_event_id: input.disasterEventId,
        phase: "PHASE_1_EVAC",
        safety_status: "PENDING",
        assigned_timer_seconds: input.assignedTimerSeconds,
        timer_expires_at: input.timerExpiresAt.toISOString(),
        grace_expires_at: input.graceExpiresAt.toISOString(),
        latitude: input.latitude,
        longitude: input.longitude,
        regency_snapshot: input.regencySnapshot,
        volunteer_dispatched: false,
      })
      .select("id")
      .single();

    if (error) {
      throw new Error(`evacuation_sessions insert failed: ${error.message}`);
    }
    return data as SessionRef;
  },
};
