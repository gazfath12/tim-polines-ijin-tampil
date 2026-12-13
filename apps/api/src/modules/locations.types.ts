import type { EvacuationScenario } from "../utils/evacuationMath.js";

export type StageCode =
  | "STAGE_1"
  | "STAGE_2"
  | "STAGE_3"
  | "STAGE_4"
  | "STAGE_5"
  | "STAGE_6"
  | "STAGE_7"
  | "STAGE_8";

export type HazardCategory = "VOLCANO" | "EARTHQUAKE";

export type HazardAction =
  | "MANDATORY_EVACUATION"
  | "CRITICAL_TSUNAMI_ADVISORY"
  | "WARNING"
  | "SELF_PROTECTION"
  | "INFO";

export interface HazardRow {
  disaster_event_id: string;
  title: string;
  category: HazardCategory;
  stage_code: StageCode;
  distance_meters: number | null;
  hazard_radius_km: number | null;
  in_radius: boolean;
  regency_name: string | null;
  province_name: string | null;
  tsunami_potential: boolean;
  is_demo: boolean;
}

export interface HazardAssessment {
  eventId: string;
  title: string;
  category: HazardCategory;
  stageCode: StageCode;
  distanceMeters: number | null;
  hazardRadiusKm: number | null;
  inRadius: boolean;
  regencyName: string | null;
  provinceName: string | null;
  tsunamiPotential: boolean;
  isDemo: boolean;
  action: HazardAction;
  scenario: EvacuationScenario | null;
}

export interface ActiveEvacuation {
  active: true;
  sessionId: string;
  disasterEventId: string;
  title: string;
  stageCode: StageCode;
  phase: "PHASE_1_EVAC" | "PHASE_2_GRACE";
  scenario: EvacuationScenario;
  assignedTimerSeconds: number;
  timerExpiresAt: string;
  graceExpiresAt: string;
  distanceMeters: number | null;
  hazardRadiusKm: number;
  regencyName: string | null;
  isDemo: boolean;
}

export interface InactiveEvacuation {
  active: false;
}

export type EvacuationState = ActiveEvacuation | InactiveEvacuation;

export interface HeartbeatResult {
  location: { latitude: number; longitude: number };
  hazards: HazardAssessment[];
  evacuation: EvacuationState;
}

export interface UserBirthDate {
  id: string;
  birth_date: string;
}

export interface LocationInput {
  userId: string;
  latitude: number;
  longitude: number;
  provinceName: string | null;
  regencyName: string | null;
}

export interface SessionLocationInput {
  latitude: number;
  longitude: number;
}

export interface SessionRef {
  id: string;
}

export type SessionSafetyStatus =
  | "PENDING"
  | "SAFE_EVACUATED"
  | "SAFE_AT_SHELTER"
  | "UNCONFIRMED_NEED_RESCUE";

export type SessionPhase =
  | "PHASE_1_EVAC"
  | "PHASE_2_GRACE"
  | "RESOLVED"
  | "DISPATCHED";

export interface ActiveSessionRef extends SessionRef {
  phase: SessionPhase;
  safety_status: SessionSafetyStatus;
  assigned_timer_seconds: number;
  timer_expires_at: string;
  grace_expires_at: string;
}

export interface NewSessionInput extends SessionLocationInput {
  userId: string;
  disasterEventId: string;
  assignedTimerSeconds: number;
  timerExpiresAt: Date;
  graceExpiresAt: Date;
  regencySnapshot: string | null;
}

export interface LocationsRepository {
  findUserBirthDate(userId: string): Promise<UserBirthDate | null>;
  insertLocation(input: LocationInput): Promise<void>;
  findActiveSession(
    userId: string,
    disasterEventId: string,
    now: Date,
  ): Promise<ActiveSessionRef | null>;
  findLatestSessionForEvent(
    userId: string,
    disasterEventId: string,
  ): Promise<ActiveSessionRef | null>;
  touchSession(sessionId: string, input: SessionLocationInput): Promise<void>;
  createSession(input: NewSessionInput): Promise<SessionRef>;
}
