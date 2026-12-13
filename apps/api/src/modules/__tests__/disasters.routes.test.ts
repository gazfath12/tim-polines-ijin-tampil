import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { signAuthToken } from "../../utils/jwt.js";

const app = createApp();
const token = signAuthToken("user-1");

describe("disaster read endpoints", () => {
  it("requires authentication for the homescreen", async () => {
    const res = await request(app).get("/api/v1/homescreen");
    expect(res.status).toBe(401);
  });

  it("rejects map queries with only one coordinate", async () => {
    const res = await request(app)
      .get("/api/v1/map/satellite-layers")
      .query({ lat: -7.54 })
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects an invalid event_id before querying the database", async () => {
    const res = await request(app)
      .get("/api/v1/map/satellite-layers")
      .query({ event_id: "not-a-uuid" })
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a non-UUID TTS path", async () => {
    const res = await request(app)
      .get("/api/v1/disasters/not-a-uuid/tts")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
