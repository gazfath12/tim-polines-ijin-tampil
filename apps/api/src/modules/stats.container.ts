import { supabaseStatsRepository } from "./stats.repository.js";
import { StatsService } from "./stats.service.js";

export const statsService = new StatsService(supabaseStatsRepository);
