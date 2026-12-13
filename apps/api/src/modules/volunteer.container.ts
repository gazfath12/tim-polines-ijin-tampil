import { supabaseEvacuationRepository } from "./evacuation.repository.js";
import { VolunteerService } from "./volunteer.service.js";

export const volunteerService = new VolunteerService(
  supabaseEvacuationRepository,
);
