import { formatWibDateTime, openStreetMapUrl } from "../utils/datetime.js";
import { AppError } from "../utils/errors.js";
import { haversineKm } from "../utils/geo.js";
import { normalizePhone } from "../utils/phone.js";
import { scenarioForEvent } from "./geofence.service.js";
import type { ConfirmSafeInput } from "./evacuation.schema.js";
import type {
  ActiveEvacuationDetail,
  ActiveEvacuationResponse,
  ConfirmSafeResponse,
  EvacuationEventRow,
  EvacuationRepository,
  EvacuationSafetyStatus,
  EvacuationSessionPhase,
  EvacuationSessionRow,
  EvacuationUserContact,
  MitigationGuideRow,
  SessionCoordinates,
} from "./evacuation.types.js";

function isoOrNull(value: string | null): string | null {
  return value ? new Date(value).toISOString() : null;
}

function sessionCoordinates(
  session: EvacuationSessionRow,
): SessionCoordinates | null {
  if (session.latitude === null || session.longitude === null) {
    return null;
  }
  return { latitude: session.latitude, longitude: session.longitude };
}

function distanceMeters(
  event: EvacuationEventRow | null,
  coordinates: SessionCoordinates | null,
): number | null {
  if (
    !event ||
    event.latitude === null ||
    event.longitude === null ||
    !coordinates
  ) {
    return null;
  }
  return Math.round(
    haversineKm(
      event.latitude,
      event.longitude,
      coordinates.latitude,
      coordinates.longitude,
    ) * 1000,
  );
}

function guideSteps(guide: MitigationGuideRow | null): string[] {
  if (!guide || !Array.isArray(guide.steps)) {
    return [];
  }
  return guide.steps.filter((step): step is string => typeof step === "string");
}

function phaseFor(
  session: EvacuationSessionRow,
  now: Date,
): EvacuationSessionPhase {
  if (session.safety_status === "UNCONFIRMED_NEED_RESCUE") {
    return "DISPATCHED";
  }
  if (now >= new Date(session.timer_expires_at)) {
    return "PHASE_2_GRACE";
  }
  return "PHASE_1_EVAC";
}

function secondsUntil(target: string, now: Date): number {
  return Math.max(0, Math.ceil((new Date(target).getTime() - now.getTime()) / 1000));
}

function isSafeStatus(
  status: EvacuationSafetyStatus,
): status is "SAFE_EVACUATED" | "SAFE_AT_SHELTER" {
  return status === "SAFE_EVACUATED" || status === "SAFE_AT_SHELTER";
}

function classifySafety(
  event: EvacuationEventRow | null,
  coordinates: SessionCoordinates | null,
): "SAFE_EVACUATED" | "SAFE_AT_SHELTER" {
  if (
    !event ||
    !coordinates ||
    event.latitude === null ||
    event.longitude === null ||
    event.hazard_radius_km === null
  ) {
    return "SAFE_AT_SHELTER";
  }

  const radiusKm = Number(event.hazard_radius_km);
  if (!Number.isFinite(radiusKm) || radiusKm <= 0) {
    return "SAFE_AT_SHELTER";
  }

  const distanceKm = haversineKm(
    event.latitude,
    event.longitude,
    coordinates.latitude,
    coordinates.longitude,
  );
  return distanceKm > radiusKm ? "SAFE_EVACUATED" : "SAFE_AT_SHELTER";
}

function toActiveDetail(
  session: EvacuationSessionRow,
  event: EvacuationEventRow | null,
  guide: MitigationGuideRow | null,
  now: Date,
): ActiveEvacuationDetail {
  const coordinates = sessionCoordinates(session);
  const distance = distanceMeters(event, coordinates);

  return {
    active: true,
    sessionId: session.id,
    disasterEventId: session.disaster_event_id,
    title: event?.title ?? "Informasi bencana tidak tersedia",
    category: event?.category ?? null,
    stageCode: event?.stage_code ?? null,
    phase: phaseFor(session, now),
    safetyStatus: session.safety_status,
    scenario: event
      ? scenarioForEvent(event.stage_code, distance, event.is_demo)
      : null,
    assignedTimerSeconds: session.assigned_timer_seconds,
    timerExpiresAt: new Date(session.timer_expires_at).toISOString(),
    graceExpiresAt: new Date(session.grace_expires_at).toISOString(),
    remainingSeconds: secondsUntil(session.timer_expires_at, now),
    graceRemainingSeconds: secondsUntil(session.grace_expires_at, now),
    distanceMeters: distance,
    hazardRadiusKm: event?.hazard_radius_km ?? null,
    regencyName: session.regency_snapshot ?? event?.regency_name ?? null,
    steps: guideSteps(guide),
    stepsSource: guide?.source ?? null,
    officialPublishedAt: isoOrNull(event?.official_published_at ?? null),
    syncedAt: isoOrNull(event?.synced_at ?? null),
    isDemo: event?.is_demo ?? false,
  };
}

function buildMessage(
  fullName: string,
  title: string,
  coordinates: SessionCoordinates | null,
  confirmedAt: Date,
): string {
  const location = coordinates
    ? openStreetMapUrl(coordinates.latitude, coordinates.longitude)
    : "tidak tersedia";

  return `[PHANDU — KONFIRMASI SELAMAT] Halo, saya ${fullName} mengonfirmasi bahwa saat ini saya dalam kondisi AMAN pasca peringatan ${title}. Lokasi terakhir saya: ${location} pada pukul ${formatWibDateTime(confirmedAt)}.`;
}

function buildConfirmResponse(
  session: EvacuationSessionRow,
  event: EvacuationEventRow | null,
  user: EvacuationUserContact,
  coordinates: SessionCoordinates | null,
  options: { alreadyResolved: boolean; lateConfirmation: boolean; now: Date },
): ConfirmSafeResponse {
  const confirmedAt = session.confirmed_safe_at
    ? new Date(session.confirmed_safe_at)
    : options.now;
  const title = event?.title ?? "bencana";
  const message = buildMessage(
    user.full_name,
    title,
    coordinates,
    confirmedAt,
  );
  const phoneDigits = normalizePhone(
    user.emergency_contact_phone,
  ).replace(/\D/g, "");
  const encodedMessage = encodeURIComponent(message);

  return {
    sessionId: session.id,
    disasterEventId: session.disaster_event_id,
    title,
    category: event?.category ?? null,
    stageCode: event?.stage_code ?? null,
    safetyStatus:
      session.safety_status === "SAFE_EVACUATED"
        ? "SAFE_EVACUATED"
        : "SAFE_AT_SHELTER",
    phase: "RESOLVED",
    confirmedSafeAt: confirmedAt.toISOString(),
    alreadyResolved: options.alreadyResolved,
    lateConfirmation: options.lateConfirmation,
    coordinates,
    regencyName: session.regency_snapshot ?? event?.regency_name ?? null,
    emergencyContactPhone: user.emergency_contact_phone,
    mapUrl: coordinates
      ? openStreetMapUrl(coordinates.latitude, coordinates.longitude)
      : null,
    message,
    whatsappUrl: `https://wa.me/${phoneDigits}?text=${encodedMessage}`,
    smsUrl: `sms:${phoneDigits}?body=${encodedMessage}`,
    isDemo: event?.is_demo ?? false,
  };
}

export class EvacuationService {
  constructor(
    private readonly repository: EvacuationRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async active(userId: string): Promise<ActiveEvacuationResponse> {
    const session = await this.repository.findActiveSession(userId);
    if (!session) {
      return { active: false };
    }

    const event = session.disaster_event_id
      ? await this.repository.findEventById(session.disaster_event_id)
      : null;
    const guide = event
      ? await this.repository.findGuide(event.stage_code)
      : null;

    return toActiveDetail(session, event, guide, this.now());
  }

  async confirmSafe(
    userId: string,
    sessionId: string,
    input: ConfirmSafeInput,
  ): Promise<ConfirmSafeResponse> {
    const session = await this.repository.findSessionForUser(sessionId, userId);
    if (!session) {
      throw new AppError(
        404,
        "Sesi evakuasi tidak ditemukan",
        "SESSION_NOT_FOUND",
      );
    }

    const [event, user] = await Promise.all([
      session.disaster_event_id
        ? this.repository.findEventById(session.disaster_event_id)
        : Promise.resolve(null),
      this.repository.findUserContact(userId),
    ]);

    if (!user) {
      throw new AppError(404, "Pengguna tidak ditemukan", "USER_NOT_FOUND");
    }

    const coordinates =
      input.latitude !== undefined && input.longitude !== undefined
        ? { latitude: input.latitude, longitude: input.longitude }
        : sessionCoordinates(session);

    if (isSafeStatus(session.safety_status)) {
      return buildConfirmResponse(
        session,
        event,
        user,
        sessionCoordinates(session) ?? coordinates,
        {
          alreadyResolved: true,
          lateConfirmation: false,
          now: this.now(),
        },
      );
    }

    if (
      session.safety_status !== "PENDING" &&
      session.safety_status !== "UNCONFIRMED_NEED_RESCUE"
    ) {
      throw new AppError(
        409,
        "Sesi evakuasi sudah diselesaikan",
        "SESSION_ALREADY_RESOLVED",
      );
    }

    const now = this.now();
    const lateConfirmation =
      session.safety_status === "UNCONFIRMED_NEED_RESCUE";
    const safetyStatus = classifySafety(event, coordinates);

    const resolved = await this.repository.resolveSession({
      sessionId,
      userId,
      safetyStatus,
      latitude: coordinates?.latitude ?? null,
      longitude: coordinates?.longitude ?? null,
      confirmedSafeAt: now,
    });

    if (!resolved) {
      const current = await this.repository.findSessionForUser(
        sessionId,
        userId,
      );
      if (current && isSafeStatus(current.safety_status)) {
        return buildConfirmResponse(
          current,
          event,
          user,
          sessionCoordinates(current) ?? coordinates,
          {
            alreadyResolved: true,
            lateConfirmation: false,
            now,
          },
        );
      }
      throw new AppError(
        409,
        "Sesi evakuasi sudah diselesaikan",
        "SESSION_ALREADY_RESOLVED",
      );
    }

    return buildConfirmResponse(resolved, event, user, coordinates, {
      alreadyResolved: false,
      lateConfirmation,
      now,
    });
  }
}
