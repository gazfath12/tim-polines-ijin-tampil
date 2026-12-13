import type { StageCode } from "../utils/stages.js";
import type {
  ActiveEvacuationResponse,
  EvacuationSafetyStatus,
  EvacuationSessionPhase,
} from "./evacuation.types.js";
import type { DisasterCategory } from "./disasters.types.js";

export type DemoScenario = "MERAPI_AWAS" | "TSUNAMI";

export interface DemoTriggerInput {
  scenario: DemoScenario;
  latitude?: number;
  longitude?: number;
}

export interface DemoEventRow {
  id: string;
  magma_external_id: string;
  title: string;
  category: DisasterCategory;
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

export interface DemoSessionRow {
  id: string;
  disaster_event_id: string | null;
  phase: EvacuationSessionPhase;
  safety_status: EvacuationSafetyStatus;
  assigned_timer_seconds: number;
  timer_expires_at: string;
  grace_expires_at: string;
}

export interface DemoEventInput {
  magmaExternalId: string;
  title: string;
  category: DisasterCategory;
  previousLevel: string | null;
  currentLevel: string | null;
  stageCode: StageCode;
  magnitude: number | null;
  tsunamiPotential: boolean;
  hazardRadiusKm: number;
  latitude: number;
  longitude: number;
  provinceName: string;
  regencyName: string;
  ttsScript: string;
  publishedAt: Date;
}

export interface DemoSessionInput {
  userId: string;
  disasterEventId: string;
  latitude: number;
  longitude: number;
  regencySnapshot: string;
  timerSeconds: number;
  timerExpiresAt: Date;
  graceExpiresAt: Date;
}

export interface DemoSessionResetInput {
  sessionId: string;
  latitude: number;
  longitude: number;
  timerSeconds: number;
  timerExpiresAt: Date;
  graceExpiresAt: Date;
}

export interface DemoEventSummary {
  id: string;
  title: string;
  category: DisasterCategory;
  stage_code: StageCode;
  hazard_radius_km: number | null;
  coordinates: { latitude: number; longitude: number } | null;
  is_demo: true;
  tts_script: string | null;
}

export interface DemoTriggerResponse {
  simulation: true;
  scenario: DemoScenario;
  event: DemoEventSummary;
  evacuation: ActiveEvacuationResponse;
}

export interface DemoResetResponse {
  deleted_events: number;
  deleted_sessions: number;
}

export interface DemoRepository {
  upsertEvent(input: DemoEventInput): Promise<DemoEventRow>;
  findLatestSession(
    userId: string,
    disasterEventId: string,
  ): Promise<DemoSessionRow | null>;
  resetSession(input: DemoSessionResetInput): Promise<DemoSessionRow>;
  createSession(input: DemoSessionInput): Promise<DemoSessionRow>;
  deleteDemoData(): Promise<DemoResetResponse>;
}
