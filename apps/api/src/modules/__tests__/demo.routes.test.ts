import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { signAuthToken } from "../../utils/jwt.js";

const app = createApp();
const token = signAuthToken("user-1");

describe("POST /api/v1/demo/trigger-disaster", () => {
  it("rejects requests without a token", async () => {
    const res = await request(app)
      .post("/api/v1/demo/trigger-disaster")
      .send({ scenario: "MERAPI_AWAS" });
    expect(res.status).toBe(401);
  });

  it("rejects an unknown scenario", async () => {
    const res = await request(app)
      .post("/api/v1/demo/trigger-disaster")
      .set("Authorization", `Bearer ${token}`)
      .send({ scenario: "UNKNOWN" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a partial coordinate pair", async () => {
    const res = await request(app)
      .post("/api/v1/demo/trigger-disaster")
      .set("Authorization", `Bearer ${token}`)
      .send({ scenario: "MERAPI_AWAS", latitude: -7.55 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("POST /api/v1/demo/reset", () => {
  it("rejects requests without a token", async () => {
    const res = await request(app).post("/api/v1/demo/reset");
    expect(res.status).toBe(401);
  });
});
