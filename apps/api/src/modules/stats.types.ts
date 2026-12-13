export interface SafeCountResult {
  safeCount: number;
  updatedAt: string | null;
}

export interface SafeCountResponse {
  regency: string;
  safe_count: number;
  updated_at: string | null;
}

export interface StatsRepository {
  countSafeByRegency(regency: string): Promise<SafeCountResult>;
}
