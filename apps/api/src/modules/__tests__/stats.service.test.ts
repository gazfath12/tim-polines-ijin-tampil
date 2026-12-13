import { describe, expect, it } from "vitest";
import { StatsService } from "../stats.service.js";
import type { StatsRepository } from "../stats.types.js";

describe("StatsService.safeCount", () => {
  it("returns the regency, safe count, and latest confirmation timestamp", async () => {
    const repository: StatsRepository = {
      async countSafeByRegency() {
        return { safeCount: 12, updatedAt: "2026-12-13T10:00:00.000Z" };
      },
    };
    const service = new StatsService(repository);

    await expect(service.safeCount("Sleman")).resolves.toEqual({
      regency: "Sleman",
      safe_count: 12,
      updated_at: "2026-12-13T10:00:00.000Z",
    });
  });
});
