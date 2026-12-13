import { supabaseGeofenceRepository } from "./geofence.repository.js";
import { supabaseLocationsRepository } from "./locations.repository.js";
import { LocationsService } from "./locations.service.js";

export const locationsService = new LocationsService(
  supabaseLocationsRepository,
  supabaseGeofenceRepository,
);
