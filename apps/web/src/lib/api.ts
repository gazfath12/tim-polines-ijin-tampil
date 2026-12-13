"use client";

import type {
  ActiveEvacuationResponse,
  ApiErrorEnvelope,
  ApiErrorIssue,
  AuthSuccessResponse,
  AuthUser,
  ConfirmSafeResponse,
  Coordinates,
  DemoResetResponse,
  DemoTriggerRequest,
  DemoTriggerResponse,
  DisasterTtsResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  HeartbeatResponse,
  HomescreenResponse,
  LoginRequest,
  RegisterRequest,
  SafeCountResponse,
  SatelliteLayersResponse,
} from "@/types/phandu";

const RAW_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "https://phandu.talularp.my.id";

export const TOKEN_STORAGE_KEY = "phandu_token";
export const USER_STORAGE_KEY = "phandu_user";
export const LAST_SAFE_STORAGE_KEY = "phandu_last_safe_confirmation";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_REGEX.test(value));
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly issues?: ApiErrorIssue[];

  constructor(
    status: number,
    code: string,
    message: string,
    issues?: ApiErrorIssue[],
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function saveAuthSession(auth: AuthSuccessResponse): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, auth.token);
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(auth.user));
  window.localStorage.setItem("phandu_user_id", auth.user.id);
  window.localStorage.setItem("phandu_user_name", auth.user.fullName);
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
}

async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, auth = true, signal } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (auth) {
    const token = getAuthToken();
    if (!token) {
      throw new ApiClientError(
        401,
        "UNAUTHORIZED",
        "Sesi masuk belum tersedia. Silakan masuk terlebih dahulu.",
      );
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${RAW_BASE_URL}/api/v1${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "Tidak dapat terhubung ke server PHANDU.",
    );
  }

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const errEnv = payload as Partial<ApiErrorEnvelope> | null;
    const code = errEnv?.error?.code || `HTTP_${res.status}`;
    const issues = errEnv?.error?.issues;
    const firstIssueMsg = issues?.[0]?.message;
    const message =
      firstIssueMsg ||
      errEnv?.error?.message ||
      `Permintaan gagal (${res.status})`;

    if (res.status === 401 && auth) {
      clearAuthSession();
    }
    throw new ApiClientError(res.status, code, message, issues);
  }

  return payload as T;
}

// §2 Auth
export function apiRegister(
  payload: RegisterRequest,
): Promise<AuthSuccessResponse> {
  return apiRequest<AuthSuccessResponse>("/auth/register", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function apiLogin(payload: LoginRequest): Promise<AuthSuccessResponse> {
  return apiRequest<AuthSuccessResponse>("/auth/login", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

export function apiForgotPassword(
  payload: ForgotPasswordRequest,
): Promise<ForgotPasswordResponse> {
  return apiRequest<ForgotPasswordResponse>("/auth/forgot-password", {
    method: "POST",
    body: payload,
    auth: false,
  });
}

// §3 Homescreen & TTS
export function apiGetHomescreen(
  signal?: AbortSignal,
): Promise<HomescreenResponse> {
  return apiRequest<HomescreenResponse>("/homescreen", { signal });
}

export function apiGetDisasterTts(
  eventId: string,
  signal?: AbortSignal,
): Promise<DisasterTtsResponse> {
  return apiRequest<DisasterTtsResponse>(
    `/disasters/${encodeURIComponent(eventId)}/tts`,
    { signal },
  );
}

// §4 Lokasi & Geofencing
export function apiSendHeartbeat(
  coords: Coordinates,
  signal?: AbortSignal,
): Promise<HeartbeatResponse> {
  return apiRequest<HeartbeatResponse>("/locations/heartbeat", {
    method: "POST",
    body: {
      latitude: coords.latitude,
      longitude: coords.longitude,
    },
    signal,
  });
}

// §5 Peta
export function apiGetSatelliteLayers(
  params?: {
    eventId?: string | null;
    lat?: number | null;
    lng?: number | null;
  },
  signal?: AbortSignal,
): Promise<SatelliteLayersResponse> {
  const qs = new URLSearchParams();
  if (params?.eventId && isUuid(params.eventId)) {
    qs.set("event_id", params.eventId);
  }
  if (
    params?.lat !== null &&
    params?.lat !== undefined &&
    params?.lng !== null &&
    params?.lng !== undefined &&
    Number.isFinite(params.lat) &&
    Number.isFinite(params.lng)
  ) {
    qs.set("lat", String(params.lat));
    qs.set("lng", String(params.lng));
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<SatelliteLayersResponse>(
    `/map/satellite-layers${suffix}`,
    { signal },
  );
}

// §6 Evakuasi
export function apiGetActiveEvacuation(
  signal?: AbortSignal,
): Promise<ActiveEvacuationResponse> {
  return apiRequest<ActiveEvacuationResponse>("/evacuation/active", { signal });
}

export function apiConfirmSafe(
  sessionId: string,
  coords?: Coordinates | null,
): Promise<ConfirmSafeResponse> {
  const body =
    coords &&
    Number.isFinite(coords.latitude) &&
    Number.isFinite(coords.longitude)
      ? { latitude: coords.latitude, longitude: coords.longitude }
      : {};
  return apiRequest<ConfirmSafeResponse>(
    `/evacuation/${encodeURIComponent(sessionId)}/confirm-safe`,
    {
      method: "POST",
      body,
    },
  );
}

// §7 Statistik
export function apiGetSafeCount(
  regency: string,
  signal?: AbortSignal,
): Promise<SafeCountResponse> {
  const qs = new URLSearchParams({ regency: regency.slice(0, 100) });
  return apiRequest<SafeCountResponse>(`/stats/safe-count?${qs.toString()}`, {
    signal,
  });
}

// §8 Mode Demo
export function apiTriggerDemoDisaster(
  payload: DemoTriggerRequest = { scenario: "MERAPI_AWAS" },
): Promise<DemoTriggerResponse> {
  const body: DemoTriggerRequest = {
    scenario: payload.scenario ?? "MERAPI_AWAS",
  };
  if (
    payload.latitude !== undefined &&
    payload.longitude !== undefined &&
    Number.isFinite(payload.latitude) &&
    Number.isFinite(payload.longitude)
  ) {
    body.latitude = payload.latitude;
    body.longitude = payload.longitude;
  }
  return apiRequest<DemoTriggerResponse>("/demo/trigger-disaster", {
    method: "POST",
    body,
  });
}

export function apiResetDemo(): Promise<DemoResetResponse> {
  return apiRequest<DemoResetResponse>("/demo/reset", {
    method: "POST",
    body: {},
  });
}
