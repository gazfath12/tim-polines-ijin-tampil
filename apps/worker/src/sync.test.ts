import { describe, expect, it } from "vitest";
import { resolveVolcanoCoordinates } from "./sync.js";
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
