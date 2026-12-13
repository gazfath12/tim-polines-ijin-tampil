import type { StatsRepository } from "./stats.types.js";

export class StatsService {
  constructor(private readonly repository: StatsRepository) {}

  async safeCount(regency: string) {
    const result = await this.repository.countSafeByRegency(regency);

    return {
      regency,
      safe_count: result.safeCount,
      updated_at: result.updatedAt
        ? new Date(result.updatedAt).toISOString()
        : null,
    };
  }
}
