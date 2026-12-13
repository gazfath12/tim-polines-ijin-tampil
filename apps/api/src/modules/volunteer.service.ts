import { ageYearsFromBirthDate } from "../utils/age.js";
import { decryptNik } from "../utils/crypto.js";
import { isVulnerableAge } from "../utils/evacuationMath.js";
import type {
  EvacuationEventRow,
  EvacuationRepository,
  RescueFeedItem,
  RescueFeedResponse,
  RescueFeedUserRow,
} from "./evacuation.types.js";

function coordinate(
  latitude: number | null,
  longitude: number | null,
): { latitude: number; longitude: number } | null {
  if (latitude === null || longitude === null) {
    return null;
  }
  return { latitude, longitude };
}

function sortItems(items: RescueFeedItem[]): RescueFeedItem[] {
  return items.sort((a, b) => {
    if (a.safetyStatus !== b.safetyStatus) {
      return a.safetyStatus === "UNCONFIRMED_NEED_RESCUE" ? -1 : 1;
    }
    return (
      new Date(a.graceExpiresAt).getTime() -
      new Date(b.graceExpiresAt).getTime()
    );
  });
}

export class VolunteerService {
  constructor(
    private readonly repository: EvacuationRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async rescueFeed(): Promise<RescueFeedResponse> {
    const sessions = await this.repository.listSessionsForRescueFeed();
    const userIds = [...new Set(sessions.map((session) => session.user_id))];
    const eventIds = [
      ...new Set(
        sessions
          .map((session) => session.disaster_event_id)
          .filter((id): id is string => id !== null),
      ),
    ];

    const [users, events] = await Promise.all([
      this.repository.findUsersByIds(userIds),
      this.repository.findEventsByIds(eventIds),
    ]);

    const userById = new Map<string, RescueFeedUserRow>(
      users.map((user) => [user.id, user]),
    );
    const eventById = new Map<string, EvacuationEventRow>(
      events.map((event) => [event.id, event]),
    );

    const now = this.now();
    const items: RescueFeedItem[] = [];

    for (const session of sessions) {
      if (
        session.safety_status !== "UNCONFIRMED_NEED_RESCUE" &&
        session.safety_status !== "SAFE_AT_SHELTER"
      ) {
        continue;
      }

      const user = userById.get(session.user_id);
      if (!user) {
        continue;
      }

      const event = session.disaster_event_id
        ? eventById.get(session.disaster_event_id) ?? null
        : null;
      const age = ageYearsFromBirthDate(user.birth_date, now);

      let nik: string | null = null;
      if (session.safety_status === "UNCONFIRMED_NEED_RESCUE") {
        try {
          nik = decryptNik(user.nik_encrypted);
        } catch {
          nik = null;
        }
      }

      items.push({
        sessionId: session.id,
        safetyStatus: session.safety_status,
        fullName: user.full_name,
        age,
        vulnerable: isVulnerableAge(age),
        gender: user.gender,
        phoneNumber: user.phone_number,
        emergencyContactPhone: user.emergency_contact_phone,
        nik,
        lastKnownLocation: coordinate(
          session.latitude,
          session.longitude,
        ),
        regencyName:
          session.regency_snapshot ?? event?.regency_name ?? null,
        disasterEventId: session.disaster_event_id,
        disasterTitle: event?.title ?? null,
        disasterCategory: event?.category ?? null,
        stageCode: event?.stage_code ?? null,
        isDemo: event?.is_demo ?? false,
        timerExpiresAt: new Date(session.timer_expires_at).toISOString(),
        graceExpiresAt: new Date(session.grace_expires_at).toISOString(),
        confirmedSafeAt: session.confirmed_safe_at
          ? new Date(session.confirmed_safe_at).toISOString()
          : null,
        createdAt: new Date(session.created_at).toISOString(),
      });
    }

    return {
      generatedAt: now.toISOString(),
      items: sortItems(items),
    };
  }
}
