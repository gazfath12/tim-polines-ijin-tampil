#!/usr/bin/env node
/*
 * One-off operational checker for MAGMA Open API v2 endpoints used by PHANDU.
 * This is NOT runtime code. It is covered by ADR-012 (manual operational
 * scripts may call MAGMA); the worker remains the only runtime MAGMA egress.
 *
 * Usage:
 *   node scripts/check-magma-endpoints.mjs
 *   node scripts/check-magma-endpoints.mjs --save
 *   node scripts/check-magma-endpoints.mjs --only volcano/list
 *
 * Token resolution: MAGMA_TOKEN env -> apps/worker/.dev.vars -> token cache.
 * The token is never printed; only its length and SHA-256 fingerprint are shown.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEV_VARS = process.env.DEV_VARS ?? path.join(ROOT, "apps/worker/.dev.vars");
const OUT_DIR = process.env.MAGMA_CHECK_OUT ?? "/tmp/phandu-magma-check";
const DELAY_MS = Number(process.env.MAGMA_CHECK_DELAY_MS ?? "1500");
const DEFAULT_MAX_BYTES = 1_000_000;
const WMS_MAX_BYTES = 250_000;

const argv = process.argv.slice(2);
const SAVE_ALL = argv.includes("--save");
const ONLY = argValue("--only");

function argValue(flag) {
  const index = argv.indexOf(flag);
  return index >= 0 ? argv[index + 1] : undefined;
}

function readVar(file, key) {
  if (!fs.existsSync(file)) return undefined;
  const pattern = new RegExp(`^${key}=(.*)$`);
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(pattern);
    if (!match) continue;
    let value = match[1].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    return value;
  }
  return undefined;
}

function resolveToken() {
  const fromEnv = process.env.MAGMA_TOKEN?.trim();
  if (fromEnv) return { token: fromEnv, source: "env MAGMA_TOKEN" };

  const fromDevVars = readVar(DEV_VARS, "MAGMA_TOKEN");
  if (fromDevVars) return { token: fromDevVars, source: DEV_VARS };

  const cacheFile =
    process.env.MAGMA_TOKEN_FILE ??
    path.join(process.env.XDG_CACHE_HOME ?? path.join(process.env.HOME ?? "", ".cache"), "phandu/magma-token");
  if (fs.existsSync(cacheFile)) {
    return { token: fs.readFileSync(cacheFile, "utf8").replace(/\s+/g, ""), source: cacheFile };
  }

  throw new Error("No MAGMA token found (env, .dev.vars, or cache).");
}

const tokenInfo = resolveToken();
const BASE = (readVar(DEV_VARS, "MAGMA_API_BASE_URL") ?? "https://vsi.esdm.go.id/data").replace(/\/+$/, "");
const fingerprint = crypto.createHash("sha256").update(tokenInfo.token).digest("hex").slice(0, 12);

const today = new Date();
const toDate = new Date(today.getTime() - 86_400_000).toISOString().slice(0, 10);
const fromDate = new Date(today.getTime() - 30 * 86_400_000).toISOString().slice(0, 10);

const ctx = { responses: {}, arrays: {} };

function unwrapArray(value) {
  if (Array.isArray(value)) return value;
  if (value && Array.isArray(value.data)) return value.data;
  if (value && value.data && Array.isArray(value.data.data)) return value.data.data;
  return null;
}

function firstSegment(value) {
  if (typeof value !== "string") return undefined;
  return value.split("/").filter(Boolean).pop();
}

function enc(value) {
  return encodeURIComponent(String(value));
}

function pickVolcanoCode() {
  return ctx.varCode ?? ctx.volcanoCode ?? "MER";
}

const specs = [
  {
    name: "volcano/list",
    path: "/api/v2/volcano/list",
    validate: (body) => {
      const arr = unwrapArray(body);
      if (!arr) return ["expected array or data[]"];
      if (arr.length === 0) return ["empty list"];
      const warnings = [];
      if (!arr.every((item) => item && item.ga_code)) warnings.push("item missing ga_code");
      if (!arr.some((item) => item.ga_lat_gapi != null && item.ga_lon_gapi != null)) {
        warnings.push("no coordinates in list");
      }
      return warnings;
    },
  },
  {
    name: "volcano/list/status",
    path: "/api/v2/volcano/list/status",
    validate: (body) => (Array.isArray(body?.latest) ? [] : ["expected latest[]"]),
  },
  {
    name: "volcano/list/status-date",
    path: "/api/v2/volcano/list/status-date",
    validate: (body) => {
      if (Array.isArray(body?.latest)) {
        const warnings = [];
        if (!body.latest.every((item) => typeof item?.level === "number")) {
          warnings.push("grouped item missing level");
        }
        if (!body.latest.every((item) => Array.isArray(item?.daftar_gunungapi))) {
          warnings.push("grouped item missing daftar_gunungapi[]");
        }
        return warnings;
      }
      const arr = unwrapArray(body);
      if (!arr) return ["expected latest[] or data[]"];
      const warnings = [];
      if (!arr.every((item) => item && item.ga_code)) warnings.push("item missing ga_code");
      if (!arr.every((item) => item && typeof item.ga_status === "number")) {
        warnings.push("item missing numeric ga_status");
      }
      if (arr.some((item) => item && item.ga_lat_gapi != null)) {
        warnings.push("contains coordinates (documented as absent)");
      }
      return warnings;
    },
  },
  { name: "home/esdm", path: "/api/v2/home/esdm" },
  { name: "press-release", path: `/api/v2/press-release?limit=5` },
  {
    name: "press-release/detail",
    path: () => (ctx.pressRoute ? `/api/v2/press-release/${enc(ctx.pressRoute)}` : null),
    skip: "no route from press-release list",
    validate: (body) => (body?.success === true || body?.content ? [] : ["expected success or content"]),
  },
  {
    name: "volcano/var",
    path: "/api/v2/volcano/var",
    validate: (body) => {
      const arr = unwrapArray(body);
      if (!arr) return ["expected array"];
      const warnings = [];
      if (!arr.some((item) => item?.gunung_api?.code)) warnings.push("missing gunung_api.code");
      if (!arr.some((item) => item?.laporan_terakhir?.noticenumber)) {
        warnings.push("missing laporan_terakhir.noticenumber");
      }
      return warnings;
    },
  },
  { name: "volcano/var/history", path: () => `/api/v2/volcano/var/${enc(pickVolcanoCode())}?page=1` },
  {
    name: "volcano/var/detail",
    path: () =>
      ctx.varNotice
        ? `/api/v2/volcano/var/${enc(pickVolcanoCode())}/${enc(ctx.varNotice)}`
        : null,
    skip: "no noticenumber from volcano/var",
  },
  {
    name: "volcano/var/filter",
    path: () =>
      `/api/v2/volcano/var/filter?code=${enc(pickVolcanoCode())}&start_date=${fromDate}&end_date=${toDate}&page=1`,
    validate: (body) => (Array.isArray(body?.data) ? [] : ["expected flat pagination data[]"]),
  },
  { name: "volcano/ven", path: "/api/v2/volcano/ven?page=1" },
  {
    name: "volcano/ven/detail",
    path: () => (ctx.venId != null ? `/api/v2/volcano/ven/${enc(ctx.venId)}` : null),
    skip: "no id from volcano/ven",
  },
  {
    name: "volcano/ven/latest",
    path: "/api/v2/volcano/ven/latest",
    validate: (body) => {
      const data = body?.data ?? body;
      return data && (data.id != null || data.code_ga) ? [] : ["expected id/code_ga"];
    },
  },
  {
    name: "volcano/ven/filter",
    path: () =>
      `/api/v2/volcano/ven/filter?code=${enc(pickVolcanoCode())}&start_date=${fromDate}&end_date=${toDate}&page=1`,
  },
  { name: "volcano/vona", path: "/api/v2/volcano/vona?page=1" },
  { name: "volcano/vona/latest", path: "/api/v2/volcano/vona/latest" },
  {
    name: "volcano/vona/detail",
    path: () => (ctx.vonaUuid ? `/api/v2/volcano/vona/${enc(ctx.vonaUuid)}` : null),
    skip: "no uuid from volcano/vona",
  },
  {
    name: "volcano/vona/filter",
    path: () =>
      `/api/v2/volcano/vona/filter?code=${enc(pickVolcanoCode())}&start_date=${fromDate}&end_date=${toDate}&page=1`,
  },
  {
    name: "volcano/visual",
    path: () => `/api/v2/volcano/visual?volcano_code=${enc(process.env.MAGMA_CHECK_VISUAL_CODE ?? "KRA")}&page=0&size=5`,
    validate: (body) => (unwrapArray(body) ? [] : ["expected data.data[]"]),
  },
  {
    name: "volcano/visual/detail",
    path: () => (ctx.visualId ? `/api/v2/volcano/visual/${encodeURI(String(ctx.visualId))}/detail` : null),
    skip: "no id from volcano/visual",
  },
  {
    name: "volcano/helicorder",
    path: () => `/api/v2/volcano/helicorder?volcano_code=${enc(process.env.MAGMA_CHECK_HELICORDER_CODE ?? "AGU")}&page=0&size=5`,
    validate: (body) => (unwrapArray(body) ? [] : ["expected data.data[]"]),
  },
  {
    name: "volcano/helicorder/detail",
    path: () =>
      ctx.helicorderScnl ? `/api/v2/volcano/helicorder/${enc(ctx.helicorderScnl)}/detail` : null,
    skip: "no scnl from volcano/helicorder",
    validate: (body) => (body?.data?.scnl ? [] : ["expected data.scnl"]),
  },
  { name: "ground-movement", path: "/api/v2/ground-movement?page=1" },
  {
    name: "ground-movement/detail",
    path: () =>
      ctx.groundMovementId ? `/api/v2/ground-movement/${enc(ctx.groundMovementId)}` : null,
    skip: "no id from ground-movement",
    validate: (body) => (body?.data?.laporan ? [] : ["expected data.laporan"]),
  },
  { name: "ground-movement/latest", path: "/api/v2/ground-movement/latest" },
  {
    name: "ground-movement/filter",
    path: `/api/v2/ground-movement/filter?start_date=${fromDate}&end_date=${toDate}&page=1`,
  },
  { name: "earthquake-tsunami", path: "/api/v2/earthquake-tsunami?page=1" },
  {
    name: "earthquake-tsunami/detail",
    path: () =>
      ctx.earthquakeId != null ? `/api/v2/earthquake-tsunami/${enc(ctx.earthquakeId)}` : null,
    skip: "no id from earthquake-tsunami",
  },
  {
    name: "earthquake-tsunami/latest",
    path: "/api/v2/earthquake-tsunami/latest",
    validate: (body) => {
      const data = body?.data ?? body;
      if (!data) return ["expected object"];
      const warnings = [];
      if (data.magnitude == null) warnings.push("missing magnitude");
      if (data.berpotensi_tsunami == null) warnings.push("missing berpotensi_tsunami");
      return warnings;
    },
  },
  {
    name: "earthquake-tsunami/filter",
    path: `/api/v2/earthquake-tsunami/filter?start_date=${fromDate}&end_date=${toDate}&page=1`,
  },
  { name: "geohazard-dashboard/gunung-api", path: "/api/v2/geohazard-dashboard/gunung-api" },
  { name: "geohazard-dashboard/rektek", path: "/api/v2/geohazard-dashboard/rektek" },
  {
    name: "geohazard-dashboard/statistics",
    path: "/api/v2/geohazard-dashboard/statistics?period=7",
    validate: (body) =>
      ["var", "ven", "vona"].every((key) => typeof body?.[key] === "number")
        ? []
        : ["expected numeric var/ven/vona"],
  },
  {
    name: "area/provinces",
    path: "/api/v2/area/provinces",
    validate: (body) => {
      const arr = unwrapArray(body);
      if (!arr) return ["expected data[]"];
      return arr.every((item) => item?.id && item?.name) ? [] : ["item missing id/name"];
    },
  },
  {
    name: "area/cities",
    path: () => (ctx.provinceId ? `/api/v2/area/provinces/${enc(ctx.provinceId)}/cities` : null),
    skip: "no province id from area/provinces",
    validate: (body) => (unwrapArray(body) ? [] : ["expected data[]"]),
  },
  {
    name: "area/districts",
    path: () => (ctx.cityId ? `/api/v2/area/cities/${enc(ctx.cityId)}/districts` : null),
    skip: "no city id from area/cities",
    validate: (body) => (unwrapArray(body) ? [] : ["expected data[]"]),
  },
  {
    name: "public/geohazard/my-location",
    path: "/api/public/geohazard/my-location?lat=-7.54&lng=110.446",
    auth: false,
    validate: (body) => {
      const data = body?.data ?? body;
      if (!data) return ["expected data object"];
      return data.provinsi || data.kab_kota ? [] : ["missing provinsi/kab_kota"];
    },
  },
  {
    name: "public/geohazard/map-layer/layers",
    path: "/api/public/geohazard/map-layer/layers",
    auth: false,
  },
  {
    name: "public/geohazard/map-layer/wms",
    path: "/api/public/geohazard/map-layer/wms?service=WMS&request=GetCapabilities&version=1.1.1",
    auth: false,
    optional: true,
    expect: "xml",
    accept: "application/vnd.ogc.wms_xml, application/xml;q=0.9, */*;q=0.8",
    maxBytes: WMS_MAX_BYTES,
    validate: (body, text) => {
      if (!text || !/<\w*WMS_Capabilities|<\w*WMT_MS_Capabilities/.test(text)) {
        return ["expected WMS capabilities XML"];
      }
      return [];
    },
  },
  {
    name: "public/cap/feed",
    path: "/api/public/cap/feed",
    auth: false,
    expect: "xml",
    validate: (body, text) => (text && /<(feed|entry)\b/.test(text) ? [] : ["expected Atom feed"]),
  },
  {
    name: "public/cap/vona",
    path: () => (ctx.capVonaNotice ? `/api/public/cap/vona/${enc(ctx.capVonaNotice)}` : null),
    auth: false,
    expect: "xml",
    skip: "no VONA notice from CAP feed",
  },
  {
    name: "public/cap/vona/latest",
    path: () =>
      ctx.smithsonianId ? `/api/public/cap/vona/latest/${enc(ctx.smithsonianId)}` : null,
    auth: false,
    expect: "xml",
    skip: "no smithsonian_id from volcano/list",
  },
  {
    name: "public/cap/ven",
    path: () => (ctx.capVenUuid ? `/api/public/cap/ven/${enc(ctx.capVenUuid)}` : null),
    auth: false,
    expect: "xml",
    skip: "no VEN uuid from CAP feed",
  },
];

function capture(name, body, text) {
  if (body !== undefined) {
    ctx.responses[name] = body;
    const arr = unwrapArray(body);
    if (arr) ctx.arrays[name] = arr;

    if (name === "volcano/list" && arr) {
      const merapi = arr.find((item) => item?.ga_code === "MER");
      ctx.firstVolcanoCode = arr[0]?.ga_code;
      ctx.volcanoCode = merapi?.ga_code ?? arr[0]?.ga_code;
      ctx.smithsonianId = merapi?.smithsonian_id ?? arr[0]?.smithsonian_id;
    }
    if (name === "press-release" && arr) {
      const item = arr[0] ?? {};
      ctx.pressRoute = item.route ?? item.slug ?? firstSegment(item.url);
    }
    if (name === "volcano/var" && arr) {
      const item = arr.find((entry) => entry?.laporan_terakhir?.noticenumber);
      ctx.varCode = item?.gunung_api?.code ?? ctx.volcanoCode;
      ctx.varNotice = item?.laporan_terakhir?.noticenumber;
    }
    if (name === "volcano/ven" && arr) ctx.venId = arr[0]?.id;
    if (name === "volcano/ven/latest") {
      const data = body?.data ?? body;
      if (data?.id != null) ctx.venId = data.id;
      if (typeof data?.id === "string") ctx.capVenUuid = data.id;
    }
    if (name === "volcano/vona" && arr) ctx.vonaUuid = arr[0]?.uuid;
    if (name === "volcano/vona/latest") {
      const data = body?.data ?? body;
      if (data?.uuid) ctx.vonaUuid = data.uuid;
      if (data?.noticenumber) ctx.capVonaNotice = data.noticenumber;
    }
    if (name === "volcano/visual" && arr) ctx.visualId = arr[0]?.id;
    if (name === "volcano/helicorder" && arr) ctx.helicorderScnl = arr[0]?.scnl;
    if (name === "ground-movement" && arr) ctx.groundMovementId = arr[0]?.id;
    if (name === "earthquake-tsunami" && arr) ctx.earthquakeId = arr[0]?.id;
    if (name === "area/provinces" && arr) ctx.provinceId = arr[0]?.id;
    if (name === "area/cities" && arr) ctx.cityId = arr[0]?.id;
  }

  if (name === "public/cap/feed" && text) {
    const vona = text.match(/\/cap\/vona\/([^"'<>\s]+)/);
    const ven = text.match(/\/cap\/ven\/([^"'<>\s]+)/);
    if (vona) ctx.capVonaNotice = decodeURIComponent(vona[1]);
    if (ven) ctx.capVenUuid = decodeURIComponent(ven[1]);
  }
}

async function readLimited(response, maxBytes) {
  if (!response.body) return { buffer: Buffer.alloc(0), truncated: false };
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  let truncated = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    const remaining = maxBytes - total;
    if (value.length > remaining) {
      chunks.push(Buffer.from(value.subarray(0, remaining)));
      total += remaining;
      truncated = true;
      await reader.cancel().catch(() => {});
      break;
    }
    chunks.push(Buffer.from(value));
    total += value.length;
  }

  return { buffer: Buffer.concat(chunks), truncated };
}

function shapeOf(body) {
  if (Array.isArray(body)) {
    const item = body[0];
    if (item && typeof item === "object" && !Array.isArray(item)) {
      const keys = Object.keys(item).slice(0, 7).join(",");
      return `array(${body.length}) item{${keys}}`;
    }
    return `array(${body.length})`;
  }
  if (body === null) return "null";
  if (typeof body === "object") {
    const keys = Object.keys(body);
    const shown = keys.slice(0, 8).join(",");
    const nested = Array.isArray(body.data) ? ` data(${body.data.length})` : "";
    return `object{${shown}${keys.length > 8 ? ",..." : ""}}${nested}`;
  }
  return typeof body;
}

function xmlRoot(text) {
  const match = text.match(/<([A-Za-z_][\w:.-]*)/);
  return match ? `xml<${match[1]}>` : "xml";
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(spec) {
  const requestPath = typeof spec.path === "function" ? spec.path() : spec.path;
  if (!requestPath) {
    return { name: spec.name, status: "SKIP", note: spec.skip ?? "missing context" };
  }

  const url = requestPath.startsWith("http") ? requestPath : `${BASE}${requestPath}`;
  const accept =
    spec.accept ??
    (spec.expect === "xml"
      ? "application/atom+xml, application/xml;q=0.9, */*;q=0.8"
      : "application/json, */*;q=0.8");
  const headers = { Accept: accept };
  if (spec.auth !== false) headers.Authorization = `Bearer ${tokenInfo.token}`;

  let response;
  try {
    response = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  } catch (error) {
    return {
      name: spec.name,
      path: requestPath,
      status: "FAIL",
      note: `request error: ${error instanceof Error ? error.message : String(error)}`,
    };
  }

  const contentType = response.headers.get("content-type") ?? "";
  const type = contentType.split(";")[0].trim() || "-";
  const { buffer, truncated } = await readLimited(response, spec.maxBytes ?? DEFAULT_MAX_BYTES);
  const text = buffer.toString("utf8");
  let body;
  const expectsJson = (spec.expect ?? "json") === "json";
  const looksJson = /json/i.test(contentType) || /^\s*[\[{]/.test(text);

  if (expectsJson || looksJson) {
    try {
      body = JSON.parse(text);
    } catch {
      body = undefined;
    }
  }

  const warnings = [];
  if (truncated) warnings.push(`truncated at ${buffer.length} bytes`);
  if (expectsJson && body === undefined) warnings.push("invalid/missing JSON body");
  if (spec.expect === "xml" && !/xml|atom/i.test(contentType) && !/^\s*</.test(text)) {
    warnings.push(`expected XML, got ${type}`);
  }
  if (spec.expect === "image" && !/^image\//i.test(contentType)) {
    warnings.push(`expected image, got ${type}`);
  }
  if (response.status === 404) warnings.push("no data (404)");
  if (spec.validate) {
    try {
      warnings.push(...(spec.validate(body, text) ?? []));
    } catch (error) {
      warnings.push(`validator error: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  let shape = "-";
  if (body !== undefined) shape = shapeOf(body);
  else if (text) shape = xmlRoot(text);

  return {
    name: spec.name,
    path: requestPath,
    status: response.status,
    type,
    bytes: buffer.length,
    truncated,
    shape,
    warnings,
    body,
    text,
  };
}

function safeFilename(name) {
  return name.replace(/[^a-z0-9._-]+/gi, "-");
}

function saveBody(result) {
  if (result.body === undefined && !result.text) return undefined;
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const file = path.join(OUT_DIR, `${safeFilename(result.name)}.${result.body !== undefined ? "json" : "txt"}`);
  const content = result.body !== undefined ? JSON.stringify(result.body, null, 2) : result.text;
  fs.writeFileSync(file, content);
  return file;
}

function pad(value, width) {
  const text = String(value ?? "");
  return text.length >= width ? text.slice(0, width - 1) + "…" : text.padEnd(width);
}

async function main() {
  console.log(`MAGMA endpoint check: ${BASE}`);
  console.log(`Token: ${tokenInfo.token.length} chars, sha256:${fingerprint} (source: ${tokenInfo.source})`);
  console.log(`Delay: ${DELAY_MS}ms between requests; output: ${OUT_DIR}`);
  if (ONLY) console.log(`Filter: ${ONLY}`);
  console.log("");

  const selected = (ONLY ? specs.filter((spec) => spec.name.includes(ONLY)) : specs).filter(
    (spec) => !spec.optional || argv.includes("--include-optional"),
  );
  const results = [];
  let stopReason;

  for (const spec of selected) {
    const result = await request(spec);
    capture(spec.name, result.body, result.text);
    results.push(result);

    if (spec.auth !== false && (result.status === 401 || result.status === 403)) {
      stopReason = `auth error HTTP ${result.status}; stopping`;
      break;
    }
    if (result.status === 429) {
      stopReason = "rate limited HTTP 429; stopping";
      break;
    }

    if (result.status !== "SKIP") await sleep(DELAY_MS);
  }

  console.log(
    `${pad("ENDPOINT", 38)} ${pad("HTTP", 6)} ${pad("TYPE", 24)} ${pad("BYTES", 9)} SHAPE / NOTE`,
  );
  for (const result of results) {
    const note =
      result.status === "SKIP"
        ? result.note
        : [result.shape, ...(result.warnings ?? [])].filter(Boolean).join("; ");
    console.log(
      `${pad(result.name, 38)} ${pad(result.status, 6)} ${pad(result.type ?? "-", 24)} ${pad(
        result.status === "SKIP" ? "-" : result.bytes,
        9,
      )} ${note}`,
    );
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const result of results) {
    const interesting =
      SAVE_ALL ||
      result.status === "SKIP" ||
      result.status === "FAIL" ||
      (typeof result.status === "number" && (result.status < 200 || result.status >= 300)) ||
      (result.warnings?.length ?? 0) > 0;
    if (interesting && result.status !== "SKIP") {
      const file = saveBody(result);
      if (file) result.savedTo = file;
    }
  }

  const counts = { ok: 0, noData: 0, skipped: 0, failed: 0, warnings: 0 };
  for (const result of results) {
    if (result.status === "SKIP") counts.skipped += 1;
    else if (result.status === 404) counts.noData += 1;
    else if (typeof result.status === "number" && result.status >= 200 && result.status < 300) {
      counts.ok += 1;
    } else counts.failed += 1;
    counts.warnings += result.warnings?.length ?? 0;
  }

  const report = {
    base: BASE,
    checkedAt: new Date().toISOString(),
    token: { length: tokenInfo.token.length, sha256: fingerprint, source: tokenInfo.source },
    summary: counts,
    stopReason,
    results: results.map(({ body, text, ...rest }) => ({
      ...rest,
      savedTo: rest.savedTo,
    })),
  };
  const reportFile = path.join(OUT_DIR, "report.json");
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));

  console.log("");
  console.log(
    `Summary: ok=${counts.ok} warnings=${counts.warnings} no-data=${counts.noData} skipped=${counts.skipped} failed=${counts.failed}`,
  );
  if (stopReason) console.log(`Stopped: ${stopReason}`);
  console.log(`Report: ${reportFile}`);

  const problems = results.filter(
    (result) =>
      result.status === "FAIL" ||
      (typeof result.status === "number" && result.status >= 300 && result.status !== 404) ||
      (result.warnings?.length ?? 0) > 0,
  );
  if (problems.length > 0) {
    console.log("");
    console.log("Problems:");
    for (const problem of problems) {
      const detail =
        problem.status === "SKIP"
          ? problem.note
          : [...(problem.warnings ?? [])].join("; ") || `HTTP ${problem.status}`;
      console.log(`- ${problem.name}: ${detail}`);
      if (problem.savedTo) console.log(`  saved: ${problem.savedTo}`);
    }
  }
}

main().catch((error) => {
  console.error(`Fatal: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
