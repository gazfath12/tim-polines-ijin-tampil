import type { EvacuationScenario } from "../utils/evacuationMath.js";
import type { StageCode } from "../utils/stages.js";
import type { DisasterCategory } from "./disasters.types.js";

export type EvacuationSafetyStatus =
  | "PENDING"
  | "SAFE_EVACUATED"
  | "SAFE_AT_SHELTER"
  | "UNCONFIRMED_NEED_RESCUE";

export type EvacuationSessionPhase =
  | "PHASE_1_EVAC"
  | "PHASE_2_GRACE"
  | "RESOLVED"
  | "DISPATCHED";

export interface EvacuationSessionRow {
  id: string;
  user_id: string;
  disaster_event_id: string | null;
  phase: EvacuationSessionPhase;
  safety_status: EvacuationSafetyStatus;
  assigned_timer_seconds: number;
  timer_expires_at: string;
  grace_expires_at: string;
  latitude: number | null;
  longitude: number | null;
  regency_snapshot: string | null;
  volunteer_dispatched: boolean;
  confirmed_safe_at: string | null;
  created_at: string;
}

export interface EvacuationEventRow {
  id: string;
  title: string;
  category: DisasterCategory;
  stage_code: StageCode;
  hazard_radius_km: number | null;
  latitude: number | null;
  longitude: number | null;
  province_name: string | null;
  regency_name: string | null;
  official_published_at: string | null;
  synced_at: string;
  is_demo: boolean;
}

export interface EvacuationUserContact {
  id: string;
  full_name: string;
  emergency_contact_phone: string;
}

export interface RescueFeedUserRow extends EvacuationUserContact {
  gender: "L" | "P";
  birth_date: string;
  phone_number: string;
  nik_encrypted: string;
}

export interface MitigationGuideRow {
  stage_code: StageCode | null;
  category: string | null;
  title: string;
  steps: unknown;
  source: string;
}

export interface ActiveEvacuationDetail {
  active: true;
  sessionId: string;
  disasterEventId: string | null;
  title: string;
  category: DisasterCategory | null;
  stageCode: StageCode | null;
  phase: EvacuationSessionPhase;
  safetyStatus: EvacuationSafetyStatus;
  scenario: EvacuationScenario | null;
  assignedTimerSeconds: number;
  timerExpiresAt: string;
  graceExpiresAt: string;
  remainingSeconds: number;
  graceRemainingSeconds: number;
  distanceMeters: number | null;
  hazardRadiusKm: number | null;
  regencyName: string | null;
  steps: string[];
  stepsSource: string | null;
  officialPublishedAt: string | null;
  syncedAt: string | null;
  isDemo: boolean;
}

export interface InactiveEvacuation {
  active: false;
}

export type ActiveEvacuationResponse =
  | ActiveEvacuationDetail
  | InactiveEvacuation;

export interface SessionCoordinates {
  latitude: number;
  longitude: number;
}

export interface ResolveSessionInput {
  sessionId: string;
  userId: string;
  safetyStatus: "SAFE_EVACUATED" | "SAFE_AT_SHELTER";
  latitude: number | null;
  longitude: number | null;
  confirmedSafeAt: Date;
}

export interface ConfirmSafeResponse {
  sessionId: string;
  disasterEventId: string | null;
  title: string;
  category: DisasterCategory | null;
  stageCode: StageCode | null;
  safetyStatus: "SAFE_EVACUATED" | "SAFE_AT_SHELTER";
  phase: "RESOLVED";
  confirmedSafeAt: string;
  alreadyResolved: boolean;
  lateConfirmation: boolean;
  coordinates: SessionCoordinates | null;
  regencyName: string | null;
  emergencyContactPhone: string;
  mapUrl: string | null;
  message: string;
  whatsappUrl: string;
  smsUrl: string;
  isDemo: boolean;
}

export interface RescueFeedItem {
  sessionId: string;
  safetyStatus: "SAFE_AT_SHELTER" | "UNCONFIRMED_NEED_RESCUE";
  fullName: string;
  age: number;
  vulnerable: boolean;
  gender: "L" | "P";
  phoneNumber: string;
  emergencyContactPhone: string;
  nik: string | null;
  lastKnownLocation: SessionCoordinates | null;
  regencyName: string | null;
  disasterEventId: string | null;
  disasterTitle: string | null;
  disasterCategory: DisasterCategory | null;
  stageCode: StageCode | null;
  isDemo: boolean;
  timerExpiresAt: string;
  graceExpiresAt: string;
  confirmedSafeAt: string | null;
  createdAt: string;
}

export interface RescueFeedResponse {
  generatedAt: string;
  items: RescueFeedItem[];
}

export interface EvacuationRepository {
  findActiveSession(userId: string): Promise<EvacuationSessionRow | null>;
  findSessionForUser(
    sessionId: string,
    userId: string,
  ): Promise<EvacuationSessionRow | null>;
  findEventById(eventId: string): Promise<EvacuationEventRow | null>;
  findUserContact(userId: string): Promise<EvacuationUserContact | null>;
  findGuide(stageCode: StageCode): Promise<MitigationGuideRow | null>;
  resolveSession(
    input: ResolveSessionInput,
  ): Promise<EvacuationSessionRow | null>;
  listSessionsForRescueFeed(): Promise<EvacuationSessionRow[]>;
  findUsersByIds(userIds: string[]): Promise<RescueFeedUserRow[]>;
  findEventsByIds(eventIds: string[]): Promise<EvacuationEventRow[]>;
}
