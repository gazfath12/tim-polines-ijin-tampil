import { describe, expect, it } from "vitest";
import type { GeofenceRepository } from "../geofence.repository.js";
import { LocationsService } from "../locations.service.js";
import type {
  ActiveSessionRef,
  HazardRow,
  LocationInput,
  LocationsRepository,
  NewSessionInput,
  SessionLocationInput,
  SessionRef,
  UserBirthDate,
} from "../locations.types.js";

class FakeLocationsRepository implements LocationsRepository {
  user: UserBirthDate | null = { id: "user-1", birth_date: "1990-01-01" };
  existing: ActiveSessionRef | null = null;
  latest: ActiveSessionRef | null = null;
  locations: LocationInput[] = [];
  created: NewSessionInput[] = [];
  touched: Array<{ sessionId: string; input: SessionLocationInput }> = [];

  async findUserBirthDate(): Promise<UserBirthDate | null> {
    return this.user;
  }

  async insertLocation(input: LocationInput): Promise<void> {
    this.locations.push(input);
  }

  async findActiveSession(): Promise<ActiveSessionRef | null> {
    return this.existing;
  }

  async findLatestSessionForEvent(): Promise<ActiveSessionRef | null> {
    return this.latest;
  }

  async touchSession(
    sessionId: string,
    input: SessionLocationInput,
  ): Promise<void> {
    this.touched.push({ sessionId, input });
  }

  async createSession(input: NewSessionInput): Promise<SessionRef> {
    this.created.push(input);
    return { id: `session-${this.created.length}` };
  }
}

class FakeGeofenceRepository implements GeofenceRepository {
  rows: HazardRow[] = [];
  error: Error | null = null;

  async checkUserHazardZones(): Promise<HazardRow[]> {
    if (this.error) {
      throw this.error;
    }
    return this.rows;
  }
}

function hazard(overrides: Partial<HazardRow> = {}): HazardRow {
  return {
    disaster_event_id: "event-merapi",
    title: "Gunung Merapi",
    category: "VOLCANO",
    stage_code: "STAGE_8",
    distance_meters: 5_000,
    hazard_radius_km: 15,
    in_radius: true,
    regency_name: "Sleman",
    province_name: "DI Yogyakarta",
    tsunami_potential: false,
    is_demo: false,
    ...overrides,
  };
}

const NOW = new Date("2026-12-13T00:00:00.000Z");
const HEARTBEAT = { latitude: -7.55, longitude: 110.45 };

function build() {
  const repository = new FakeLocationsRepository();
  const geofence = new FakeGeofenceRepository();
  const service = new LocationsService(repository, geofence, () => NOW);
  return { repository, geofence, service };
}

describe("LocationsService.heartbeat", () => {
  it("persists the location but opens no session outside every radius", async () => {
    const { repository, geofence, service } = build();
    geofence.rows = [hazard({ in_radius: false })];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(repository.locations).toHaveLength(1);
    expect(result.hazards[0]?.action).toBe("INFO");
    expect(result.evacuation.active).toBe(false);
    expect(repository.created).toHaveLength(0);
  });

  it("opens a mandatory Awas session with the capped timer", async () => {
    const { repository, geofence, service } = build();
    geofence.rows = [hazard({ stage_code: "STAGE_8" })];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(result.evacuation).toMatchObject({
      active: true,
      sessionId: "session-1",
      stageCode: "STAGE_8",
      scenario: "ERUPTION_AWAS_NEAR",
      assignedTimerSeconds: 1200,
    });
    expect(repository.created).toHaveLength(1);
    expect(repository.created[0]?.timerExpiresAt.toISOString()).toBe(
      "2026-12-13T00:20:00.000Z",
    );
    expect(repository.created[0]?.graceExpiresAt.toISOString()).toBe(
      "2026-12-13T00:25:00.000Z",
    );
  });

  it("uses the vulnerable walking speed for children", async () => {
    const { repository, geofence, service } = build();
    repository.user = { id: "user-1", birth_date: "2016-01-01" };
    geofence.rows = [
      hazard({ stage_code: "STAGE_6", hazard_radius_km: 5, distance_meters: 4_500 }),
    ];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(result.evacuation).toMatchObject({
      active: true,
      assignedTimerSeconds: 667,
    });
  });

  it("uses the adult walking speed for adults", async () => {
    const { repository, geofence, service } = build();
    repository.user = { id: "user-1", birth_date: "1990-01-01" };
    geofence.rows = [
      hazard({ stage_code: "STAGE_6", hazard_radius_km: 5, distance_meters: 4_500 }),
    ];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(result.evacuation).toMatchObject({
      active: true,
      assignedTimerSeconds: 600,
    });
  });

  it("updates the existing pending session instead of duplicating it", async () => {
    const { repository, geofence, service } = build();
    repository.existing = {
      id: "session-existing",
      phase: "PHASE_1_EVAC",
      safety_status: "PENDING",
      assigned_timer_seconds: 900,
      timer_expires_at: "2026-12-13T00:15:00.000Z",
      grace_expires_at: "2026-12-13T00:20:00.000Z",
    };
    geofence.rows = [hazard()];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(result.evacuation).toMatchObject({
      active: true,
      sessionId: "session-existing",
      phase: "PHASE_1_EVAC",
      assignedTimerSeconds: 900,
      timerExpiresAt: "2026-12-13T00:15:00.000Z",
      graceExpiresAt: "2026-12-13T00:20:00.000Z",
    });
    expect(repository.created).toHaveLength(0);
    expect(repository.touched).toHaveLength(1);
  });

  it("reports the grace phase for an existing expired timer", async () => {
    const { repository, geofence, service } = build();
    repository.existing = {
      id: "session-grace",
      phase: "PHASE_2_GRACE",
      safety_status: "PENDING",
      assigned_timer_seconds: 900,
      timer_expires_at: "2026-12-12T23:59:00.000Z",
      grace_expires_at: "2026-12-13T00:04:00.000Z",
    };
    geofence.rows = [hazard()];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(result.evacuation).toMatchObject({
      active: true,
      sessionId: "session-grace",
      phase: "PHASE_2_GRACE",
      timerExpiresAt: "2026-12-12T23:59:00.000Z",
    });
  });

  it("selects the most severe mandatory hazard", async () => {
    const { geofence, service } = build();
    geofence.rows = [
      hazard({ disaster_event_id: "event-siaga", stage_code: "STAGE_6" }),
      hazard({ disaster_event_id: "event-awas", stage_code: "STAGE_8" }),
    ];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(result.evacuation).toMatchObject({
      active: true,
      disasterEventId: "event-awas",
    });
  });

  it("returns a tsunami advisory without opening a timer session", async () => {
    const { repository, geofence, service } = build();
    geofence.rows = [
      hazard({
        disaster_event_id: "event-quake",
        category: "EARTHQUAKE",
        stage_code: "STAGE_2",
        tsunami_potential: true,
        hazard_radius_km: null,
        in_radius: false,
        distance_meters: 80_000,
      }),
    ];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(result.hazards[0]?.action).toBe("CRITICAL_TSUNAMI_ADVISORY");
    expect(result.evacuation.active).toBe(false);
    expect(repository.created).toHaveLength(0);
  });

  it("uses the accelerated 15s + 10s timer for a demo hazard", async () => {
    const { repository, geofence, service } = build();
    geofence.rows = [hazard({ is_demo: true })];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(result.evacuation).toMatchObject({
      active: true,
      isDemo: true,
      assignedTimerSeconds: 15,
      timerExpiresAt: "2026-12-13T00:00:15.000Z",
      graceExpiresAt: "2026-12-13T00:00:25.000Z",
    });
    expect(repository.created).toHaveLength(1);
  });

  it("treats a demo tsunami as mandatory with the accelerated timer", async () => {
    const { geofence, service } = build();
    geofence.rows = [
      hazard({
        disaster_event_id: "demo-tsunami",
        category: "EARTHQUAKE",
        stage_code: "STAGE_2",
        tsunami_potential: true,
        hazard_radius_km: 150,
        distance_meters: 80_000,
        is_demo: true,
      }),
    ];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(result.evacuation).toMatchObject({
      active: true,
      isDemo: true,
      stageCode: "STAGE_2",
      scenario: "TSUNAMI",
      assignedTimerSeconds: 15,
    });
  });

  it("does not reopen a demo session after it was confirmed safe", async () => {
    const { repository, geofence, service } = build();
    repository.latest = {
      id: "session-demo-safe",
      phase: "RESOLVED",
      safety_status: "SAFE_AT_SHELTER",
      assigned_timer_seconds: 15,
      timer_expires_at: "2026-12-12T23:59:00.000Z",
      grace_expires_at: "2026-12-13T00:00:00.000Z",
    };
    geofence.rows = [hazard({ is_demo: true })];

    const result = await service.heartbeat("user-1", HEARTBEAT);

    expect(result.evacuation.active).toBe(false);
    expect(repository.created).toHaveLength(0);
  });

  it("rejects an unknown user", async () => {
    const { repository, service } = build();
    repository.user = null;

    await expect(service.heartbeat("ghost", HEARTBEAT)).rejects.toMatchObject({
      statusCode: 404,
      code: "USER_NOT_FOUND",
    });
  });

  it("maps a geofence outage to 503", async () => {
    const { geofence, service } = build();
    geofence.error = new Error("rpc down");

    await expect(service.heartbeat("user-1", HEARTBEAT)).rejects.toMatchObject({
      statusCode: 503,
      code: "GEOFENCE_UNAVAILABLE",
    });
  });
});
