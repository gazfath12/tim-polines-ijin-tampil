import { AppError } from "../utils/errors.js";
import {
  DEMO_GRACE_PERIOD_SECONDS,
  DEMO_TIMER_SECONDS,
} from "../utils/evacuationMath.js";
import type { StageCode } from "../utils/stages.js";
import type { DisasterCategory } from "./disasters.types.js";
import type { EvacuationService } from "./evacuation.service.js";
import type { NotificationsService } from "./notifications.service.js";
import type {
  DemoEventInput,
  DemoEventRow,
  DemoEventSummary,
  DemoRepository,
  DemoResetResponse,
  DemoScenario,
  DemoTriggerInput,
  DemoTriggerResponse,
} from "./demo.types.js";

interface DemoDefinition {
  externalId: string;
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
  defaultLatitude: number;
  defaultLongitude: number;
}

const DEFINITIONS: Record<DemoScenario, DemoDefinition> = {
  MERAPI_AWAS: {
    externalId: "DEMO-MERAPI-AWAS",
    title: "[SIMULASI DEMO] Gunung Merapi AWAS (Level IV)",
    category: "VOLCANO",
    previousLevel: "SIAGA",
    currentLevel: "AWAS",
    stageCode: "STAGE_8",
    magnitude: null,
    tsunamiPotential: false,
    hazardRadiusKm: 15,
    latitude: -7.542,
    longitude: 110.442,
    provinceName: "DI Yogyakarta",
    regencyName: "Sleman",
    ttsScript:
      "[SIMULASI DEMO] Gunung Merapi berstatus Awas. Segera evakuasi ke titik kumpul yang aman dan ikuti arahan petugas.",
    defaultLatitude: -7.55,
    defaultLongitude: 110.45,
  },
  TSUNAMI: {
    externalId: "DEMO-TSUNAMI",
    title: "[SIMULASI DEMO] Gempa M 8.0 Berpotensi Tsunami",
    category: "EARTHQUAKE",
    previousLevel: null,
    currentLevel: null,
    stageCode: "STAGE_2",
    magnitude: 8,
    tsunamiPotential: true,
    hazardRadiusKm: 150,
    latitude: -8.1,
    longitude: 110.3,
    provinceName: "DI Yogyakarta",
    regencyName: "Gunungkidul",
    ttsScript:
      "[SIMULASI DEMO] Gempa berkekuatan magnitudo 8.0 berpotensi tsunami. Segera menjauh dari pantai menuju tempat tinggi.",
    defaultLatitude: -8,
    defaultLongitude: 110.3,
  },
};

function summary(event: DemoEventRow): DemoEventSummary {
  const coordinates =
    event.latitude !== null && event.longitude !== null
      ? { latitude: event.latitude, longitude: event.longitude }
      : null;

  return {
    id: event.id,
    title: event.title,
    category: event.category,
    stage_code: event.stage_code,
    hazard_radius_km: event.hazard_radius_km,
    coordinates,
    is_demo: true,
    tts_script: event.simplified_tts_script,
  };
}

export class DemoService {
  constructor(
    private readonly repository: DemoRepository,
    private readonly evacuationService: EvacuationService,
    private readonly now: () => Date = () => new Date(),
    private readonly notifications: NotificationsService | null = null,
  ) {}

  async trigger(
    userId: string,
    input: DemoTriggerInput,
  ): Promise<DemoTriggerResponse> {
    const definition = DEFINITIONS[input.scenario];
    const now = this.now();
    const latitude = input.latitude ?? definition.defaultLatitude;
    const longitude = input.longitude ?? definition.defaultLongitude;

    const eventInput: DemoEventInput = {
      magmaExternalId: definition.externalId,
      title: definition.title,
      category: definition.category,
      previousLevel: definition.previousLevel,
      currentLevel: definition.currentLevel,
      stageCode: definition.stageCode,
      magnitude: definition.magnitude,
      tsunamiPotential: definition.tsunamiPotential,
      hazardRadiusKm: definition.hazardRadiusKm,
      latitude: definition.latitude,
      longitude: definition.longitude,
      provinceName: definition.provinceName,
      regencyName: definition.regencyName,
      ttsScript: definition.ttsScript,
      publishedAt: now,
    };
    const event = await this.repository.upsertEvent(eventInput);
    const latest = await this.repository.findLatestSession(userId, event.id);
    const timerExpiresAt = new Date(
      now.getTime() + DEMO_TIMER_SECONDS * 1000,
    );
    const graceExpiresAt = new Date(
      timerExpiresAt.getTime() + DEMO_GRACE_PERIOD_SECONDS * 1000,
    );

    if (
      latest &&
      (latest.safety_status === "PENDING" ||
        latest.safety_status === "UNCONFIRMED_NEED_RESCUE")
    ) {
      await this.repository.resetSession({
        sessionId: latest.id,
        latitude,
        longitude,
        timerSeconds: DEMO_TIMER_SECONDS,
        timerExpiresAt,
        graceExpiresAt,
      });
    } else {
      await this.repository.createSession({
        userId,
        disasterEventId: event.id,
        latitude,
        longitude,
        regencySnapshot: definition.regencyName,
        timerSeconds: DEMO_TIMER_SECONDS,
        timerExpiresAt,
        graceExpiresAt,
      });
    }

    const evacuation = await this.evacuationService.active(userId);
    if (!evacuation.active) {
      throw new AppError(
        500,
        "Sesi simulasi gagal dibuat",
        "DEMO_SESSION_FAILED",
      );
    }

    if (this.notifications) {
      await this.notifications.notifyUser(userId, {
        title: "[SIMULASI DEMO] Peringatan Zona Bahaya",
        body: `${event.title}. Sumber: MAGMA Indonesia, PVMBG. PHANDU bukan kanal peringatan resmi PVMBG.`,
        url: "/emergency",
      });
    }

    return {
      simulation: true,
      scenario: input.scenario,
      event: summary(event),
      evacuation,
    };
  }

  async reset(): Promise<DemoResetResponse> {
    return this.repository.deleteDemoData();
  }
}
