import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { signAuthToken } from "../../utils/jwt.js";

const app = createApp();
const token = signAuthToken("user-1");

describe("POST /api/v1/notifications/subscribe", () => {
  it("rejects requests without a token", async () => {
    const res = await request(app)
      .post("/api/v1/notifications/subscribe")
      .send({ endpoint: "https://push.example.com/abc", keys: { p256dh: "p", auth: "a" } });
    expect(res.status).toBe(401);
  });

  it("validates the subscription payload", async () => {
    const res = await request(app)
      .post("/api/v1/notifications/subscribe")
      .set("Authorization", `Bearer ${token}`)
      .send({ endpoint: "not-a-url", keys: { p256dh: "p", auth: "a" } });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("DELETE /api/v1/notifications/subscribe", () => {
  it("rejects requests without a token", async () => {
    const res = await request(app)
      .delete("/api/v1/notifications/subscribe")
      .send({ endpoint: "https://push.example.com/abc" });
    expect(res.status).toBe(401);
  });

  it("validates the endpoint", async () => {
    const res = await request(app)
      .delete("/api/v1/notifications/subscribe")
      .set("Authorization", `Bearer ${token}`)
      .send({ endpoint: "not-a-url" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});
