import type { SupabaseClient } from "@supabase/supabase-js";
import { sweepExpiredEvacuations } from "./deadManSweep.js";
import {
  fetchMagmaJson,
  MagmaAuthError,
  MagmaRateLimitError,
  MAGMA_PATHS,
  type MagmaDeps,
} from "./magmaClient.js";
import type {
  EarthquakeLatestData,
  EarthquakeLatestResponse,
  VolcanoStatusDatePayload,
  VolcanoStatusItem,
} from "./magmaTypes.js";
import {
  levelNameToNumber,
  levelNumberToName,
  mapEarthquakeStage,
  mapVolcanoStage,
  normalizeLevel,
} from "./stageMapper.js";
import { createSupabase } from "./supabase.js";
import { buildEarthquakeTts, buildVolcanoTts } from "./ttsScript.js";
import type { Env } from "./types.js";

export interface SyncDeps {
  fetchImpl?: typeof fetch;
  now?: () => Date;
}

function toMagmaDeps(deps: SyncDeps): MagmaDeps {
  return {
    fetchImpl: deps.fetchImpl,
    now: deps.now ? () => deps.now!().getTime() : undefined,
  };
}

type SyncStatus = "SUCCESS" | "ERROR" | "RATE_LIMITED";

const MERAPI_RADIUS_BY_LEVEL: Record<number, number> = {
  1: 1,
  2: 3,
  3: 5,
  4: 15,
};

function hazardRadiusForVolcano(code: string, level: number): number | null {
  if (code.toUpperCase() !== "MER") {
    return null;
  }
  return MERAPI_RADIUS_BY_LEVEL[normalizeLevel(level) ?? 1] ?? null;
}

function hazardRadiusForEarthquake(
  magnitude: number,
  tsunamiPotential: boolean,
): number | null {
  if (tsunamiPotential) {
    return null;
  }
  if (magnitude >= 6) {
    return 150;
  }
  if (magnitude >= 5) {
    return 50;
  }
  return null;
}

async function logSync(
  supabase: SupabaseClient | null,
  endpoint: string,
  status: SyncStatus,
  syncedAt: Date,
  message?: string,
): Promise<void> {
  if (!supabase) {
    return;
  }
  const { error } = await supabase.from("api_sync_logs").insert({
    endpoint,
    status,
    message: message ?? null,
    synced_at: syncedAt.toISOString(),
  });
  if (error) {
    console.error(`failed to write api_sync_logs for ${endpoint}: ${error.message}`);
  }
}

async function getPreviousLevels(
  supabase: SupabaseClient,
  externalIds: string[],
): Promise<Map<string, number | null>> {
  const previous = new Map<string, number | null>();
  if (externalIds.length === 0) {
    return previous;
  }

  const { data, error } = await supabase
    .from("disaster_events")
    .select("magma_external_id, current_level")
    .in("magma_external_id", externalIds);

  if (error) {
    throw new Error(`Failed to read previous volcano levels: ${error.message}`);
  }

  for (const row of data ?? []) {
    const externalId = row.magma_external_id as string;
    previous.set(
      externalId,
      levelNameToNumber(row.current_level as string | undefined),
    );
  }
  return previous;
}

export interface VolcanoCoordinates {
  latitude: number | null;
  longitude: number | null;
}

export function resolveVolcanoCoordinates(
  item: VolcanoStatusItem,
  reference: VolcanoCoordinates | null,
): VolcanoCoordinates {
  return {
    latitude: toNumber(item.ga_lat_gapi) ?? reference?.latitude ?? null,
    longitude: toNumber(item.ga_lon_gapi) ?? reference?.longitude ?? null,
  };
}

export interface VolcanoReference extends VolcanoCoordinates {
  ga_code: string;
  name: string;
  province_name: string | null;
  regency_name: string | null;
}

export interface VolcanoReferenceMaps {
  byCode: Map<string, VolcanoCoordinates>;
  byName: Map<string, VolcanoReference>;
}

export function normalizeVolcanoName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

async function loadVolcanoReferences(
  supabase: SupabaseClient,
): Promise<VolcanoReferenceMaps> {
  const { data, error } = await supabase
    .from("volcanoes")
    .select("ga_code, name, province_name, regency_name, latitude, longitude");

  if (error) {
    console.error(`failed to read volcano references: ${error.message}`);
    return { byCode: new Map(), byName: new Map() };
  }

  const byCode = new Map<string, VolcanoCoordinates>();
  const byName = new Map<string, VolcanoReference>();
  for (const row of data ?? []) {
    const code = row.ga_code as string;
    const coordinates = {
      latitude: toNumber(row.latitude as number | null),
      longitude: toNumber(row.longitude as number | null),
    };
    byCode.set(code, coordinates);
    const name = typeof row.name === "string" ? row.name : "";
    if (name) {
      byName.set(normalizeVolcanoName(name), {
        ga_code: code,
        name,
        province_name: (row.province_name as string | null) ?? null,
        regency_name: (row.regency_name as string | null) ?? null,
        ...coordinates,
      });
    }
  }
  return { byCode, byName };
}

export interface NormalizedVolcanoStatuses {
  items: VolcanoStatusItem[];
  missingNames: string[];
}

export function normalizeVolcanoStatusResponse(
  response: VolcanoStatusDatePayload,
  referencesByName: Map<string, VolcanoReference>,
): NormalizedVolcanoStatuses {
  if (Array.isArray(response)) {
    return { items: response, missingNames: [] };
  }

  if (Array.isArray(response.data) && response.data.length > 0) {
    return { items: response.data, missingNames: [] };
  }

  if (Array.isArray(response.latest)) {
    const items: VolcanoStatusItem[] = [];
    const missingNames: string[] = [];

    for (const group of response.latest) {
      const level = normalizeLevel(group.level);
      if (level === null) continue;

      for (const entry of group.daftar_gunungapi ?? []) {
        const name = typeof entry?.name === "string" ? entry.name : "";
        const reference = referencesByName.get(normalizeVolcanoName(name));
        if (!reference) {
          if (name) missingNames.push(name);
          continue;
        }

        items.push({
          ga_code: reference.ga_code,
          ga_nama_gapi: reference.name,
          ga_kab_gapi: reference.regency_name ?? undefined,
          ga_prov_gapi: reference.province_name ?? undefined,
          ga_lat_gapi: reference.latitude ?? undefined,
          ga_lon_gapi: reference.longitude ?? undefined,
          ga_status: level,
          since: entry.date ? { date: entry.date } : undefined,
        });
      }
    }

    return { items, missingNames };
  }

  throw new Error("Unexpected volcano/list/status-date response shape");
}

function regionLabel(item: VolcanoStatusItem): string {
  const parts = [item.ga_kab_gapi, item.ga_prov_gapi].filter(
    (part): part is string => Boolean(part),
  );
  return parts.length > 0 ? parts.join(", ") : "Indonesia";
}

export function volcanoUpsertRow(
  item: VolcanoStatusItem,
  syncedAt: Date,
  references: Map<string, VolcanoCoordinates>,
  previousLevel: number | null,
): Record<string, unknown> {
  const mapping = mapVolcanoStage(previousLevel, item.ga_status);
  const coordinates = resolveVolcanoCoordinates(
    item,
    references.get(item.ga_code) ?? null,
  );

  return {
    magma_external_id: item.ga_code,
    category: "VOLCANO",
    title: `Gunung ${item.ga_nama_gapi}`,
    previous_level:
      previousLevel !== null ? levelNumberToName(previousLevel) : null,
    current_level: levelNumberToName(item.ga_status),
    stage_code: mapping.code,
    magnitude: null,
    tsunami_potential: false,
    hazard_radius_km: hazardRadiusForVolcano(item.ga_code, item.ga_status),
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    province_name: item.ga_prov_gapi ?? null,
    regency_name: item.ga_kab_gapi ?? null,
    simplified_tts_script: buildVolcanoTts({
      name: item.ga_nama_gapi,
      region: regionLabel(item),
      level: item.ga_status,
    }),
    official_published_at: item.since?.date ?? null,
    synced_at: syncedAt.toISOString(),
  };
}

async function upsertVolcanoes(
  supabase: SupabaseClient,
  items: VolcanoStatusItem[],
  syncedAt: Date,
  references: Map<string, VolcanoCoordinates>,
): Promise<void> {
  if (items.length === 0) {
    return;
  }

  const previousLevels = await getPreviousLevels(
    supabase,
    items.map((item) => item.ga_code),
  );
  const rows = items.map((item) =>
    volcanoUpsertRow(
      item,
      syncedAt,
      references,
      previousLevels.get(item.ga_code) ?? null,
    ),
  );

  const { error } = await supabase
    .from("disaster_events")
    .upsert(rows, { onConflict: "magma_external_id" });

  if (error) {
    throw new Error(`Failed to upsert volcanoes: ${error.message}`);
  }
}

async function syncVolcanoes(
  env: Env,
  supabase: SupabaseClient | null,
  syncedAt: Date,
  deps: SyncDeps,
): Promise<void> {
  try {
    const response = await fetchMagmaJson<VolcanoStatusDatePayload>(
      env,
      MAGMA_PATHS.volcanoStatusDate,
      toMagmaDeps(deps),
    );

    if (!supabase) {
      await logSync(supabase, "volcano/list/status-date", "SUCCESS", syncedAt, "persistence skipped (no Supabase)");
      return;
    }

    const references = await loadVolcanoReferences(supabase);
    const grouped = !Array.isArray(response) && Array.isArray(response.latest);
    if (grouped && references.byName.size === 0) {
      throw new Error(
        "volcanoes table is empty; run scripts/inject-volcanoes.sh before live sync",
      );
    }

    const { items, missingNames } = normalizeVolcanoStatusResponse(
      response,
      references.byName,
    );

    if (missingNames.length > 0) {
      console.warn(
        `status-date names missing from volcanoes (${missingNames.length}): ${missingNames.slice(0, 10).join(", ")}`,
      );
    }
    if (items.length === 0) {
      throw new Error("No volcano statuses normalized from MAGMA response");
    }

    await upsertVolcanoes(supabase, items, syncedAt, references.byCode);

    await logSync(supabase, "volcano/list/status-date", "SUCCESS", syncedAt);
  } catch (error) {
    const status: SyncStatus =
      error instanceof MagmaRateLimitError ? "RATE_LIMITED" : "ERROR";
    const message =
      error instanceof Error ? error.message : "Unknown MAGMA sync error";
    if (error instanceof MagmaAuthError) {
      console.error("MAGMA auth error; data marked stale, no retry loop");
    }
    await logSync(supabase, "volcano/list/status-date", status, syncedAt, message);
    throw error;
  }
}

function toNumber(value: number | string | null | undefined): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

async function upsertEarthquake(
  supabase: SupabaseClient,
  data: EarthquakeLatestData,
  syncedAt: Date,
): Promise<void> {
  const magnitude = toNumber(data.magnitude);
  const depthKm = toNumber(data.kedalaman);
  const latitude = toNumber(data.latitude);
  const longitude = toNumber(data.longitude);
  const tsunamiPotential = Boolean(data.berpotensi_tsunami);
  const mapping = mapEarthquakeStage(tsunamiPotential);
  const location =
    data.lokasi ?? data.kota_terdekat ?? data.judul ?? "Indonesia";

  if (magnitude === null || depthKm === null) {
    throw new Error("Earthquake payload is missing magnitude or depth");
  }

  const externalId = `EQ-${data.id ?? data.local_datetime ?? syncedAt.getTime()}`;

  const { error } = await supabase.from("disaster_events").upsert(
    {
      magma_external_id: externalId,
      category: "EARTHQUAKE",
      title: data.judul ?? `Gempa M ${magnitude} - ${location}`,
      previous_level: null,
      current_level: null,
      stage_code: mapping.code,
      magnitude,
      tsunami_potential: tsunamiPotential,
      hazard_radius_km: hazardRadiusForEarthquake(magnitude, tsunamiPotential),
      latitude,
      longitude,
      province_name: null,
      regency_name: data.kota_terdekat ?? null,
      simplified_tts_script: buildEarthquakeTts({
        magnitude,
        depthKm,
        location,
        tsunamiPotential,
      }),
      official_published_at: data.local_datetime ?? data.date ?? null,
      synced_at: syncedAt.toISOString(),
    },
    { onConflict: "magma_external_id" },
  );

  if (error) {
    throw new Error(`Failed to upsert earthquake ${externalId}: ${error.message}`);
  }
}

async function syncEarthquake(
  env: Env,
  supabase: SupabaseClient | null,
  syncedAt: Date,
  deps: SyncDeps,
): Promise<void> {
  try {
    const response = await fetchMagmaJson<EarthquakeLatestResponse>(
      env,
      MAGMA_PATHS.earthquakeLatest,
      toMagmaDeps(deps),
    );

    if (!response.data) {
      await logSync(supabase, "earthquake-tsunami/latest", "SUCCESS", syncedAt, "no data");
      return;
    }
    if (!supabase) {
      await logSync(supabase, "earthquake-tsunami/latest", "SUCCESS", syncedAt, "persistence skipped (no Supabase)");
      return;
    }

    await upsertEarthquake(supabase, response.data, syncedAt);
    await logSync(supabase, "earthquake-tsunami/latest", "SUCCESS", syncedAt);
  } catch (error) {
    const status: SyncStatus =
      error instanceof MagmaRateLimitError ? "RATE_LIMITED" : "ERROR";
    const message =
      error instanceof Error ? error.message : "Unknown MAGMA sync error";
    await logSync(supabase, "earthquake-tsunami/latest", status, syncedAt, message);
    throw error;
  }
}

/**
 * One cron tick: centralised MAGMA sync (priority 1) + Dead-Man's Switch sweep.
 * Each task is isolated so a MAGMA failure never blocks the sweep.
 */
export async function runScheduledSync(
  env: Env,
  deps: SyncDeps = {},
): Promise<void> {
  const syncedAt = deps.now?.() ?? new Date();
  const supabase = createSupabase(env);

  const tasks: Array<[string, () => Promise<void>]> = [
    ["volcano/list/status-date", () => syncVolcanoes(env, supabase, syncedAt, deps)],
    ["earthquake-tsunami/latest", () => syncEarthquake(env, supabase, syncedAt, deps)],
  ];

  for (const [label, task] of tasks) {
    try {
      await task();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown sync error";
      console.error(`sync task ${label} failed: ${message}`);
    }
  }

  try {
    await sweepExpiredEvacuations(env);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown sweep error";
    console.error(`dead-man switch sweep failed: ${message}`);
  }
}
