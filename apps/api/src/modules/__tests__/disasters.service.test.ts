import { describe, expect, it } from "vitest";
import { AppError } from "../../utils/errors.js";
import { DisastersService } from "../disasters.service.js";
import type {
  DisasterEventRow,
  DisastersRepository,
  ShelterRow,
} from "../disasters.types.js";

const NOW = new Date("2026-12-13T10:00:00.000Z");

function volcanoRow(overrides: Partial<DisasterEventRow> = {}): DisasterEventRow {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    magma_external_id: "MER",
    category: "VOLCANO",
    title: "Gunung Merapi",
    stage_code: "STAGE_4",
    magnitude: null,
    tsunami_potential: false,
    hazard_radius_km: 3,
    latitude: -7.5407,
    longitude: 110.4457,
    province_name: "DI Yogyakarta",
    regency_name: "Sleman",
    simplified_tts_script: "Gunung Merapi berstatus Waspada.",
    official_published_at: "2026-12-13T00:00:00.000Z",
    synced_at: "2026-12-13T09:59:00.000Z",
    is_demo: false,
    ...overrides,
  };
}

function earthquakeRow(
  overrides: Partial<DisasterEventRow> = {},
): DisasterEventRow {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    magma_external_id: "EQ-1201",
    category: "EARTHQUAKE",
    title: "Gempa M 5.2, Gunungkidul",
    stage_code: "STAGE_1",
    magnitude: 5.2,
    tsunami_potential: false,
    hazard_radius_km: 50,
    latitude: -8.03,
    longitude: 110.61,
    province_name: "DI Yogyakarta",
    regency_name: "Gunungkidul",
    simplified_tts_script: "Gempa magnitudo 5 koma 2.",
    official_published_at: "2026-12-13T09:00:00.000Z",
    synced_at: "2026-12-13T09:30:00.000Z",
    is_demo: false,
    ...overrides,
  };
}

function shelter(
  id: string,
  name: string,
  latitude: number,
  longitude: number,
): ShelterRow {
  return {
    id,
    name,
    province_name: "DI Yogyakarta",
    regency_name: "Sleman",
    latitude,
    longitude,
    capacity: 100,
  };
}

function repository(
  overrides: Partial<DisastersRepository> = {},
): DisastersRepository {
  return {
    listHomeVolcanoes: async () => [volcanoRow()],
    listHomeEarthquakes: async () => [earthquakeRow()],
    listMapVolcanoes: async () => [volcanoRow()],
    listMapEarthquakes: async () => [earthquakeRow()],
    findEventById: async () => volcanoRow(),
    listActiveShelters: async () => [],
    ...overrides,
  };
}

describe("DisastersService.homescreen", () => {
  it("separates volcanoes and earthquakes with coordinates", async () => {
    const service = new DisastersService(repository(), () => NOW);
    const result = await service.homescreen();

    expect(result.volcanoes).toHaveLength(1);
    expect(result.earthquakes).toHaveLength(1);
    expect(result.volcanoes[0]).toMatchObject({
      id: "11111111-1111-4111-8111-111111111111",
      region: "Sleman - DI Yogyakarta",
      stage_code: "STAGE_4",
      hazard_radius_km: 3,
      coordinates: { latitude: -7.5407, longitude: 110.4457 },
      is_demo: false,
    });
    expect(result.volcanoes[0]!.status_label).toContain("Waspada");
    expect(result.earthquakes[0]!.coordinates).toEqual({
      latitude: -8.03,
      longitude: 110.61,
    });
  });

  it("exposes the demo flag on homescreen, map, and TTS payloads", async () => {
    const demo = volcanoRow({
      id: "44444444-4444-4444-8444-444444444444",
      title: "[SIMULASI DEMO] Gunung Merapi AWAS (Level IV)",
      stage_code: "STAGE_8",
      is_demo: true,
    });
    const service = new DisastersService(
      repository({
        listHomeVolcanoes: async () => [demo],
        listMapVolcanoes: async () => [demo],
        findEventById: async () => demo,
      }),
      () => NOW,
    );

    const homescreen = await service.homescreen();
    const map = await service.satelliteLayers({});
    const tts = await service.tts(demo.id);

    expect(homescreen.volcanoes[0]?.is_demo).toBe(true);
    expect(map.events[0]?.is_demo).toBe(true);
    expect(tts.is_demo).toBe(true);
  });

  it("keeps missing coordinates as null instead of inventing a point", async () => {
    const service = new DisastersService(
      repository({
        listHomeVolcanoes: async () => [
          volcanoRow({ latitude: null, longitude: null }),
        ],
      }),
      () => NOW,
    );
    const result = await service.homescreen();
    expect(result.volcanoes[0]!.coordinates).toBeNull();
  });
});

describe("DisastersService.satelliteLayers", () => {
  it("focuses the requested event and sorts shelters by distance", async () => {
    const service = new DisastersService(
      repository({
        listActiveShelters: async () => [
          shelter("shelter-far", "Barak Jauh", -8.03, 110.61),
          shelter("shelter-near", "Barak Dekat", -7.54, 110.44),
        ],
      }),
      () => NOW,
    );

    const result = await service.satelliteLayers({
      event_id: "11111111-1111-4111-8111-111111111111",
    });

    expect(result.focus_event_id).toBe(
      "11111111-1111-4111-8111-111111111111",
    );
    expect(result.focus).toEqual({ latitude: -7.5407, longitude: 110.4457 });
    expect(result.evacuation_shelters.map((item) => item.id)).toEqual([
      "shelter-near",
      "shelter-far",
    ]);
    expect(result.evacuation_shelters[0]!.distance_km).toBeLessThan(1);
    expect(result.events[0]!).toMatchObject({
      category: "VOLCANO",
      stage_color_hex: "#EAB308",
      stage_symbol: "↑",
    });
  });

  it("uses lat/lng as the focus when provided", async () => {
    const service = new DisastersService(repository(), () => NOW);
    const result = await service.satelliteLayers({
      lat: -8.03,
      lng: 110.61,
    });
    expect(result.focus).toEqual({ latitude: -8.03, longitude: 110.61 });
    expect(result.focus_event_id).toBeNull();
  });

  it("returns 404 when event_id does not exist", async () => {
    const service = new DisastersService(
      repository({ findEventById: async () => null }),
      () => NOW,
    );

    await expect(
      service.satelliteLayers({
        event_id: "33333333-3333-4333-8333-333333333333",
      }),
    ).rejects.toMatchObject({ statusCode: 404, code: "EVENT_NOT_FOUND" });
  });
});

describe("DisastersService.tts", () => {
  it("returns the stored script and metadata", async () => {
    const service = new DisastersService(repository(), () => NOW);
    const result = await service.tts("11111111-1111-4111-8111-111111111111");

    expect(result).toMatchObject({
      category: "VOLCANO",
      stage_code: "STAGE_4",
      tts_script: "Gunung Merapi berstatus Waspada.",
    });
  });

  it("returns 404 when the event has no script", async () => {
    const service = new DisastersService(
      repository({
        findEventById: async () => volcanoRow({ simplified_tts_script: null }),
      }),
      () => NOW,
    );

    await expect(
      service.tts("11111111-1111-4111-8111-111111111111"),
    ).rejects.toMatchObject({ statusCode: 404, code: "TTS_NOT_AVAILABLE" });
  });

  it("throws AppError for a missing event", async () => {
    const service = new DisastersService(
      repository({ findEventById: async () => null }),
      () => NOW,
    );

    try {
      await service.tts("11111111-1111-4111-8111-111111111111");
      expect.fail("expected tts to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
    }
  });
});
