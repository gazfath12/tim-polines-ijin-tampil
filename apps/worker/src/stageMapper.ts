export type StageCode =
  | "STAGE_1"
  | "STAGE_2"
  | "STAGE_3"
  | "STAGE_4"
  | "STAGE_5"
  | "STAGE_6"
  | "STAGE_7"
  | "STAGE_8";

export type StageSymbol = "↑" | "↓" | "•" | "≈" | "🌊 !" | "↑ !";

export type PhanduExpression =
  | "idle"
  | "informing"
  | "alert"
  | "critical";

export interface StageMapping {
  code: StageCode;
  category: "EARTHQUAKE" | "VOLCANO";
  symbol: StageSymbol;
  expression: PhanduExpression;
  colorHex: string;
}

const STAGE_META: Record<StageCode, Omit<StageMapping, "code" | "symbol">> = {
  STAGE_1: { category: "EARTHQUAKE", expression: "informing", colorHex: "#8B5A2B" },
  STAGE_2: { category: "EARTHQUAKE", expression: "critical", colorHex: "#1D4ED8" },
  STAGE_3: { category: "VOLCANO", expression: "idle", colorHex: "#16A34A" },
  STAGE_4: { category: "VOLCANO", expression: "informing", colorHex: "#EAB308" },
  STAGE_5: { category: "VOLCANO", expression: "informing", colorHex: "#CA8A04" },
  STAGE_6: { category: "VOLCANO", expression: "alert", colorHex: "#F97316" },
  STAGE_7: { category: "VOLCANO", expression: "alert", colorHex: "#EA580C" },
  STAGE_8: { category: "VOLCANO", expression: "critical", colorHex: "#DC2626" },
};

function build(code: StageCode, symbol: StageSymbol): StageMapping {
  return { code, symbol, ...STAGE_META[code] };
}

export function mapEarthquakeStage(tsunamiPotential: boolean): StageMapping {
  return tsunamiPotential ? build("STAGE_2", "🌊 !") : build("STAGE_1", "≈");
}

export const VOLCANO_LEVEL_NAMES = [
  "NORMAL",
  "WASPADA",
  "SIAGA",
  "AWAS",
] as const;

export type VolcanoLevelName = (typeof VOLCANO_LEVEL_NAMES)[number];

export function levelNumberToName(level: number): VolcanoLevelName {
  return VOLCANO_LEVEL_NAMES[level - 1] ?? "NORMAL";
}

export function levelNameToNumber(
  name: string | null | undefined,
): number | null {
  if (!name) {
    return null;
  }
  const index = VOLCANO_LEVEL_NAMES.indexOf(name.toUpperCase() as VolcanoLevelName);
  return index >= 0 ? index + 1 : null;
}

export function normalizeLevel(level: number | null | undefined): number | null {
  if (level === null || level === undefined || Number.isNaN(level)) {
    return null;
  }
  const rounded = Math.round(level);
  return rounded < 1 || rounded > 4 ? null : rounded;
}

export function mapVolcanoStage(
  previousLevel: number | null | undefined,
  currentLevel: number,
): StageMapping {
  const current = normalizeLevel(currentLevel) ?? 1;
  const previous = normalizeLevel(previousLevel);

  switch (current) {
    case 1:
      return build("STAGE_3", previous !== null && previous > 1 ? "↓" : "•");
    case 2:
      return previous !== null && previous >= 3
        ? build("STAGE_5", "↓")
        : build("STAGE_4", "↑");
    case 3:
      return previous !== null && previous >= 4
        ? build("STAGE_7", "↓")
        : build("STAGE_6", "↑");
    case 4:
      return build("STAGE_8", "↑ !");
    default:
      return build("STAGE_3", "•");
  }
}
