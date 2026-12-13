import { describe, expect, it } from "vitest";
import {
  levelNameToNumber,
  levelNumberToName,
  mapEarthquakeStage,
  mapVolcanoStage,
} from "./stageMapper.js";

describe("stageMapper", () => {
  it("maps earthquakes by tsunami potential", () => {
    expect(mapEarthquakeStage(false).code).toBe("STAGE_1");
    expect(mapEarthquakeStage(false).symbol).toBe("≈");
    expect(mapEarthquakeStage(true).code).toBe("STAGE_2");
    expect(mapEarthquakeStage(true).symbol).toBe("🌊 !");
  });

  it("maps a normal volcano (stable vs de-escalating)", () => {
    expect(mapVolcanoStage(1, 1)).toMatchObject({ code: "STAGE_3", symbol: "•" });
    expect(mapVolcanoStage(4, 1)).toMatchObject({ code: "STAGE_3", symbol: "↓" });
  });

  it("maps Waspada escalation vs de-escalation", () => {
    expect(mapVolcanoStage(1, 2)).toMatchObject({ code: "STAGE_4", symbol: "↑" });
    expect(mapVolcanoStage(3, 2)).toMatchObject({ code: "STAGE_5", symbol: "↓" });
  });

  it("maps Siaga escalation vs de-escalation", () => {
    expect(mapVolcanoStage(2, 3)).toMatchObject({ code: "STAGE_6", symbol: "↑" });
    expect(mapVolcanoStage(4, 3)).toMatchObject({ code: "STAGE_7", symbol: "↓" });
  });

  it("maps Awas to STAGE_8", () => {
    expect(mapVolcanoStage(3, 4)).toMatchObject({ code: "STAGE_8", symbol: "↑ !" });
    expect(mapVolcanoStage(4, 4)).toMatchObject({ code: "STAGE_8" });
  });

  it("converts level names and numbers", () => {
    expect(levelNumberToName(3)).toBe("SIAGA");
    expect(levelNameToNumber("AWAS")).toBe(4);
    expect(levelNameToNumber("unknown")).toBeNull();
  });
});
