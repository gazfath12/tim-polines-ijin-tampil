import { supabaseDisastersRepository } from "./disasters.repository.js";
import { DisastersService } from "./disasters.service.js";

export const disastersService = new DisastersService(supabaseDisastersRepository);
