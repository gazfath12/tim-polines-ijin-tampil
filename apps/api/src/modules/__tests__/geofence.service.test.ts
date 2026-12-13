import { describe, expect, it } from "vitest";
import {
  assessHazard,
  selectPrimaryMandatory,
} from "../geofence.service.js";
import type { HazardRow, StageCode } from "../locations.types.js";

function row(overrides: Partial<HazardRow> = {}): HazardRow {
  return {
    disaster_event_id: "event-1",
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

describe("assessHazard", () => {
  it("marks Awas inside the radius as mandatory near", () => {
    const result = assessHazard(row({ stage_code: "STAGE_8" }));
    expect(result.action).toBe("MANDATORY_EVACUATION");
    expect(result.scenario).toBe("ERUPTION_AWAS_NEAR");
  });

  it("marks Awas 7-20 km inside the radius as mandatory mid-range", () => {
    const result = assessHazard(
      row({ stage_code: "STAGE_8", distance_meters: 9_000 }),
    );
    expect(result.scenario).toBe("ERUPTION_AWAS_MID");
  });

  it("marks Siaga inside the radius as mandatory KRB III", () => {
    const result = assessHazard(
      row({ stage_code: "STAGE_6", hazard_radius_km: 5 }),
    );
    expect(result.action).toBe("MANDATORY_EVACUATION");
    expect(result.scenario).toBe("SIAGA_KRB3");
  });

  it("treats de-escalating and waspada stages as warnings", () => {
    for (const stage of ["STAGE_7", "STAGE_5", "STAGE_4"] as StageCode[]) {
      const result = assessHazard(
        row({ stage_code: stage, hazard_radius_km: 5 }),
      );
      expect(result.action).toBe("WARNING");
      expect(result.scenario).toBeNull();
    }
  });

  it("treats non-tsunami earthquakes inside the radius as self-protection", () => {
    const result = assessHazard(
      row({
        category: "EARTHQUAKE",
        stage_code: "STAGE_1",
        hazard_radius_km: 50,
        distance_meters: 20_000,
      }),
    );
    expect(result.action).toBe("SELF_PROTECTION");
    expect(result.scenario).toBeNull();
  });

  it("returns info for normal level or outside the radius", () => {
    expect(assessHazard(row({ stage_code: "STAGE_3", in_radius: true })).action).toBe(
      "INFO",
    );
    expect(assessHazard(row({ in_radius: false })).action).toBe("INFO");
  });

  it("returns a tsunami advisory within 150 km without a timer", () => {
    const result = assessHazard(
      row({
        category: "EARTHQUAKE",
        stage_code: "STAGE_2",
        tsunami_potential: true,
        hazard_radius_km: null,
        in_radius: false,
        distance_meters: 80_000,
      }),
    );
    expect(result.action).toBe("CRITICAL_TSUNAMI_ADVISORY");
    expect(result.scenario).toBeNull();
  });

  it("makes a demo tsunami mandatory inside its radius", () => {
    const result = assessHazard(
      row({
        category: "EARTHQUAKE",
        stage_code: "STAGE_2",
        tsunami_potential: true,
        hazard_radius_km: 150,
        in_radius: true,
        distance_meters: 80_000,
        is_demo: true,
      }),
    );
    expect(result.action).toBe("MANDATORY_EVACUATION");
    expect(result.scenario).toBe("TSUNAMI");
    expect(result.isDemo).toBe(true);
  });

  it("returns info for a tsunami event beyond the advisory radius", () => {
    const result = assessHazard(
      row({
        category: "EARTHQUAKE",
        stage_code: "STAGE_2",
        tsunami_potential: true,
        hazard_radius_km: null,
        in_radius: false,
        distance_meters: 300_000,
      }),
    );
    expect(result.action).toBe("INFO");
  });
});

describe("selectPrimaryMandatory", () => {
  it("prefers Awas over Siaga and ignores advisories", () => {
    const siaga = assessHazard(
      row({ disaster_event_id: "siaga", stage_code: "STAGE_6" }),
    );
    const awas = assessHazard(
      row({
        disaster_event_id: "awas",
        stage_code: "STAGE_8",
        distance_meters: 20_000,
      }),
    );
    const tsunami = assessHazard(
      row({
        disaster_event_id: "tsunami",
        category: "EARTHQUAKE",
        stage_code: "STAGE_2",
        tsunami_potential: true,
        hazard_radius_km: null,
        in_radius: false,
        distance_meters: 10_000,
      }),
    );

    expect(selectPrimaryMandatory([siaga, tsunami, awas])?.eventId).toBe("awas");
  });

  it("prefers the demo hazard when stages tie", () => {
    const real = assessHazard(
      row({ disaster_event_id: "real", stage_code: "STAGE_8" }),
    );
    const demo = assessHazard(
      row({
        disaster_event_id: "demo",
        stage_code: "STAGE_8",
        is_demo: true,
      }),
    );

    expect(selectPrimaryMandatory([real, demo])?.eventId).toBe("demo");
  });

  it("returns null when nothing is mandatory", () => {
    expect(
      selectPrimaryMandatory([assessHazard(row({ in_radius: false }))]),
    ).toBeNull();
  });
});
