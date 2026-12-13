import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { signAuthToken } from "../../utils/jwt.js";

const app = createApp();
const token = signAuthToken("user-1");

describe("POST /api/v1/locations/heartbeat", () => {
  it("rejects requests without a token", async () => {
    const res = await request(app)
      .post("/api/v1/locations/heartbeat")
      .send({ latitude: -7.55, longitude: 110.45 });
    expect(res.status).toBe(401);
  });

  it("validates coordinates before touching the database", async () => {
    const res = await request(app)
      .post("/api/v1/locations/heartbeat")
      .set("Authorization", `Bearer ${token}`)
      .send({ latitude: 120, longitude: 110.45 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
