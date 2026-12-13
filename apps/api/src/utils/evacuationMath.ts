export type EvacuationScenario =
  | "TSUNAMI"
  | "ERUPTION_AWAS_NEAR"
  | "ERUPTION_AWAS_MID"
  | "SIAGA_KRB3";

export type AgeGroup = "VULNERABLE" | "ADULT";

export interface EvacuationTimerInput {
  /** User age in whole years. */
  ageYears: number;
  /** Hazard radius in kilometres (R_bahaya). */
  hazardRadiusKm: number;
  /** Current distance from the hazard source in kilometres (d_user). */
  distanceKm: number;
  scenario: EvacuationScenario;
}

export const MIN_TIMER_SECONDS = 600;
export const GRACE_PERIOD_SECONDS = 300;
export const DEMO_TIMER_SECONDS = 15;
export const DEMO_GRACE_PERIOD_SECONDS = 10;

/** Per PRD §3.6: 0.75 m/s for vulnerable groups, 1.00 m/s for adults. */
export const VULNERABLE_SPEED_MPS = 0.75;
export const ADULT_SPEED_MPS = 1.0;

const TIMER_CAP_SECONDS: Record<EvacuationScenario, number> = {
  TSUNAMI: 1200,
  ERUPTION_AWAS_NEAR: 1200,
  ERUPTION_AWAS_MID: 2100,
  SIAGA_KRB3: 2700,
};

export function isVulnerableAge(ageYears: number): boolean {
  return ageYears < 12 || ageYears >= 60;
}

export function classifyAge(ageYears: number): AgeGroup {
  return isVulnerableAge(ageYears) ? "VULNERABLE" : "ADULT";
}

export function walkingSpeedMps(ageYears: number): number {
  return isVulnerableAge(ageYears) ? VULNERABLE_SPEED_MPS : ADULT_SPEED_MPS;
}

/** d_keluar = max(0, R_bahaya - d_user), in metres. */
export function distanceToExitMeters(
  hazardRadiusKm: number,
  distanceKm: number,
): number {
  return Math.max(0, (hazardRadiusKm - distanceKm) * 1000);
}

/**
 * T_evak = min(cap, max(600, ceil(d_keluar / v_user))).
 */
export function evacuationTimerSeconds(input: EvacuationTimerInput): number {
  const speed = walkingSpeedMps(input.ageYears);
  const distanceMeters = distanceToExitMeters(
    input.hazardRadiusKm,
    input.distanceKm,
  );
  const rawSeconds = Math.ceil(distanceMeters / speed);
  const capSeconds = TIMER_CAP_SECONDS[input.scenario];

  return Math.min(capSeconds, Math.max(MIN_TIMER_SECONDS, rawSeconds));
}

export function graceExpiresAt(timerExpiresAt: Date): Date {
  return new Date(timerExpiresAt.getTime() + GRACE_PERIOD_SECONDS * 1000);
}

export function timerCapSeconds(scenario: EvacuationScenario): number {
  return TIMER_CAP_SECONDS[scenario];
}
