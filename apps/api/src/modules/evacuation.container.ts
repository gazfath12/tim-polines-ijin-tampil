import { supabaseEvacuationRepository } from "./evacuation.repository.js";
import { EvacuationService } from "./evacuation.service.js";

export const evacuationService = new EvacuationService(
  supabaseEvacuationRepository,
);
