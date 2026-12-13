import statusDate from "../fixtures/volcano-status-date.json";
import earthquakeLatest from "../fixtures/earthquake-latest.json";
import venLatest from "../fixtures/ven-latest.json";
import varLatest from "../fixtures/var-latest.json";
import zoneLookup from "../fixtures/zone-lookup.json";

/**
 * Mock payloads for MAGMA_MODE=mock. Kept in apps/worker because the worker is
 * the only component allowed to talk to MAGMA.
 */
export const MOCK_FIXTURES: Record<string, unknown> = {
  "/api/v2/volcano/list/status-date": statusDate,
  "/api/v2/earthquake-tsunami/latest": earthquakeLatest,
  "/api/v2/volcano/ven/latest": venLatest,
  "/api/v2/volcano/var": varLatest,
  "/api/public/geohazard/my-location": zoneLookup,
};

export function getMockFixture(path: string): unknown {
  const normalized = path.split("?")[0]?.replace(/\/+$/, "") ?? path;
  return MOCK_FIXTURES[normalized];
}
