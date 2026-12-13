import { describe, expect, it } from "vitest";
import { buildEarthquakeTts, buildVolcanoTts } from "./ttsScript.js";

describe("ttsScript (deterministic templates)", () => {
  it("describes a volcano without altering its level", () => {
    const text = buildVolcanoTts({
      name: "Merapi",
      region: "Sleman, DI Yogyakarta",
      level: 2,
    });
    expect(text).toContain("Gunung Merapi");
    expect(text).toContain("Waspada Level 2");
  });

  it("appends an official recommendation when available", () => {
    const text = buildVolcanoTts({
      name: "Merapi",
      region: "Sleman",
      level: 4,
      recommendation: "Tidak beraktivitas dalam radius 7 km.",
    });
    expect(text).toContain("Awas Level 4");
    expect(text).toContain("radius 7 km");
  });

  it("states tsunami potential for earthquakes", () => {
    const text = buildEarthquakeTts({
      magnitude: 5.2,
      depthKm: 10,
      location: "Gunungkidul",
      tsunamiPotential: false,
    });
    expect(text).toContain("magnitudo 5,2");
    expect(text).toContain("tidak berpotensi tsunami");
  });
});
