import type { EvacuationScenario } from "../utils/evacuationMath.js";
import type {
  HazardAssessment,
  HazardRow,
  StageCode,
} from "./locations.types.js";

export const TSUNAMI_ADVISORY_RADIUS_METERS = 150_000;
export const ERUPTION_NEAR_RADIUS_METERS = 7_000;

const MANDATORY_SEVERITY: Partial<Record<StageCode, number>> = {
  STAGE_8: 3,
  STAGE_6: 1,
  STAGE_2: 2,
};

export function scenarioForStage(
  stageCode: StageCode,
  distanceMeters: number | null,
): EvacuationScenario | null {
  if (stageCode === "STAGE_8") {
    return (distanceMeters ?? Number.POSITIVE_INFINITY) <
      ERUPTION_NEAR_RADIUS_METERS
      ? "ERUPTION_AWAS_NEAR"
      : "ERUPTION_AWAS_MID";
  }
  if (stageCode === "STAGE_6") {
    return "SIAGA_KRB3";
  }
  return null;
}

export function scenarioForEvent(
  stageCode: StageCode,
  distanceMeters: number | null,
  isDemo: boolean,
): EvacuationScenario | null {
  if (isDemo && stageCode === "STAGE_2") {
    return "TSUNAMI";
  }
  return scenarioForStage(stageCode, distanceMeters);
}

export function assessHazard(row: HazardRow): HazardAssessment {
  const base = {
    eventId: row.disaster_event_id,
    title: row.title,
    category: row.category,
    stageCode: row.stage_code,
    distanceMeters: row.distance_meters,
    hazardRadiusKm: row.hazard_radius_km,
    inRadius: row.in_radius,
    regencyName: row.regency_name,
    provinceName: row.province_name,
    tsunamiPotential: row.tsunami_potential,
    isDemo: row.is_demo,
  };

  if (row.is_demo && row.stage_code === "STAGE_2") {
    return {
      ...base,
      action: row.in_radius
        ? "MANDATORY_EVACUATION"
        : "CRITICAL_TSUNAMI_ADVISORY",
      scenario: row.in_radius ? "TSUNAMI" : null,
    };
  }

  if (row.tsunami_potential || row.stage_code === "STAGE_2") {
    const inAdvisoryZone =
      row.distance_meters !== null &&
      row.distance_meters <= TSUNAMI_ADVISORY_RADIUS_METERS;
    return {
      ...base,
      action: inAdvisoryZone ? "CRITICAL_TSUNAMI_ADVISORY" : "INFO",
      scenario: null,
    };
  }

  if (!row.in_radius) {
    return { ...base, action: "INFO", scenario: null };
  }

  switch (row.stage_code) {
    case "STAGE_8":
    case "STAGE_6":
      return {
        ...base,
        action: "MANDATORY_EVACUATION",
        scenario: scenarioForStage(row.stage_code, row.distance_meters),
      };
    case "STAGE_7":
    case "STAGE_5":
    case "STAGE_4":
      return { ...base, action: "WARNING", scenario: null };
    case "STAGE_1":
      return { ...base, action: "SELF_PROTECTION", scenario: null };
    default:
      return { ...base, action: "INFO", scenario: null };
  }
}

export function selectPrimaryMandatory(
  hazards: HazardAssessment[],
): HazardAssessment | null {
  let primary: HazardAssessment | null = null;
  let bestSeverity = 0;

  for (const hazard of hazards) {
    if (hazard.action !== "MANDATORY_EVACUATION") {
      continue;
    }
    const severity = MANDATORY_SEVERITY[hazard.stageCode] ?? 0;
    if (
      severity > bestSeverity ||
      (severity === bestSeverity && hazard.isDemo && primary?.isDemo !== true)
    ) {
      primary = hazard;
      bestSeverity = severity;
    }
  }
  return primary;
}
