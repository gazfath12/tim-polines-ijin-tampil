import { supabase } from "../config/supabase.js";
import type { MitigationGuideRow } from "./evacuation.types.js";
import type {
  EvacuationEventRow,
  EvacuationRepository,
  EvacuationSessionRow,
  EvacuationUserContact,
  ResolveSessionInput,
  RescueFeedUserRow,
} from "./evacuation.types.js";
import type { StageCode } from "../utils/stages.js";

const SESSIONS_TABLE = "evacuation_sessions";
const EVENTS_TABLE = "disaster_events";
const USERS_TABLE = "users";
const GUIDES_TABLE = "mitigation_guides";

const SESSION_COLUMNS = [
  "id",
  "user_id",
  "disaster_event_id",
  "phase",
  "safety_status",
  "assigned_timer_seconds",
  "timer_expires_at",
  "grace_expires_at",
  "latitude",
  "longitude",
  "regency_snapshot",
  "volunteer_dispatched",
  "confirmed_safe_at",
  "created_at",
].join(", ");

const EVENT_COLUMNS = [
  "id",
  "title",
  "category",
  "stage_code",
  "hazard_radius_km",
  "latitude",
  "longitude",
  "province_name",
  "regency_name",
  "official_published_at",
  "synced_at",
  "is_demo",
].join(", ");

const USER_CONTACT_COLUMNS = ["id", "full_name", "emergency_contact_phone"].join(
  ", ",
);

const RESCUE_USER_COLUMNS = [
  "id",
  "full_name",
  "emergency_contact_phone",
  "gender",
  "birth_date",
  "phone_number",
  "nik_encrypted",
].join(", ");

export const supabaseEvacuationRepository: EvacuationRepository = {
  async findActiveSession(userId: string): Promise<EvacuationSessionRow | null> {
    const { data, error } = await supabase
      .from(SESSIONS_TABLE)
      .select(SESSION_COLUMNS)
      .eq("user_id", userId)
      .in("safety_status", ["PENDING", "UNCONFIRMED_NEED_RESCUE"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`evacuation_sessions active lookup failed: ${error.message}`);
    }
    return (data as unknown as EvacuationSessionRow | null) ?? null;
  },

  async findSessionForUser(
    sessionId: string,
    userId: string,
  ): Promise<EvacuationSessionRow | null> {
    const { data, error } = await supabase
      .from(SESSIONS_TABLE)
      .select(SESSION_COLUMNS)
      .eq("id", sessionId)
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      throw new Error(`evacuation_sessions owner lookup failed: ${error.message}`);
    }
    return (data as unknown as EvacuationSessionRow | null) ?? null;
  },

  async findEventById(eventId: string): Promise<EvacuationEventRow | null> {
    const { data, error } = await supabase
      .from(EVENTS_TABLE)
      .select(EVENT_COLUMNS)
      .eq("id", eventId)
      .maybeSingle();

    if (error) {
      throw new Error(`disaster_events lookup failed: ${error.message}`);
    }
    return (data as unknown as EvacuationEventRow | null) ?? null;
  },

  async findUserContact(userId: string): Promise<EvacuationUserContact | null> {
    const { data, error } = await supabase
      .from(USERS_TABLE)
      .select(USER_CONTACT_COLUMNS)
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      throw new Error(`users contact lookup failed: ${error.message}`);
    }
    return (data as unknown as EvacuationUserContact | null) ?? null;
  },

  async findGuide(stageCode: StageCode): Promise<MitigationGuideRow | null> {
    const { data, error } = await supabase
      .from(GUIDES_TABLE)
      .select("stage_code, category, title, steps, source")
      .eq("stage_code", stageCode)
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`mitigation_guides lookup failed: ${error.message}`);
    }
    return (data as unknown as MitigationGuideRow | null) ?? null;
  },

  async resolveSession(
    input: ResolveSessionInput,
  ): Promise<EvacuationSessionRow | null> {
    const { data, error } = await supabase
      .from(SESSIONS_TABLE)
      .update({
        safety_status: input.safetyStatus,
        phase: "RESOLVED",
        latitude: input.latitude,
        longitude: input.longitude,
        confirmed_safe_at: input.confirmedSafeAt.toISOString(),
      })
      .eq("id", input.sessionId)
      .eq("user_id", input.userId)
      .in("safety_status", ["PENDING", "UNCONFIRMED_NEED_RESCUE"])
      .select(SESSION_COLUMNS)
      .maybeSingle();

    if (error) {
      throw new Error(`evacuation_sessions resolve failed: ${error.message}`);
    }
    return (data as unknown as EvacuationSessionRow | null) ?? null;
  },

  async listSessionsForRescueFeed(): Promise<EvacuationSessionRow[]> {
    const { data, error } = await supabase
      .from(SESSIONS_TABLE)
      .select(SESSION_COLUMNS)
      .in("safety_status", ["UNCONFIRMED_NEED_RESCUE", "SAFE_AT_SHELTER"])
      .order("grace_expires_at", { ascending: true })
      .limit(200);

    if (error) {
      throw new Error(`evacuation_sessions rescue feed failed: ${error.message}`);
    }
    return (data ?? []) as unknown as EvacuationSessionRow[];
  },

  async findUsersByIds(userIds: string[]): Promise<RescueFeedUserRow[]> {
    if (userIds.length === 0) {
      return [];
    }
    const { data, error } = await supabase
      .from(USERS_TABLE)
      .select(RESCUE_USER_COLUMNS)
      .in("id", userIds);

    if (error) {
      throw new Error(`users rescue feed lookup failed: ${error.message}`);
    }
    return (data ?? []) as unknown as RescueFeedUserRow[];
  },

  async findEventsByIds(eventIds: string[]): Promise<EvacuationEventRow[]> {
    if (eventIds.length === 0) {
      return [];
    }
    const { data, error } = await supabase
      .from(EVENTS_TABLE)
      .select(EVENT_COLUMNS)
      .in("id", eventIds);

    if (error) {
      throw new Error(`disaster_events rescue feed lookup failed: ${error.message}`);
    }
    return (data ?? []) as unknown as EvacuationEventRow[];
  },
};
