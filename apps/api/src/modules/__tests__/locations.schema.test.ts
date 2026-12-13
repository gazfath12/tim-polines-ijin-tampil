import { describe, expect, it } from "vitest";
import { heartbeatSchema } from "../locations.schema.js";

describe("heartbeatSchema", () => {
  it("accepts valid coordinates", () => {
    expect(
      heartbeatSchema.safeParse({ latitude: -7.55, longitude: 110.45 }).success,
    ).toBe(true);
  });

  it("accepts the coordinate bounds", () => {
    expect(
      heartbeatSchema.safeParse({ latitude: 90, longitude: 180 }).success,
    ).toBe(true);
    expect(
      heartbeatSchema.safeParse({ latitude: -90, longitude: -180 }).success,
    ).toBe(true);
  });

  it("rejects out-of-range coordinates", () => {
    expect(
      heartbeatSchema.safeParse({ latitude: 91, longitude: 110.45 }).success,
    ).toBe(false);
    expect(
      heartbeatSchema.safeParse({ latitude: -7.55, longitude: 181 }).success,
    ).toBe(false);
  });

  it("rejects missing or non-numeric coordinates", () => {
    expect(heartbeatSchema.safeParse({}).success).toBe(false);
    expect(
      heartbeatSchema.safeParse({ latitude: "-7.55", longitude: 110.45 })
        .success,
    ).toBe(false);
  });
});
