import { getMockFixture } from "./mockFixtures.js";
import type { Env } from "./types.js";

export const MAGMA_PATHS = {
  volcanoStatusDate: "/api/v2/volcano/list/status-date",
  earthquakeLatest: "/api/v2/earthquake-tsunami/latest",
  venLatest: "/api/v2/volcano/ven/latest",
  varLatest: "/api/v2/volcano/var",
  zoneLookup: "/api/public/geohazard/my-location",
} as const;

const TOKEN_KEY = "magma:bearer_token";
const TOKEN_EXPIRES_AT_KEY = "magma:token_expires_at";
const LOGIN_GUARD_KEY = "magma:login_guard";
const RETRY_AFTER_KEY = "magma:retry_after_until";

/** Login attempts are capped at 1 success/hour. */
const LOGIN_GUARD_SECONDS = 3600;
/** Refresh the cached token this long before its real expiry. */
const TOKEN_SAFETY_MARGIN_SECONDS = 24 * 3600;
/** Clamp KV TTL; re-login monthly is still far under the 1/hour limit. */
const MAX_TOKEN_TTL_SECONDS = 30 * 24 * 3600;
const MIN_TOKEN_TTL_SECONDS = 60;

export class MagmaError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "MagmaError";
  }
}

export class MagmaAuthError extends MagmaError {
  constructor(message: string, status?: number) {
    super(message, status);
    this.name = "MagmaAuthError";
  }
}

export class MagmaRateLimitError extends MagmaError {
  constructor(
    message: string,
    public readonly retryAfterSeconds: number,
  ) {
    super(message, 429);
    this.name = "MagmaRateLimitError";
  }
}

export interface MagmaDeps {
  fetchImpl?: typeof fetch;
  now?: () => number;
}

interface LoginResponse {
  token?: string;
  days_remaining?: number;
  expired_at?: string;
}

/**
 * Token lifetime is the `app_id` subscription (days), not the 1-hour login
 * limit. Cache it for its real lifetime (minus a safety margin) so we do not
 * re-login every hour.
 */
function computeTokenTtlSeconds(
  body: LoginResponse,
  nowMs: number,
): { ttl: number; expiresAtMs: number | null } {
  let expiresAtMs: number | null = null;

  if (
    typeof body.days_remaining === "number" &&
    Number.isFinite(body.days_remaining) &&
    body.days_remaining > 0
  ) {
    expiresAtMs = nowMs + body.days_remaining * 86_400_000;
  } else if (typeof body.expired_at === "string") {
    const parsed = Date.parse(`${body.expired_at.replace(" ", "T")}Z`);
    if (!Number.isNaN(parsed)) {
      expiresAtMs = parsed;
    }
  }

  if (expiresAtMs === null) {
    return { ttl: MAX_TOKEN_TTL_SECONDS, expiresAtMs: null };
  }

  const remaining = Math.floor((expiresAtMs - nowMs) / 1000);
  const ttl = Math.min(
    MAX_TOKEN_TTL_SECONDS,
    Math.max(MIN_TOKEN_TTL_SECONDS, remaining - TOKEN_SAFETY_MARGIN_SECONDS),
  );
  return { ttl, expiresAtMs };
}

/**
 * Returns a cached bearer token. In live mode, enforces at most one login
 * attempt per hour via a KV guard, even on failure, to avoid lockouts.
 */
export async function getMagmaToken(
  env: Env,
  deps: MagmaDeps = {},
): Promise<string> {
  if (env.MAGMA_MODE === "mock") {
    return "mock-bearer-token";
  }

  if (env.MAGMA_TOKEN) {
    return env.MAGMA_TOKEN;
  }

  const cached = await env.MAGMA_CACHE.get(TOKEN_KEY);
  if (cached) {
    return cached;
  }

  if (await env.MAGMA_CACHE.get(LOGIN_GUARD_KEY)) {
    throw new MagmaAuthError(
      "MAGMA login guard active (max 1 login/hour); refusing to login",
    );
  }

  if (!env.MAGMA_APP_ID || !env.MAGMA_SECRET_KEY) {
    throw new MagmaAuthError("MAGMA_APP_ID / MAGMA_SECRET_KEY are not configured");
  }

  const fetchImpl = deps.fetchImpl ?? fetch;
  const loginUrl = new URL("/api/login/stakeholder", env.MAGMA_API_BASE_URL);
  loginUrl.searchParams.set("app_id", env.MAGMA_APP_ID);
  loginUrl.searchParams.set("secret_key", env.MAGMA_SECRET_KEY);

  // Never log loginUrl: it carries secret_key in the query string.
  const response = await fetchImpl(loginUrl.toString(), { method: "POST" });

  await env.MAGMA_CACHE.put(LOGIN_GUARD_KEY, "1", {
    expirationTtl: LOGIN_GUARD_SECONDS,
  });

  if (!response.ok) {
    throw new MagmaAuthError(
      `MAGMA login failed (HTTP ${response.status})`,
      response.status,
    );
  }

  const body = (await response.json()) as LoginResponse;
  if (!body.token) {
    throw new MagmaAuthError("MAGMA login response did not include a token");
  }

  const nowMs = deps.now?.() ?? Date.now();
  const { ttl, expiresAtMs } = computeTokenTtlSeconds(body, nowMs);

  await env.MAGMA_CACHE.put(TOKEN_KEY, body.token, { expirationTtl: ttl });
  if (expiresAtMs !== null) {
    await env.MAGMA_CACHE.put(TOKEN_EXPIRES_AT_KEY, String(expiresAtMs), {
      expirationTtl: ttl,
    });
  }

  return body.token;
}

async function assertNotRateLimited(env: Env, deps: MagmaDeps): Promise<void> {
  const until = await env.MAGMA_CACHE.get(RETRY_AFTER_KEY);
  if (!until) {
    return;
  }
  const now = deps.now?.() ?? Date.now();
  if (Number(until) > now) {
    throw new MagmaRateLimitError(
      "MAGMA polling is paused until Retry-After elapses",
      Math.ceil((Number(until) - now) / 1000),
    );
  }
}

export async function fetchMagmaJson<T>(
  env: Env,
  path: string,
  deps: MagmaDeps = {},
): Promise<T> {
  if (env.MAGMA_MODE === "mock") {
    const fixture = getMockFixture(path);
    if (fixture === undefined) {
      throw new MagmaError(`No mock fixture registered for ${path}`);
    }
    return structuredClone(fixture) as T;
  }

  await assertNotRateLimited(env, deps);
  const token = await getMagmaToken(env, deps);
  const fetchImpl = deps.fetchImpl ?? fetch;
  const response = await fetchImpl(`${env.MAGMA_API_BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.status === 401 || response.status === 403) {
    await Promise.all([
      env.MAGMA_CACHE.delete(TOKEN_KEY),
      env.MAGMA_CACHE.delete(TOKEN_EXPIRES_AT_KEY),
    ]);
    throw new MagmaAuthError(
      `MAGMA auth error (HTTP ${response.status}); marking data stale`,
      response.status,
    );
  }

  if (response.status === 429) {
    const retryAfterSeconds = Number(response.headers.get("Retry-After") ?? "60");
    const now = deps.now?.() ?? Date.now();
    await env.MAGMA_CACHE.put(
      RETRY_AFTER_KEY,
      String(now + retryAfterSeconds * 1000),
      { expirationTtl: Math.max(1, retryAfterSeconds) },
    );
    throw new MagmaRateLimitError("MAGMA rate limited", retryAfterSeconds);
  }

  if (!response.ok) {
    throw new MagmaError(`MAGMA request failed (HTTP ${response.status})`, response.status);
  }

  return (await response.json()) as T;
}
