import { ageYearsFromBirthDate } from "../utils/age.js";
import {
  DEMO_GRACE_PERIOD_SECONDS,
  DEMO_TIMER_SECONDS,
  evacuationTimerSeconds,
  graceExpiresAt as addGracePeriod,
} from "../utils/evacuationMath.js";
import { AppError } from "../utils/errors.js";
import type { GeofenceRepository } from "./geofence.repository.js";
import { assessHazard, selectPrimaryMandatory } from "./geofence.service.js";
import type { HeartbeatInput } from "./locations.schema.js";
import type {
  ActiveEvacuation,
  ActiveSessionRef,
  EvacuationState,
  HeartbeatResult,
  LocationsRepository,
  SessionSafetyStatus,
} from "./locations.types.js";

function isResolvedSession(status: SessionSafetyStatus): boolean {
  return status === "SAFE_EVACUATED" || status === "SAFE_AT_SHELTER";
}

export interface EvacuationNotifier {
  notifyNewEvacuation(
    userId: string,
    input: { title: string; isDemo: boolean },
  ): Promise<void>;
}

export class LocationsService {
  constructor(
    private readonly repository: LocationsRepository,
    private readonly geofence: GeofenceRepository,
    private readonly now: () => Date = () => new Date(),
    private readonly notifier: EvacuationNotifier | null = null,
  ) {}

  async heartbeat(
    userId: string,
    input: HeartbeatInput,
  ): Promise<HeartbeatResult> {
    const user = await this.repository.findUserBirthDate(userId);
    if (!user) {
      throw new AppError(404, "Pengguna tidak ditemukan", "USER_NOT_FOUND");
    }

    const { latitude, longitude } = input;
    await this.repository.insertLocation({
      userId,
      latitude,
      longitude,
      provinceName: null,
      regencyName: null,
    });

    let rows;
    try {
      rows = await this.geofence.checkUserHazardZones(longitude, latitude);
    } catch {
      throw new AppError(
        503,
        "Layanan zona bahaya sedang tidak tersedia",
        "GEOFENCE_UNAVAILABLE",
      );
    }

    const hazards = rows.map(assessHazard);
    const primary = selectPrimaryMandatory(hazards);
    const now = this.now();
    const ageYears = ageYearsFromBirthDate(user.birth_date, now);

    let evacuation: EvacuationState = { active: false };

    if (
      primary !== null &&
      primary.scenario !== null &&
      primary.hazardRadiusKm !== null
    ) {
      const session: ActiveSessionRef | null = primary.isDemo
        ? await this.repository.findLatestSessionForEvent(
            userId,
            primary.eventId,
          )
        : await this.repository.findActiveSession(
            userId,
            primary.eventId,
            now,
          );
      const resolvedDemo =
        primary.isDemo &&
        session !== null &&
        isResolvedSession(session.safety_status);

      if (!resolvedDemo) {
        let sessionId: string;
        let assignedTimerSeconds: number;
        let timerExpiresAt: Date;
        let sessionGraceExpiresAt: Date;
        let createdNewSession = false;

        if (session) {
          sessionId = session.id;
          assignedTimerSeconds = session.assigned_timer_seconds;
          timerExpiresAt = new Date(session.timer_expires_at);
          sessionGraceExpiresAt = new Date(session.grace_expires_at);
          await this.repository.touchSession(sessionId, {
            latitude,
            longitude,
          });
        } else if (primary.isDemo) {
          assignedTimerSeconds = DEMO_TIMER_SECONDS;
          timerExpiresAt = new Date(
            now.getTime() + DEMO_TIMER_SECONDS * 1000,
          );
          sessionGraceExpiresAt = new Date(
            timerExpiresAt.getTime() + DEMO_GRACE_PERIOD_SECONDS * 1000,
          );

          const created = await this.repository.createSession({
            userId,
            disasterEventId: primary.eventId,
            assignedTimerSeconds,
            timerExpiresAt,
            graceExpiresAt: sessionGraceExpiresAt,
            latitude,
            longitude,
            regencySnapshot: primary.regencyName,
          });
          sessionId = created.id;
          createdNewSession = true;
        } else {
          assignedTimerSeconds = evacuationTimerSeconds({
            ageYears,
            hazardRadiusKm: primary.hazardRadiusKm,
            distanceKm: (primary.distanceMeters ?? 0) / 1000,
            scenario: primary.scenario,
          });
          timerExpiresAt = new Date(
            now.getTime() + assignedTimerSeconds * 1000,
          );
          sessionGraceExpiresAt = addGracePeriod(timerExpiresAt);

          const created = await this.repository.createSession({
            userId,
            disasterEventId: primary.eventId,
            assignedTimerSeconds,
            timerExpiresAt,
            graceExpiresAt: sessionGraceExpiresAt,
            latitude,
            longitude,
            regencySnapshot: primary.regencyName,
          });
          sessionId = created.id;
          createdNewSession = true;
        }

        const active: ActiveEvacuation = {
          active: true,
          sessionId,
          disasterEventId: primary.eventId,
          title: primary.title,
          stageCode: primary.stageCode,
          phase: now >= timerExpiresAt ? "PHASE_2_GRACE" : "PHASE_1_EVAC",
          scenario: primary.scenario,
          assignedTimerSeconds,
          timerExpiresAt: timerExpiresAt.toISOString(),
          graceExpiresAt: sessionGraceExpiresAt.toISOString(),
          distanceMeters: primary.distanceMeters,
          hazardRadiusKm: primary.hazardRadiusKm,
          regencyName: primary.regencyName,
          isDemo: primary.isDemo,
        };
        evacuation = active;

        if (createdNewSession && this.notifier) {
          await this.notifier.notifyNewEvacuation(userId, {
            title: primary.title,
            isDemo: primary.isDemo,
          });
        }
      }
    }

    return {
      location: { latitude, longitude },
      hazards,
      evacuation,
    };
  }
}
