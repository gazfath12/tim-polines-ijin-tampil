export type StageCode =
  | "STAGE_1"
  | "STAGE_2"
  | "STAGE_3"
  | "STAGE_4"
  | "STAGE_5"
  | "STAGE_6"
  | "STAGE_7"
  | "STAGE_8";

export type DisasterCategory = "EARTHQUAKE" | "VOLCANO";

export type PhanduExpression =
  | "idle"
  | "informing"
  | "alert"
  | "critical"
  | "guiding"
  | "relieved"
  | "uncertain";

export interface StageDefinition {
  code: StageCode;
  category: DisasterCategory;
  shortLabel: string;
  label: string;
  symbol: string;
  bgClass: string;
  textClass: string;
  containerBgClass: string;
  containerTextClass: string;
  ringClass: string;
  expression: PhanduExpression;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface DisasterCardSummary {
  id: string;
  category: DisasterCategory;
  title: string;
  region: string;
  stageCode: StageCode;
  statusLabel: string;
  hazardRadiusKm: number;
  coordinates: Coordinates | null;
  ttsScript: string;
  updatedAtWib: string;
  isDemo?: boolean;
}

// ============================================================
// Kontrak Aktual API_CONTRACT.md
// ============================================================

export interface ApiErrorIssue {
  path: string;
  message: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    issues?: ApiErrorIssue[];
  };
}

// §2 Auth (camelCase)
export interface AuthUser {
  id: string;
  fullName: string;
  gender: "L" | "P";
  birthDate: string;
  phoneNumber: string;
  emergencyContactPhone: string;
}

export interface AuthSuccessResponse {
  token: string;
  expiresIn: string;
  user: AuthUser;
}

export interface RegisterRequest {
  fullName: string;
  nik: string;
  gender: "L" | "P";
  birthDate: string;
  phoneNumber: string;
  emergencyContactPhone: string;
  password: string;
  privacyConsent: true;
}

export interface LoginRequest {
  phoneNumber: string;
  password: string;
}

export interface ForgotPasswordRequest {
  phoneNumber: string;
  nikLast4: string;
  birthDate: string;
  newPassword: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

// §3 Homescreen & TTS (snake_case)
export interface HomescreenEventItem {
  id: string;
  title: string;
  region: string;
  stage_code: StageCode;
  status_label: string;
  hazard_radius_km: number;
  coordinates: Coordinates | null;
  simplified_tts_script: string;
  is_demo: boolean;
}

export interface HomescreenResponse {
  volcanoes: HomescreenEventItem[];
  earthquakes: HomescreenEventItem[];
}

export interface DisasterTtsResponse {
  id: string;
  title: string;
  category: DisasterCategory;
  stage_code: StageCode;
  tts_script: string;
  official_published_at: string | null;
  synced_at: string | null;
  is_demo: boolean;
}

// §4 Lokasi & Geofencing (camelCase)
export type HazardAction =
  | "MANDATORY_EVACUATION"
  | "CRITICAL_TSUNAMI_ADVISORY"
  | "WARNING"
  | "SELF_PROTECTION"
  | "INFO";

export type EvacuationScenario =
  | "ERUPTION_AWAS_NEAR"
  | "ERUPTION_AWAS_MID"
  | "SIAGA_KRB3"
  | "TSUNAMI";

export type EvacuationPhase =
  | "PHASE_1_EVAC"
  | "PHASE_2_GRACE"
  | "DISPATCHED"
  | "RESOLVED";

export type SafetyStatus =
  | "PENDING"
  | "SAFE_EVACUATED"
  | "SAFE_AT_SHELTER"
  | "UNCONFIRMED_NEED_RESCUE";

export interface HazardEvaluationItem {
  eventId: string;
  title: string;
  category: DisasterCategory;
  stageCode: StageCode;
  distanceMeters: number;
  hazardRadiusKm: number;
  inRadius: boolean;
  regencyName: string | null;
  provinceName: string | null;
  tsunamiPotential: boolean;
  isDemo: boolean;
  action: HazardAction;
  scenario: EvacuationScenario | null;
}

export type HeartbeatEvacuationState =
  | { active: false }
  | {
      active: true;
      sessionId: string;
      disasterEventId: string;
      title: string;
      stageCode: StageCode;
      phase: EvacuationPhase;
      scenario: EvacuationScenario;
      assignedTimerSeconds: number;
      timerExpiresAt: string;
      graceExpiresAt: string;
      distanceMeters: number;
      hazardRadiusKm: number;
      regencyName: string | null;
      isDemo: boolean;
    };

export interface HeartbeatResponse {
  location: Coordinates;
  hazards: HazardEvaluationItem[];
  evacuation: HeartbeatEvacuationState;
}

// §5 Peta (snake_case)
export interface SatelliteLayerEvent extends HomescreenEventItem {
  category: DisasterCategory;
  stage_color_hex: string;
  stage_symbol: string;
  magnitude: number | null;
  tsunami_potential: boolean;
  official_published_at: string | null;
  synced_at: string | null;
}

export interface EvacuationShelterItem {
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
  focus: Coordinates | null;
  events: SatelliteLayerEvent[];
  evacuation_shelters: EvacuationShelterItem[];
}

// §6 Evakuasi (camelCase)
export type ActiveEvacuationResponse =
  | { active: false }
  | {
      active: true;
      sessionId: string;
      disasterEventId: string;
      title: string;
      category: DisasterCategory;
      stageCode: StageCode;
      phase: EvacuationPhase;
      safetyStatus: SafetyStatus;
      scenario: EvacuationScenario;
      assignedTimerSeconds: number;
      timerExpiresAt: string;
      graceExpiresAt: string;
      remainingSeconds: number;
      graceRemainingSeconds: number;
      distanceMeters: number | null;
      hazardRadiusKm: number | null;
      regencyName: string | null;
      steps: string[];
      stepsSource: string;
      officialPublishedAt: string | null;
      syncedAt: string | null;
      isDemo: boolean;
    };

export interface ConfirmSafeResponse {
  sessionId: string;
  disasterEventId: string;
  title: string;
  category: DisasterCategory;
  stageCode: StageCode;
  safetyStatus: "SAFE_EVACUATED" | "SAFE_AT_SHELTER";
  phase: "RESOLVED";
  confirmedSafeAt: string;
  alreadyResolved: boolean;
  lateConfirmation: boolean;
  coordinates: Coordinates | null;
  regencyName: string | null;
  emergencyContactPhone: string;
  mapUrl: string | null;
  message: string;
  whatsappUrl: string;
  smsUrl: string;
  isDemo: boolean;
}

// §7 Statistik (snake_case)
export interface SafeCountResponse {
  regency: string;
  safe_count: number;
  updated_at: string | null;
}

// §8 Mode Demo
export interface DemoTriggerRequest {
  scenario?: "MERAPI_AWAS" | "TSUNAMI";
  latitude?: number;
  longitude?: number;
}

export interface DemoTriggerResponse {
  simulation: true;
  scenario: "MERAPI_AWAS" | "TSUNAMI";
  event: {
    id: string;
    title: string;
    category: DisasterCategory;
    stage_code: StageCode;
    hazard_radius_km: number;
    coordinates: Coordinates | null;
    is_demo: true;
    tts_script: string;
  };
  evacuation: {
    active: true;
    sessionId: string;
    phase: EvacuationPhase;
    assignedTimerSeconds: number;
    remainingSeconds: number;
    graceRemainingSeconds: number;
    isDemo: true;
    steps: string[];
  };
}

export interface DemoResetResponse {
  deleted_events: number;
  deleted_sessions: number;
}
