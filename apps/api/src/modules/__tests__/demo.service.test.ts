import { describe, expect, it } from "vitest";
import { EvacuationService } from "../evacuation.service.js";
import type {
  EvacuationEventRow,
  EvacuationRepository,
  EvacuationSessionRow,
  MitigationGuideRow,
  ResolveSessionInput,
  RescueFeedUserRow,
} from "../evacuation.types.js";
import { DemoService } from "../demo.service.js";
import type {
  DemoEventInput,
  DemoEventRow,
  DemoRepository,
  DemoResetResponse,
  DemoSessionInput,
  DemoSessionResetInput,
  DemoSessionRow,
} from "../demo.types.js";

const NOW = new Date("2026-12-13T10:00:00.000Z");
const USER_ID = "33333333-3333-4333-8333-333333333333";
const EVENT_ID = "22222222-2222-4222-8222-222222222222";

class FakeDemoRepository implements DemoRepository {
  event: DemoEventRow | null = null;
  eventInputs: DemoEventInput[] = [];
  sessions: DemoSessionRow[] = [];
  created: DemoSessionInput[] = [];
  reset: DemoSessionResetInput[] = [];
  deleted = false;

  async upsertEvent(input: DemoEventInput): Promise<DemoEventRow> {
    this.eventInputs.push(input);
    this.event = {
      id: EVENT_ID,
      magma_external_id: input.magmaExternalId,
      title: input.title,
      category: input.category,
      stage_code: input.stageCode,
      magnitude: input.magnitude,
      tsunami_potential: input.tsunamiPotential,
      hazard_radius_km: input.hazardRadiusKm,
      latitude: input.latitude,
      longitude: input.longitude,
      province_name: input.provinceName,
      regency_name: input.regencyName,
      simplified_tts_script: input.ttsScript,
      official_published_at: input.publishedAt.toISOString(),
      synced_at: input.publishedAt.toISOString(),
      is_demo: true,
    };
    return this.event;
  }

  async findLatestSession(): Promise<DemoSessionRow | null> {
    return this.sessions.at(-1) ?? null;
  }

  async resetSession(input: DemoSessionResetInput): Promise<DemoSessionRow> {
    this.reset.push(input);
    const session: DemoSessionRow = {
      id: input.sessionId,
      disaster_event_id: EVENT_ID,
      phase: "PHASE_1_EVAC",
      safety_status: "PENDING",
      assigned_timer_seconds: input.timerSeconds,
      timer_expires_at: input.timerExpiresAt.toISOString(),
      grace_expires_at: input.graceExpiresAt.toISOString(),
    };
    this.sessions = this.sessions.map((item) =>
      item.id === input.sessionId ? session : item,
    );
    return session;
  }

  async createSession(input: DemoSessionInput): Promise<DemoSessionRow> {
    this.created.push(input);
    const session: DemoSessionRow = {
      id: `demo-session-${this.created.length}`,
      disaster_event_id: input.disasterEventId,
      phase: "PHASE_1_EVAC",
      safety_status: "PENDING",
      assigned_timer_seconds: input.timerSeconds,
      timer_expires_at: input.timerExpiresAt.toISOString(),
      grace_expires_at: input.graceExpiresAt.toISOString(),
    };
    this.sessions.push(session);
    return session;
  }

  async deleteDemoData(): Promise<DemoResetResponse> {
    this.deleted = true;
    return {
      deleted_events: this.event ? 1 : 0,
      deleted_sessions: this.sessions.length,
    };
  }
}

function evacSession(session: DemoSessionRow): EvacuationSessionRow {
  return {
    id: session.id,
    user_id: USER_ID,
    disaster_event_id: session.disaster_event_id,
    phase: session.phase,
    safety_status: session.safety_status,
    assigned_timer_seconds: session.assigned_timer_seconds,
    timer_expires_at: session.timer_expires_at,
    grace_expires_at: session.grace_expires_at,
    latitude: -7.55,
    longitude: 110.45,
    regency_snapshot: "Sleman",
    volunteer_dispatched: false,
    confirmed_safe_at: null,
    created_at: NOW.toISOString(),
  };
}

function evacEvent(event: DemoEventRow): EvacuationEventRow {
  return {
    id: event.id,
    title: event.title,
    category: event.category,
    stage_code: event.stage_code,
    hazard_radius_km: event.hazard_radius_km,
    latitude: event.latitude,
    longitude: event.longitude,
    province_name: event.province_name,
    regency_name: event.regency_name,
    official_published_at: event.official_published_at,
    synced_at: event.synced_at,
    is_demo: event.is_demo,
  };
}

class FakeEvacuationRepository implements EvacuationRepository {
  constructor(private readonly demo: FakeDemoRepository) {}

  async findActiveSession(): Promise<EvacuationSessionRow | null> {
    const latest = this.demo.sessions.at(-1);
    return latest ? evacSession(latest) : null;
  }

  async findSessionForUser(): Promise<EvacuationSessionRow | null> {
    return null;
  }

  async findEventById(): Promise<EvacuationEventRow | null> {
    return this.demo.event ? evacEvent(this.demo.event) : null;
  }

  async findUserContact() {
    return null;
  }

  async findGuide(): Promise<MitigationGuideRow | null> {
    return {
      stage_code: this.demo.event?.stage_code ?? "STAGE_8",
      category: this.demo.event?.category ?? "VOLCANO",
      title: "Panduan",
      steps: ["Langkah simulasi."],
      source: "PVMBG/BNPB",
    };
  }

  async resolveSession(
    _input: ResolveSessionInput,
  ): Promise<EvacuationSessionRow | null> {
    return null;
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
  const repository = new FakeDemoRepository();
  const evacuation = new EvacuationService(
    new FakeEvacuationRepository(repository),
    () => NOW,
  );
  const service = new DemoService(repository, evacuation, () => NOW);
  return { repository, service };
}

describe("DemoService.trigger", () => {
  it("creates an isolated Merapi Awas event with a 15s + 10s session", async () => {
    const { repository, service } = build();

    const result = await service.trigger(USER_ID, { scenario: "MERAPI_AWAS" });

    expect(repository.eventInputs[0]).toMatchObject({
      magmaExternalId: "DEMO-MERAPI-AWAS",
      stageCode: "STAGE_8",
      currentLevel: "AWAS",
    });
    expect(repository.eventInputs[0]?.title).toContain("[SIMULASI DEMO]");
    expect(repository.created[0]).toMatchObject({
      timerSeconds: 15,
      regencySnapshot: "Sleman",
    });
    expect(repository.created[0]?.timerExpiresAt.toISOString()).toBe(
      "2026-12-13T10:00:15.000Z",
    );
    expect(repository.created[0]?.graceExpiresAt.toISOString()).toBe(
      "2026-12-13T10:00:25.000Z",
    );
    expect(result).toMatchObject({
      simulation: true,
      scenario: "MERAPI_AWAS",
      event: { is_demo: true, stage_code: "STAGE_8" },
      evacuation: { active: true, isDemo: true, assignedTimerSeconds: 15 },
    });
  });

  it("creates an isolated tsunami event with the tsunami scenario", async () => {
    const { repository, service } = build();

    const result = await service.trigger(USER_ID, { scenario: "TSUNAMI" });

    expect(repository.eventInputs[0]).toMatchObject({
      magmaExternalId: "DEMO-TSUNAMI",
      stageCode: "STAGE_2",
      magnitude: 8,
      tsunamiPotential: true,
      hazardRadiusKm: 150,
    });
    expect(result.evacuation).toMatchObject({
      active: true,
      stageCode: "STAGE_2",
      scenario: "TSUNAMI",
      isDemo: true,
    });
  });

  it("resets an existing pending demo session instead of duplicating it", async () => {
    const { repository, service } = build();

    await service.trigger(USER_ID, { scenario: "MERAPI_AWAS" });
    await service.trigger(USER_ID, { scenario: "MERAPI_AWAS" });

    expect(repository.created).toHaveLength(1);
    expect(repository.reset).toHaveLength(1);
    expect(repository.sessions).toHaveLength(1);
    expect(repository.sessions[0]?.timer_expires_at).toBe(
      "2026-12-13T10:00:15.000Z",
    );
  });

  it("creates a fresh session after the previous demo was confirmed safe", async () => {
    const { repository, service } = build();
    await service.trigger(USER_ID, { scenario: "MERAPI_AWAS" });
    const previous = repository.sessions[0];
    if (previous) {
      previous.safety_status = "SAFE_AT_SHELTER";
      previous.phase = "RESOLVED";
    }

    await service.trigger(USER_ID, { scenario: "MERAPI_AWAS" });

    expect(repository.created).toHaveLength(2);
    expect(repository.reset).toHaveLength(0);
    expect(repository.sessions).toHaveLength(2);
  });

  it("never writes an official MAGMA external id", async () => {
    const { repository, service } = build();

    await service.trigger(USER_ID, { scenario: "MERAPI_AWAS" });
    await service.trigger(USER_ID, { scenario: "TSUNAMI" });

    expect(
      repository.eventInputs.every((input) =>
        input.magmaExternalId.startsWith("DEMO-"),
      ),
    ).toBe(true);
  });

  it("uses the requested coordinates when provided", async () => {
    const { repository, service } = build();

    await service.trigger(USER_ID, {
      scenario: "MERAPI_AWAS",
      latitude: -7.7,
      longitude: 110.6,
    });

    expect(repository.created[0]).toMatchObject({
      latitude: -7.7,
      longitude: 110.6,
    });
  });
});

describe("DemoService.reset", () => {
  it("deletes demo events and sessions", async () => {
    const { repository, service } = build();
    await service.trigger(USER_ID, { scenario: "MERAPI_AWAS" });

    const result = await service.reset();

    expect(repository.deleted).toBe(true);
    expect(result).toEqual({ deleted_events: 1, deleted_sessions: 1 });
  });
});
