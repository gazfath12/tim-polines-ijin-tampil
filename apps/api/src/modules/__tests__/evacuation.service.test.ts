import { describe, expect, it } from "vitest";
import { EvacuationService } from "../evacuation.service.js";
import type {
  EvacuationEventRow,
  EvacuationRepository,
  EvacuationSessionRow,
  EvacuationUserContact,
  MitigationGuideRow,
  ResolveSessionInput,
  RescueFeedUserRow,
} from "../evacuation.types.js";

const NOW = new Date("2026-12-13T10:00:00.000Z");
const SESSION_ID = "11111111-1111-4111-8111-111111111111";
const EVENT_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333333";

function session(
  overrides: Partial<EvacuationSessionRow> = {},
): EvacuationSessionRow {
  return {
    id: SESSION_ID,
    user_id: USER_ID,
    disaster_event_id: EVENT_ID,
    phase: "PHASE_1_EVAC",
    safety_status: "PENDING",
    assigned_timer_seconds: 600,
    timer_expires_at: "2026-12-13T10:10:00.000Z",
    grace_expires_at: "2026-12-13T10:15:00.000Z",
    latitude: -7.55,
    longitude: 110.45,
    regency_snapshot: "Sleman",
    volunteer_dispatched: false,
    confirmed_safe_at: null,
    created_at: "2026-12-13T09:55:00.000Z",
    ...overrides,
  };
}

function event(overrides: Partial<EvacuationEventRow> = {}): EvacuationEventRow {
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
    ...overrides,
  };
}

function guide(overrides: Partial<MitigationGuideRow> = {}): MitigationGuideRow {
  return {
    stage_code: "STAGE_8",
    category: "VOLCANO",
    title: "Gunung Api — Awas (Level IV)",
    steps: ["Segera evakuasi.", "Ikuti jalur resmi."],
    source: "PVMBG/BNPB",
    ...overrides,
  };
}

function user(
  overrides: Partial<EvacuationUserContact> = {},
): EvacuationUserContact {
  return {
    id: USER_ID,
    full_name: "Siti Aminah",
    emergency_contact_phone: "+6281234567890",
    ...overrides,
  };
}

class FakeRepository implements EvacuationRepository {
  active: EvacuationSessionRow | null = session();
  owner: EvacuationSessionRow | null = session();
  eventRow: EvacuationEventRow | null = event();
  userRow: EvacuationUserContact | null = user();
  guideRow: MitigationGuideRow | null = guide();
  resolveResult: EvacuationSessionRow | null = null;
  resolvedInputs: ResolveSessionInput[] = [];

  async findActiveSession(): Promise<EvacuationSessionRow | null> {
    return this.active;
  }

  async findSessionForUser(): Promise<EvacuationSessionRow | null> {
    return this.owner;
  }

  async findEventById(): Promise<EvacuationEventRow | null> {
    return this.eventRow;
  }

  async findUserContact(): Promise<EvacuationUserContact | null> {
    return this.userRow;
  }

  async findGuide(): Promise<MitigationGuideRow | null> {
    return this.guideRow;
  }

  async resolveSession(
    input: ResolveSessionInput,
  ): Promise<EvacuationSessionRow | null> {
    this.resolvedInputs.push(input);
    if (this.resolveResult) {
      return this.resolveResult;
    }
    return session({
      safety_status: input.safetyStatus,
      phase: "RESOLVED",
      latitude: input.latitude,
      longitude: input.longitude,
      confirmed_safe_at: input.confirmedSafeAt.toISOString(),
    });
  }

  async listSessionsForRescueFeed(): Promise<EvacuationSessionRow[]> {
    return [];
  }

  async findUsersByIds(): Promise<RescueFeedUserRow[]> {
    return [];
  }

  async findEventsByIds(): Promise<EvacuationEventRow[]> {
    return [];
  }
}

function build() {
  const repository = new FakeRepository();
  const service = new EvacuationService(repository, () => NOW);
  return { repository, service };
}

describe("EvacuationService.active", () => {
  it("returns inactive when the user has no pending session", async () => {
    const { repository, service } = build();
    repository.active = null;

    await expect(service.active(USER_ID)).resolves.toEqual({ active: false });
  });

  it("returns the phase 1 countdown, distance, scenario, and seeded steps", async () => {
    const { service } = build();
    const result = await service.active(USER_ID);

    expect(result).toMatchObject({
      active: true,
      sessionId: SESSION_ID,
      disasterEventId: EVENT_ID,
      title: "Gunung Merapi",
      stageCode: "STAGE_8",
      phase: "PHASE_1_EVAC",
      safetyStatus: "PENDING",
      scenario: "ERUPTION_AWAS_NEAR",
      remainingSeconds: 600,
      graceRemainingSeconds: 900,
      hazardRadiusKm: 15,
      stepsSource: "PVMBG/BNPB",
      steps: ["Segera evakuasi.", "Ikuti jalur resmi."],
      isDemo: false,
    });
    if (result.active) {
      expect(result.distanceMeters).toBeGreaterThan(1_000);
    }
  });

  it("reports phase 2 with zero phase 1 time after the timer expires", async () => {
    const { repository, service } = build();
    repository.active = session({
      timer_expires_at: "2026-12-13T09:59:00.000Z",
      grace_expires_at: "2026-12-13T10:04:00.000Z",
    });

    const result = await service.active(USER_ID);

    expect(result).toMatchObject({
      active: true,
      phase: "PHASE_2_GRACE",
      remainingSeconds: 0,
      graceRemainingSeconds: 240,
    });
  });

  it("uses the tsunami scenario for a demo STAGE_2 event", async () => {
    const { repository, service } = build();
    repository.eventRow = event({
      stage_code: "STAGE_2",
      hazard_radius_km: 150,
      is_demo: true,
    });

    const result = await service.active(USER_ID);

    expect(result).toMatchObject({
      active: true,
      stageCode: "STAGE_2",
      scenario: "TSUNAMI",
      isDemo: true,
    });
  });

  it("marks an unconfirmed session as dispatched", async () => {
    const { repository, service } = build();
    repository.active = session({ safety_status: "UNCONFIRMED_NEED_RESCUE" });

    const result = await service.active(USER_ID);

    expect(result).toMatchObject({
      active: true,
      phase: "DISPATCHED",
      safetyStatus: "UNCONFIRMED_NEED_RESCUE",
    });
  });
});

describe("EvacuationService.confirmSafe", () => {
  it("rejects a session owned by another user", async () => {
    const { repository, service } = build();
    repository.owner = null;

    await expect(
      service.confirmSafe(USER_ID, SESSION_ID, {
        latitude: -7.55,
        longitude: 110.45,
      }),
    ).rejects.toMatchObject({ statusCode: 404, code: "SESSION_NOT_FOUND" });
  });

  it("classifies a position inside the radius as SAFE_AT_SHELTER", async () => {
    const { repository, service } = build();

    const result = await service.confirmSafe(USER_ID, SESSION_ID, {
      latitude: -7.55,
      longitude: 110.45,
    });

    expect(result.safetyStatus).toBe("SAFE_AT_SHELTER");
    expect(result.isDemo).toBe(false);
    expect(repository.resolvedInputs[0]).toMatchObject({
      sessionId: SESSION_ID,
      userId: USER_ID,
      safetyStatus: "SAFE_AT_SHELTER",
      latitude: -7.55,
      longitude: 110.45,
    });
  });

  it("classifies a position outside the radius as SAFE_EVACUATED", async () => {
    const { service } = build();

    const result = await service.confirmSafe(USER_ID, SESSION_ID, {
      latitude: -7.7,
      longitude: 110.6,
    });

    expect(result.safetyStatus).toBe("SAFE_EVACUATED");
  });

  it("uses the last known session coordinates when the body has none", async () => {
    const { repository, service } = build();

    const result = await service.confirmSafe(USER_ID, SESSION_ID, {});

    expect(repository.resolvedInputs[0]).toMatchObject({
      latitude: -7.55,
      longitude: 110.45,
    });
    expect(result.coordinates).toEqual({
      latitude: -7.55,
      longitude: 110.45,
    });
  });

  it("allows a late confirmation and flags the previous dispatch", async () => {
    const { repository, service } = build();
    repository.owner = session({
      safety_status: "UNCONFIRMED_NEED_RESCUE",
      phase: "DISPATCHED",
      volunteer_dispatched: true,
    });

    const result = await service.confirmSafe(USER_ID, SESSION_ID, {
      latitude: -7.55,
      longitude: 110.45,
    });

    expect(result).toMatchObject({
      alreadyResolved: false,
      lateConfirmation: true,
      phase: "RESOLVED",
    });
  });

  it("is idempotent for an already-safe session", async () => {
    const { repository, service } = build();
    repository.owner = session({
      safety_status: "SAFE_AT_SHELTER",
      phase: "RESOLVED",
      confirmed_safe_at: "2026-12-13T09:58:00.000Z",
    });

    const result = await service.confirmSafe(USER_ID, SESSION_ID, {});

    expect(result.alreadyResolved).toBe(true);
    expect(result.safetyStatus).toBe("SAFE_AT_SHELTER");
    expect(repository.resolvedInputs).toHaveLength(0);
  });

  it("builds the WhatsApp, SMS, OSM, and WIB confirmation message", async () => {
    const { service } = build();

    const result = await service.confirmSafe(USER_ID, SESSION_ID, {
      latitude: -7.55,
      longitude: 110.45,
    });

    expect(result.emergencyContactPhone).toBe("+6281234567890");
    expect(result.whatsappUrl).toContain("https://wa.me/6281234567890");
    expect(result.smsUrl).toContain("sms:6281234567890");
    expect(result.mapUrl).toContain("openstreetmap.org");
    expect(result.message).toContain("Siti Aminah");
    expect(result.message).toContain("Gunung Merapi");
    expect(result.message).toContain("pukul 17.00 WIB");
  });

  it("falls back to SAFE_AT_SHELTER when the event has no radius", async () => {
    const { repository, service } = build();
    repository.eventRow = null;

    const result = await service.confirmSafe(USER_ID, SESSION_ID, {
      latitude: -7.7,
      longitude: 110.6,
    });

    expect(result.safetyStatus).toBe("SAFE_AT_SHELTER");
    expect(result.title).toBe("bencana");
  });

  it("handles a concurrent confirmation by returning the resolved session", async () => {
    const { repository, service } = build();
    repository.resolveResult = null;
    repository.owner = session({ safety_status: "PENDING" });
    let calls = 0;
    repository.findSessionForUser = async () => {
      calls += 1;
      return calls === 1
        ? session({ safety_status: "PENDING" })
        : session({
            safety_status: "SAFE_EVACUATED",
            phase: "RESOLVED",
            confirmed_safe_at: "2026-12-13T10:00:00.000Z",
          });
    };
    repository.resolveSession = async () => null;

    const result = await service.confirmSafe(USER_ID, SESSION_ID, {
      latitude: -7.7,
      longitude: 110.6,
    });

    expect(result.alreadyResolved).toBe(true);
    expect(result.safetyStatus).toBe("SAFE_EVACUATED");
  });
});
