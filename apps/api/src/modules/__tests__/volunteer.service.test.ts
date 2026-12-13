import { describe, expect, it } from "vitest";
import { encryptNik } from "../../utils/crypto.js";
import { VolunteerService } from "../volunteer.service.js";
import type {
  EvacuationEventRow,
  EvacuationRepository,
  EvacuationSessionRow,
  ResolveSessionInput,
  RescueFeedUserRow,
} from "../evacuation.types.js";

const NOW = new Date("2026-12-13T10:00:00.000Z");
const EVENT_ID = "22222222-2222-4222-8222-222222222222";

function session(
  id: string,
  userId: string,
  overrides: Partial<EvacuationSessionRow> = {},
): EvacuationSessionRow {
  return {
    id,
    user_id: userId,
    disaster_event_id: EVENT_ID,
    phase: "DISPATCHED",
    safety_status: "UNCONFIRMED_NEED_RESCUE",
    assigned_timer_seconds: 600,
    timer_expires_at: "2026-12-13T09:55:00.000Z",
    grace_expires_at: "2026-12-13T10:00:00.000Z",
    latitude: -7.55,
    longitude: 110.45,
    regency_snapshot: "Sleman",
    volunteer_dispatched: true,
    confirmed_safe_at: null,
    created_at: "2026-12-13T09:45:00.000Z",
    ...overrides,
  };
}

function event(): EvacuationEventRow {
  return {
    id: EVENT_ID,
    title: "Gunung Merapi",
    category: "VOLCANO",
    stage_code: "STAGE_8",
    hazard_radius_km: 15,
    latitude: -7.54,
    longitude: 110.44,
    province_name: "DI Yogyakarta",
    regency_name: "Sleman",
    official_published_at: "2026-12-13T09:00:00.000Z",
    synced_at: "2026-12-13T09:59:00.000Z",
    is_demo: false,
  };
}

function user(
  id: string,
  overrides: Partial<RescueFeedUserRow> = {},
): RescueFeedUserRow {
  return {
    id,
    full_name: "Siti Aminah",
    emergency_contact_phone: "+6281234567890",
    gender: "P",
    birth_date: "2016-05-01",
    phone_number: "+6281111111111",
    nik_encrypted: encryptNik("3201234567890001"),
    ...overrides,
  };
}

class FakeRepository implements EvacuationRepository {
  sessions: EvacuationSessionRow[] = [];
  users: RescueFeedUserRow[] = [];
  events: EvacuationEventRow[] = [];

  async findActiveSession(): Promise<EvacuationSessionRow | null> {
    return null;
  }

  async findSessionForUser(): Promise<EvacuationSessionRow | null> {
    return null;
  }

  async findEventById(): Promise<EvacuationEventRow | null> {
    return null;
  }

  async findUserContact() {
    return null;
  }

  async findGuide() {
    return null;
  }

  async resolveSession(
    _input: ResolveSessionInput,
  ): Promise<EvacuationSessionRow | null> {
    return null;
  }

  async listSessionsForRescueFeed(): Promise<EvacuationSessionRow[]> {
    return this.sessions;
  }

  async findUsersByIds(userIds: string[]): Promise<RescueFeedUserRow[]> {
    return this.users.filter((item) => userIds.includes(item.id));
  }

  async findEventsByIds(eventIds: string[]): Promise<EvacuationEventRow[]> {
    return this.events.filter((item) => eventIds.includes(item.id));
  }
}

function build() {
  const repository = new FakeRepository();
  const service = new VolunteerService(repository, () => NOW);
  return { repository, service };
}

describe("VolunteerService.rescueFeed", () => {
  it("puts unconfirmed residents first and only decrypts their NIK", async () => {
    const { repository, service } = build();
    repository.events = [event()];
    repository.users = [
      user("user-safe", {
        full_name: "Budi",
        birth_date: "1990-01-01",
        nik_encrypted: encryptNik("3201234567890002"),
      }),
      user("user-unconfirmed", { full_name: "Siti" }),
    ];
    repository.sessions = [
      session("session-safe", "user-safe", {
        safety_status: "SAFE_AT_SHELTER",
        phase: "RESOLVED",
        confirmed_safe_at: "2026-12-13T09:50:00.000Z",
      }),
      session("session-unconfirmed", "user-unconfirmed"),
    ];

    const result = await service.rescueFeed();

    expect(result.items.map((item) => item.sessionId)).toEqual([
      "session-unconfirmed",
      "session-safe",
    ]);
    expect(result.items[0]).toMatchObject({
      fullName: "Siti",
      safetyStatus: "UNCONFIRMED_NEED_RESCUE",
      nik: "3201234567890001",
      age: 10,
      vulnerable: true,
      disasterTitle: "Gunung Merapi",
      isDemo: false,
      lastKnownLocation: { latitude: -7.55, longitude: 110.45 },
    });
    expect(result.items[1]).toMatchObject({
      fullName: "Budi",
      safetyStatus: "SAFE_AT_SHELTER",
      nik: null,
      age: 36,
      vulnerable: false,
    });
  });

  it("skips sessions whose user no longer exists", async () => {
    const { repository, service } = build();
    repository.sessions = [session("session-1", "missing-user")];
    repository.users = [];

    const result = await service.rescueFeed();

    expect(result.items).toHaveLength(0);
  });

  it("keeps event fields null when the disaster event was removed", async () => {
    const { repository, service } = build();
    repository.sessions = [
      session("session-1", "user-1", { disaster_event_id: null }),
    ];
    repository.users = [user("user-1")];

    const result = await service.rescueFeed();

    expect(result.items[0]).toMatchObject({
      disasterEventId: null,
      disasterTitle: null,
      disasterCategory: null,
      stageCode: null,
    });
  });
});
