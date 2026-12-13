import { describe, expect, it } from "vitest";
import {
  normalizeVolcanoStatusResponse,
  resolveVolcanoCoordinates,
  volcanoUpsertRow,
} from "./sync.js";
import type { VolcanoReference } from "./sync.js";
import type { VolcanoStatusItem } from "./magmaTypes.js";

const baseItem: VolcanoStatusItem = {
  ga_code: "MER",
  ga_nama_gapi: "Merapi",
  ga_status: 4,
};

describe("resolveVolcanoCoordinates", () => {
  it("prefers coordinates carried by the MAGMA payload", () => {
    expect(
      resolveVolcanoCoordinates(
        { ...baseItem, ga_lat_gapi: -7.54, ga_lon_gapi: 110.446 },
        { latitude: -7.0, longitude: 110.0 },
      ),
    ).toEqual({ latitude: -7.54, longitude: 110.446 });
  });

  it("falls back to the static volcanoes reference", () => {
    expect(
      resolveVolcanoCoordinates(baseItem, {
        latitude: -7.5407,
        longitude: 110.4457,
      }),
    ).toEqual({ latitude: -7.5407, longitude: 110.4457 });
  });

  it("fills a missing coordinate from each source independently", () => {
    expect(
      resolveVolcanoCoordinates(
        { ...baseItem, ga_lat_gapi: -7.54 },
        { latitude: -7.0, longitude: 110.4457 },
      ),
    ).toEqual({ latitude: -7.54, longitude: 110.4457 });
  });

  it("returns nulls when neither source has coordinates", () => {
    expect(resolveVolcanoCoordinates(baseItem, null)).toEqual({
      latitude: null,
      longitude: null,
    });
  });
});

const referencesByName = new Map<string, VolcanoReference>([
  [
    "merapi",
    {
      ga_code: "MER",
      name: "Merapi",
      province_name: "DI Yogyakarta",
      regency_name: "Sleman",
      latitude: -7.542,
      longitude: 110.442,
    },
  ],
]);

describe("normalizeVolcanoStatusResponse", () => {
  it("flattens the live grouped status-date payload using volcano references", () => {
    const result = normalizeVolcanoStatusResponse(
      {
        url: "https://vsi.esdm.go.id/data/api/v2/volcano/list/status-date",
        latest: [
          {
            level: 4,
            status: "Level IV (Awas)",
            jumlah: 1,
            daftar_gunungapi: [{ name: "Merapi", date: "2026-12-13" }],
          },
        ],
      },
      referencesByName,
    );

    expect(result.missingNames).toEqual([]);
    expect(result.items).toEqual([
      {
        ga_code: "MER",
        ga_nama_gapi: "Merapi",
        ga_kab_gapi: "Sleman",
        ga_prov_gapi: "DI Yogyakarta",
        ga_lat_gapi: -7.542,
        ga_lon_gapi: 110.442,
        ga_status: 4,
        since: { date: "2026-12-13" },
      },
    ]);
  });

  it("passes through the legacy per-volcano data array", () => {
    const item: VolcanoStatusItem = {
      ga_code: "MER",
      ga_nama_gapi: "Merapi",
      ga_status: 2,
    };
    const result = normalizeVolcanoStatusResponse({ data: [item] }, referencesByName);
    expect(result).toEqual({ items: [item], missingNames: [] });
  });

  it("reports grouped names missing from the volcanoes table", () => {
    const result = normalizeVolcanoStatusResponse(
      {
        latest: [
          {
            level: 2,
            daftar_gunungapi: [{ name: "Tidak Dikenal", date: "2026-12-13" }],
          },
        ],
      },
      referencesByName,
    );
    expect(result.items).toEqual([]);
    expect(result.missingNames).toEqual(["Tidak Dikenal"]);
  });
});

describe("volcanoUpsertRow", () => {
  const syncedAt = new Date("2026-12-13T10:00:00.000Z");
  const references = new Map([
    ["MER", { latitude: -7.542, longitude: 110.442 }],
  ]);

  it("builds an Awas row with transition metadata", () => {
    const row = volcanoUpsertRow(
      {
        ga_code: "MER",
        ga_nama_gapi: "Merapi",
        ga_kab_gapi: "Sleman",
        ga_prov_gapi: "DI Yogyakarta",
        ga_status: 4,
      },
      syncedAt,
      references,
      3,
    );

    expect(row).toMatchObject({
      magma_external_id: "MER",
      current_level: "AWAS",
      previous_level: "SIAGA",
      stage_code: "STAGE_8",
      hazard_radius_km: 15,
      latitude: -7.542,
      longitude: 110.442,
      synced_at: "2026-12-13T10:00:00.000Z",
    });
  });

  it("treats a missing previous level as no transition", () => {
    const row = volcanoUpsertRow(
      { ga_code: "MER", ga_nama_gapi: "Merapi", ga_status: 2 },
      syncedAt,
      references,
      null,
    );

    expect(row).toMatchObject({
      previous_level: null,
      current_level: "WASPADA",
      stage_code: "STAGE_4",
      hazard_radius_km: 3,
    });
  });

  it("leaves non-Merapi hazard radius null", () => {
    const row = volcanoUpsertRow(
      { ga_code: "SMR", ga_nama_gapi: "Semeru", ga_status: 3 },
      syncedAt,
      new Map(),
      2,
    );

    expect(row.hazard_radius_km).toBeNull();
    expect(row.stage_code).toBe("STAGE_6");
  });
});
