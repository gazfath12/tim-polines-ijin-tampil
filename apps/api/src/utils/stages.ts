export type StageCode =
  | "STAGE_1"
  | "STAGE_2"
  | "STAGE_3"
  | "STAGE_4"
  | "STAGE_5"
  | "STAGE_6"
  | "STAGE_7"
  | "STAGE_8";

export interface StageMeta {
  colorHex: string;
  symbol: string;
  statusLabel: string;
}

export const STAGE_META: Record<StageCode, StageMeta> = {
  STAGE_1: {
    colorHex: "#8B5A2B",
    symbol: "≈",
    statusLabel: "Gempa Bumi — Tidak Berpotensi Tsunami",
  },
  STAGE_2: {
    colorHex: "#1D4ED8",
    symbol: "🌊 !",
    statusLabel: "Gempa Bumi — Berpotensi Tsunami",
  },
  STAGE_3: {
    colorHex: "#16A34A",
    symbol: "•",
    statusLabel: "Normal (Level I) — Stabil",
  },
  STAGE_4: {
    colorHex: "#EAB308",
    symbol: "↑",
    statusLabel: "Waspada (Level II) — Naik dari Normal",
  },
  STAGE_5: {
    colorHex: "#CA8A04",
    symbol: "↓",
    statusLabel: "Waspada (Level II) — Turun dari Siaga",
  },
  STAGE_6: {
    colorHex: "#F97316",
    symbol: "↑",
    statusLabel: "Siaga (Level III) — Naik dari Waspada",
  },
  STAGE_7: {
    colorHex: "#EA580C",
    symbol: "↓",
    statusLabel: "Siaga (Level III) — Turun dari Awas",
  },
  STAGE_8: {
    colorHex: "#DC2626",
    symbol: "↑ !",
    statusLabel: "Awas (Level IV) — Naik dari Siaga / Stabil Awas",
  },
};

export function stageMeta(code: StageCode): StageMeta {
  return STAGE_META[code];
}
