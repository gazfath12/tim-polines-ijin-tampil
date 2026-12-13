import { supabase } from "../config/supabase.js";
import type {
  DemoEventInput,
  DemoEventRow,
  DemoRepository,
  DemoResetResponse,
  DemoSessionInput,
  DemoSessionResetInput,
  DemoSessionRow,
} from "./demo.types.js";

const EVENTS_TABLE = "disaster_events";
const SESSIONS_TABLE = "evacuation_sessions";

const EVENT_COLUMNS = [
  "id",
  "magma_external_id",
  "title",
  "category",
  "stage_code",
  "magnitude",
  "tsunami_potential",
  "hazard_radius_km",
  "latitude",
  "longitude",
  "province_name",
  "regency_name",
  "simplified_tts_script",
  "official_published_at",
  "synced_at",
  "is_demo",
].join(", ");

const SESSION_COLUMNS = [
  "id",
  "disaster_event_id",
  "phase",
  "safety_status",
  "assigned_timer_seconds",
  "timer_expires_at",
  "grace_expires_at",
].join(", ");

export const supabaseDemoRepository: DemoRepository = {
  async upsertEvent(input: DemoEventInput): Promise<DemoEventRow> {
    const { data, error } = await supabase
      .from(EVENTS_TABLE)
      .upsert(
        {
          magma_external_id: input.magmaExternalId,
          title: input.title,
          category: input.category,
          previous_level: input.previousLevel,
          current_level: input.currentLevel,
          stage_code: input.stageCode,
          magnitude: input.magnitude,
          tsunami_potential: input.tsunamiPotential,
          hazard_radius_km: input.hazardRadiusKm,
          latitude: input.latitude,
          longitude: input.longitude,
          province_name: input.provinceName,
          regency_name: input.regencyName,
          simplified_tts_script: input.ttsScript,
          official_published_at: input.publishedAt.toISOString(),
          synced_at: input.publishedAt.toISOString(),
          is_demo: true,
        },
        { onConflict: "magma_external_id" },
      )
      .select(EVENT_COLUMNS)
      .single();

    if (error) {
      throw new Error(`demo disaster_events upsert failed: ${error.message}`);
    }
    return data as unknown as DemoEventRow;
  },

  async findLatestSession(
    userId: string,
    disasterEventId: string,
  ): Promise<DemoSessionRow | null> {
    const { data, error } = await supabase
      .from(SESSIONS_TABLE)
      .select(SESSION_COLUMNS)
      .eq("user_id", userId)
      .eq("disaster_event_id", disasterEventId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`demo session lookup failed: ${error.message}`);
    }
    return (data as unknown as DemoSessionRow | null) ?? null;
  },

  async resetSession(input: DemoSessionResetInput): Promise<DemoSessionRow> {
    const { data, error } = await supabase
      .from(SESSIONS_TABLE)
      .update({
        phase: "PHASE_1_EVAC",
        safety_status: "PENDING",
        assigned_timer_seconds: input.timerSeconds,
        timer_expires_at: input.timerExpiresAt.toISOString(),
        grace_expires_at: input.graceExpiresAt.toISOString(),
        latitude: input.latitude,
        longitude: input.longitude,
        volunteer_dispatched: false,
        confirmed_safe_at: null,
      })
      .eq("id", input.sessionId)
      .select(SESSION_COLUMNS)
      .single();

    if (error) {
      throw new Error(`demo session reset failed: ${error.message}`);
    }
    return data as unknown as DemoSessionRow;
  },

  async createSession(input: DemoSessionInput): Promise<DemoSessionRow> {
    const { data, error } = await supabase
      .from(SESSIONS_TABLE)
      .insert({
        user_id: input.userId,
        disaster_event_id: input.disasterEventId,
        phase: "PHASE_1_EVAC",
        safety_status: "PENDING",
        assigned_timer_seconds: input.timerSeconds,
        timer_expires_at: input.timerExpiresAt.toISOString(),
        grace_expires_at: input.graceExpiresAt.toISOString(),
        latitude: input.latitude,
        longitude: input.longitude,
        regency_snapshot: input.regencySnapshot,
        volunteer_dispatched: false,
      })
      .select(SESSION_COLUMNS)
      .single();

    if (error) {
      throw new Error(`demo session insert failed: ${error.message}`);
    }
    return data as unknown as DemoSessionRow;
  },

  async deleteDemoData(): Promise<DemoResetResponse> {
    const { data: events, error: eventsError } = await supabase
      .from(EVENTS_TABLE)
      .select("id")
      .eq("is_demo", true);

    if (eventsError) {
      throw new Error(`demo event lookup failed: ${eventsError.message}`);
    }

    const eventIds = (events ?? []).map((event) => event.id as string);
    let deletedSessions = 0;

    if (eventIds.length > 0) {
      const { data: sessions, error: sessionsError } = await supabase
        .from(SESSIONS_TABLE)
        .delete()
        .in("disaster_event_id", eventIds)
        .select("id");

      if (sessionsError) {
        throw new Error(`demo session cleanup failed: ${sessionsError.message}`);
      }
      deletedSessions = (sessions ?? []).length;
    }

    const { data: deletedEvents, error: deleteError } = await supabase
      .from(EVENTS_TABLE)
      .delete()
      .eq("is_demo", true)
      .select("id");

    if (deleteError) {
      throw new Error(`demo event cleanup failed: ${deleteError.message}`);
    }

    return {
      deleted_events: (deletedEvents ?? []).length,
      deleted_sessions: deletedSessions,
    };
  },
};
