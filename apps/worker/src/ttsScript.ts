const LEVEL_LABEL: Record<number, string> = {
  1: "Normal",
  2: "Waspada",
  3: "Siaga",
  4: "Awas",
};

function spokenNumber(value: number): string {
  return String(value).replace(".", ",");
}

export interface VolcanoTtsInput {
  name: string;
  region: string;
  level: number;
  recommendation?: string | null;
}

/**
 * Deterministic TTS template (ADR-010). Never alters official levels/numbers.
 */
export function buildVolcanoTts(input: VolcanoTtsInput): string {
  const label = LEVEL_LABEL[input.level] ?? `Level ${input.level}`;
  const base = `Gunung ${input.name} di ${input.region} berstatus ${label} Level ${input.level}. Tetap tenang dan pantau arahan resmi PVMBG.`;
  return input.recommendation
    ? `${base} Rekomendasi resmi: ${input.recommendation}`
    : base;
}

export interface EarthquakeTtsInput {
  magnitude: number;
  depthKm: number;
  location: string;
  tsunamiPotential: boolean;
}

export function buildEarthquakeTts(input: EarthquakeTtsInput): string {
  const tsunami = input.tsunamiPotential
    ? "Gempa ini berpotensi tsunami, segera menjauhi pantai menuju tempat tinggi."
    : "Gempa ini tidak berpotensi tsunami.";
  return `Gempa magnitudo ${spokenNumber(input.magnitude)} terjadi di ${input.location}, kedalaman ${spokenNumber(input.depthKm)} kilometer. ${tsunami}`;
}
