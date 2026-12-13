import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { signAuthToken } from "../../utils/jwt.js";

const app = createApp();
const token = signAuthToken("user-1");
const SESSION_ID = "11111111-1111-4111-8111-111111111111";

describe("GET /api/v1/evacuation/active", () => {
  it("rejects requests without a token", async () => {
    const res = await request(app).get("/api/v1/evacuation/active");
    expect(res.status).toBe(401);
  });
});

describe("POST /api/v1/evacuation/:sessionId/confirm-safe", () => {
  it("validates the session UUID before touching the database", async () => {
    const res = await request(app)
      .post("/api/v1/evacuation/not-a-uuid/confirm-safe")
      .set("Authorization", `Bearer ${token}`)
      .send({ latitude: -7.55, longitude: 110.45 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a partial coordinate pair", async () => {
    const res = await request(app)
      .post(`/api/v1/evacuation/${SESSION_ID}/confirm-safe`)
      .set("Authorization", `Bearer ${token}`)
      .send({ latitude: -7.55 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("GET /api/v1/volunteer/rescue-feed", () => {
  it("requires a volunteer role", async () => {
    const res = await request(app)
      .get("/api/v1/volunteer/rescue-feed")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
  });
});

describe("GET /api/v1/stats/safe-count", () => {
  it("requires authentication", async () => {
    const res = await request(app).get(
      "/api/v1/stats/safe-count?regency=Sleman",
    );
    expect(res.status).toBe(401);
  });

  it("validates the regency query", async () => {
    const res = await request(app)
      .get("/api/v1/stats/safe-count")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
