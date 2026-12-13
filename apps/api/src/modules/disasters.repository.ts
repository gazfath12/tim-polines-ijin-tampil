import { supabase } from "../config/supabase.js";
import type {
  DisasterEventRow,
  DisastersRepository,
  ShelterRow,
} from "./disasters.types.js";

const EVENTS_TABLE = "disaster_events";
const SHELTERS_TABLE = "evacuation_shelters";
const EARTHQUAKE_WINDOW_MS = 24 * 60 * 60 * 1000;

const EVENT_COLUMNS = [
  "id",
  "magma_external_id",
  "category",
  "title",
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

const SHELTER_COLUMNS = [
  "id",
  "name",
  "province_name",
  "regency_name",
  "latitude",
  "longitude",
  "capacity",
].join(", ");

function earthquakeCutoff(now: Date): string {
  return new Date(now.getTime() - EARTHQUAKE_WINDOW_MS).toISOString();
}

export const supabaseDisastersRepository: DisastersRepository = {
  async listHomeVolcanoes(): Promise<DisasterEventRow[]> {
    const { data, error } = await supabase
      .from(EVENTS_TABLE)
      .select(EVENT_COLUMNS)
      .eq("category", "VOLCANO")
      .neq("stage_code", "STAGE_3")
      .order("stage_code", { ascending: false })
      .order("synced_at", { ascending: false })
      .limit(5);

    if (error) {
      throw new Error(`disaster_events volcano listing failed: ${error.message}`);
    }
    return (data ?? []) as unknown as DisasterEventRow[];
  },

  async listHomeEarthquakes(now: Date): Promise<DisasterEventRow[]> {
    const { data, error } = await supabase
      .from(EVENTS_TABLE)
      .select(EVENT_COLUMNS)
      .eq("category", "EARTHQUAKE")
      .gte("synced_at", earthquakeCutoff(now))
      .order("synced_at", { ascending: false })
      .limit(5);

    if (error) {
      throw new Error(`disaster_events earthquake listing failed: ${error.message}`);
    }
    return (data ?? []) as unknown as DisasterEventRow[];
  },

  async listMapVolcanoes(): Promise<DisasterEventRow[]> {
    const { data, error } = await supabase
      .from(EVENTS_TABLE)
      .select(EVENT_COLUMNS)
      .eq("category", "VOLCANO")
      .order("stage_code", { ascending: false })
      .order("synced_at", { ascending: false })
      .limit(100);

    if (error) {
      throw new Error(`disaster_events volcano map listing failed: ${error.message}`);
    }
    return (data ?? []) as unknown as DisasterEventRow[];
  },

  async listMapEarthquakes(now: Date): Promise<DisasterEventRow[]> {
    const { data, error } = await supabase
      .from(EVENTS_TABLE)
      .select(EVENT_COLUMNS)
      .eq("category", "EARTHQUAKE")
      .gte("synced_at", earthquakeCutoff(now))
      .order("synced_at", { ascending: false })
      .limit(50);

    if (error) {
      throw new Error(`disaster_events earthquake map listing failed: ${error.message}`);
    }
    return (data ?? []) as unknown as DisasterEventRow[];
  },

  async findEventById(id: string): Promise<DisasterEventRow | null> {
    const { data, error } = await supabase
      .from(EVENTS_TABLE)
      .select(EVENT_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`disaster_events lookup by id failed: ${error.message}`);
    }
    return (data as unknown as DisasterEventRow | null) ?? null;
  },

  async listActiveShelters(): Promise<ShelterRow[]> {
    const { data, error } = await supabase
      .from(SHELTERS_TABLE)
      .select(SHELTER_COLUMNS)
      .eq("is_active", true)
      .order("name", { ascending: true })
      .limit(100);

    if (error) {
      throw new Error(`evacuation_shelters listing failed: ${error.message}`);
    }
    return (data ?? []) as unknown as ShelterRow[];
  },
};
