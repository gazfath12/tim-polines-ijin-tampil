export interface Env {
  MAGMA_CACHE: KVNamespace;
  MAGMA_MODE: "mock" | "live";
  MAGMA_API_BASE_URL: string;
  MAGMA_APP_ID?: string;
  MAGMA_SECRET_KEY?: string;
  /** Optional pre-issued token for local live testing (`scripts/magma-login.sh`). */
  MAGMA_TOKEN?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  AI_SIMPLIFIER_ENABLED?: string;
  STALE_AFTER_MINUTES?: string;
}
