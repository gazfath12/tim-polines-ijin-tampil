export type StageCode =
  | "STAGE_1"
  | "STAGE_2"
  | "STAGE_3"
  | "STAGE_4"
  | "STAGE_5"
  | "STAGE_6"
  | "STAGE_7"
  | "STAGE_8";

export type PhanduExpression =
  | "idle"
  | "informing"
  | "alert"
  | "critical"
  | "guiding"
  | "relieved"
  | "uncertain";

export interface StageDefinition {
  code: StageCode;
  category: "EARTHQUAKE" | "VOLCANO";
  shortLabel: string;
  label: string;
  symbol: string;
  bgClass: string;
  textClass: string;
  containerBgClass: string;
  containerTextClass: string;
  ringClass: string;
  expression: PhanduExpression;
}

export interface DisasterCardSummary {
  id: string;
  category: "VOLCANO" | "EARTHQUAKE";
  title: string;
  region: string;
  stageCode: StageCode;
  statusLabel: string;
  hazardRadiusKm: number;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  ttsScript: string;
  updatedAtWib: string;
}
