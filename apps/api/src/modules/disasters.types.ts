import type { StageCode } from "../utils/stages.js";

export type DisasterCategory = "VOLCANO" | "EARTHQUAKE";

export interface DisasterEventRow {
  id: string;
  magma_external_id: string;
  category: DisasterCategory;
  title: string;
  stage_code: StageCode;
  magnitude: number | null;
  tsunami_potential: boolean;
  hazard_radius_km: number | null;
  latitude: number | null;
  longitude: number | null;
  province_name: string | null;
  regency_name: string | null;
  simplified_tts_script: string | null;
  official_published_at: string | null;
  synced_at: string;
  is_demo: boolean;
}

export interface ShelterRow {
  id: string;
  name: string;
  province_name: string;
  regency_name: string;
  latitude: number;
  longitude: number;
  capacity: number | null;
}

export interface DisasterCoordinates {
  latitude: number;
  longitude: number;
}

export interface HomescreenDisasterItem {
  id: string;
  title: string;
  region: string;
  stage_code: StageCode;
  status_label: string;
  hazard_radius_km: number | null;
  coordinates: DisasterCoordinates | null;
  simplified_tts_script: string | null;
  is_demo: boolean;
}

export interface HomescreenResponse {
  volcanoes: HomescreenDisasterItem[];
  earthquakes: HomescreenDisasterItem[];
}

export interface MapEventItem extends HomescreenDisasterItem {
  category: DisasterCategory;
  stage_color_hex: string;
  stage_symbol: string;
  magnitude: number | null;
  tsunami_potential: boolean;
  official_published_at: string | null;
  synced_at: string;
}

export interface MapShelterItem {
  id: string;
  name: string;
  province_name: string;
  regency_name: string;
  latitude: number;
  longitude: number;
  capacity: number | null;
  distance_km: number | null;
}

export interface SatelliteLayersResponse {
  focus_event_id: string | null;
  focus: DisasterCoordinates | null;
  events: MapEventItem[];
  evacuation_shelters: MapShelterItem[];
}

export interface TtsResponse {
  id: string;
  title: string;
  category: DisasterCategory;
  stage_code: StageCode;
  tts_script: string;
  official_published_at: string | null;
  synced_at: string;
  is_demo: boolean;
}

export interface SatelliteLayersQuery {
  event_id?: string;
  lat?: number;
  lng?: number;
}

export interface DisastersRepository {
  listHomeVolcanoes(): Promise<DisasterEventRow[]>;
  listHomeEarthquakes(now: Date): Promise<DisasterEventRow[]>;
  listMapVolcanoes(): Promise<DisasterEventRow[]>;
  listMapEarthquakes(now: Date): Promise<DisasterEventRow[]>;
  findEventById(id: string): Promise<DisasterEventRow | null>;
  listActiveShelters(): Promise<ShelterRow[]>;
}
