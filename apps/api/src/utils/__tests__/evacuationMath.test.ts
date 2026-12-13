import { describe, expect, it } from "vitest";
import {
  classifyAge,
  distanceToExitMeters,
  evacuationTimerSeconds,
  graceExpiresAt,
  MIN_TIMER_SECONDS,
  walkingSpeedMps,
} from "../evacuationMath.js";

describe("evacuationMath", () => {
  it("classifies vulnerable groups (<12 or >=60)", () => {
    expect(classifyAge(11)).toBe("VULNERABLE");
    expect(classifyAge(12)).toBe("ADULT");
    expect(classifyAge(59)).toBe("ADULT");
    expect(classifyAge(60)).toBe("VULNERABLE");
  });

  it("uses 0.75 m/s for vulnerable and 1.00 m/s for adults", () => {
    expect(walkingSpeedMps(10)).toBe(0.75);
    expect(walkingSpeedMps(60)).toBe(0.75);
    expect(walkingSpeedMps(30)).toBe(1.0);
  });

  it("never returns a negative exit distance", () => {
    expect(distanceToExitMeters(15, 8.4)).toBeCloseTo(6600);
    expect(distanceToExitMeters(3, 5)).toBe(0);
  });

  it("clamps to the 10 minute minimum", () => {
    expect(
      evacuationTimerSeconds({
        ageYears: 30,
        hazardRadiusKm: 15,
        distanceKm: 14.9,
        scenario: "ERUPTION_AWAS_MID",
      }),
    ).toBe(MIN_TIMER_SECONDS);
  });

  it("computes walking time for adults", () => {
    // 6600 m / 1.0 m/s = 6600 s -> capped at 2100 s (Awas mid)
    expect(
      evacuationTimerSeconds({
        ageYears: 30,
        hazardRadiusKm: 15,
        distanceKm: 8.4,
        scenario: "ERUPTION_AWAS_MID",
      }),
    ).toBe(2100);
  });

  it("applies the 20 minute cap for tsunami", () => {
    expect(
      evacuationTimerSeconds({
        ageYears: 30,
        hazardRadiusKm: 3,
        distanceKm: 0,
        scenario: "TSUNAMI",
      }),
    ).toBe(1200);
  });

  it("adds a 5 minute grace period", () => {
    const base = new Date("2026-12-13T00:00:00.000Z");
    expect(graceExpiresAt(base).getTime() - base.getTime()).toBe(300_000);
  });
});
