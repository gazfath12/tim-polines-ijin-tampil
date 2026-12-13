import { describe, expect, it, vi } from "vitest";
import {
  fetchMagmaJson,
  getMagmaToken,
  MAGMA_PATHS,
  MagmaAuthError,
  MagmaRateLimitError,
} from "./magmaClient.js";
import type { Env } from "./types.js";

class MemoryKV {
  private store = new Map<string, string>();
  readonly ttls = new Map<string, number | undefined>();

  async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async put(
    key: string,
    value: string,
    options?: { expirationTtl?: number },
  ): Promise<void> {
    this.store.set(key, value);
    this.ttls.set(key, options?.expirationTtl);
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
    this.ttls.delete(key);
  }
}

function makeEnv(overrides: Partial<Env> = {}): Env {
  return {
    MAGMA_CACHE: new MemoryKV() as unknown as KVNamespace,
    MAGMA_MODE: "mock",
    MAGMA_API_BASE_URL: "https://vsi.esdm.go.id/data",
    ...overrides,
  };
}

describe("magmaClient", () => {
  it("serves the registered mock fixture in mock mode", async () => {
    const env = makeEnv();
    const data = await fetchMagmaJson<{ data: Array<{ ga_code: string }> }>(
      env,
      MAGMA_PATHS.volcanoStatusDate,
    );
    expect(data.data.some((item) => item.ga_code === "MER")).toBe(true);
  });

  it("rejects unknown mock paths", async () => {
    const env = makeEnv();
    await expect(fetchMagmaJson(env, "/api/v2/unknown")).rejects.toThrow(
      /No mock fixture/,
    );
  });

  it("logs in once and caches the bearer token", async () => {
    const kv = new MemoryKV();
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ token: "abc123" }), { status: 200 }),
    );
    const env = makeEnv({
      MAGMA_CACHE: kv as unknown as KVNamespace,
      MAGMA_MODE: "live",
      MAGMA_APP_ID: "app",
      MAGMA_SECRET_KEY: "secret",
    });

    expect(await getMagmaToken(env, { fetchImpl: fetchImpl as unknown as typeof fetch })).toBe("abc123");
    expect(await getMagmaToken(env, { fetchImpl: fetchImpl as unknown as typeof fetch })).toBe("abc123");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("caches a long-lived token for its real lifetime (clamped to 30 days)", async () => {
    const kv = new MemoryKV();
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ token: "abc", days_remaining: 624 }), {
        status: 200,
      }),
    );
    const env = makeEnv({
      MAGMA_CACHE: kv as unknown as KVNamespace,
      MAGMA_MODE: "live",
      MAGMA_APP_ID: "app",
      MAGMA_SECRET_KEY: "secret",
    });

    await getMagmaToken(env, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now: () => 0,
    });

    expect(kv.ttls.get("magma:bearer_token")).toBe(30 * 24 * 3600);
    expect(kv.ttls.get("magma:token_expires_at")).toBe(30 * 24 * 3600);
  });

  it("subtracts the 24h safety margin for a short-lived token", async () => {
    const kv = new MemoryKV();
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ token: "abc", days_remaining: 2 }), {
        status: 200,
      }),
    );
    const env = makeEnv({
      MAGMA_CACHE: kv as unknown as KVNamespace,
      MAGMA_MODE: "live",
      MAGMA_APP_ID: "app",
      MAGMA_SECRET_KEY: "secret",
    });

    await getMagmaToken(env, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now: () => 0,
    });

    expect(kv.ttls.get("magma:bearer_token")).toBe(2 * 86_400 - 86_400);
  });

  it("refuses to login while the hourly guard is active", async () => {
    const kv = new MemoryKV();
    await kv.put("magma:login_guard", "1");
    const env = makeEnv({
      MAGMA_CACHE: kv as unknown as KVNamespace,
      MAGMA_MODE: "live",
      MAGMA_APP_ID: "app",
      MAGMA_SECRET_KEY: "secret",
    });

    await expect(getMagmaToken(env)).rejects.toBeInstanceOf(MagmaAuthError);
  });

  it("honours Retry-After on 429", async () => {
    const kv = new MemoryKV();
    await kv.put("magma:bearer_token", "abc123");
    const fetchImpl = vi.fn(async () =>
      new Response("rate limited", {
        status: 429,
        headers: { "Retry-After": "30" },
      }),
    );
    const env = makeEnv({
      MAGMA_CACHE: kv as unknown as KVNamespace,
      MAGMA_MODE: "live",
    });

    await expect(
      fetchMagmaJson(env, MAGMA_PATHS.volcanoStatusDate, {
        fetchImpl: fetchImpl as unknown as typeof fetch,
      }),
    ).rejects.toBeInstanceOf(MagmaRateLimitError);
  });
});
