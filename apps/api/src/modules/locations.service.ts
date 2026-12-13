import { ageYearsFromBirthDate } from "../utils/age.js";
import {
  evacuationTimerSeconds,
  graceExpiresAt as addGracePeriod,
} from "../utils/evacuationMath.js";
import { AppError } from "../utils/errors.js";
import type { GeofenceRepository } from "./geofence.repository.js";
import { assessHazard, selectPrimaryMandatory } from "./geofence.service.js";
import type { HeartbeatInput } from "./locations.schema.js";
import type {
  ActiveEvacuation,
  EvacuationState,
  HeartbeatResult,
  LocationsRepository,
} from "./locations.types.js";

export class LocationsService {
  constructor(
    private readonly repository: LocationsRepository,
    private readonly geofence: GeofenceRepository,
    private readonly now: () => Date = () => new Date(),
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
      const existing = await this.repository.findActiveSession(
        userId,
        primary.eventId,
        now,
      );

      let sessionId: string;
      let assignedTimerSeconds: number;
      let timerExpiresAt: Date;
      let sessionGraceExpiresAt: Date;

      if (existing) {
        sessionId = existing.id;
        assignedTimerSeconds = existing.assigned_timer_seconds;
        timerExpiresAt = new Date(existing.timer_expires_at);
        sessionGraceExpiresAt = new Date(existing.grace_expires_at);
        await this.repository.touchSession(sessionId, { latitude, longitude });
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
      };
      evacuation = active;
    }

    return {
      location: { latitude, longitude },
      hazards,
      evacuation,
    };
  }
}
