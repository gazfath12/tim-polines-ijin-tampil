import { supabaseGeofenceRepository } from "./geofence.repository.js";
import { supabaseLocationsRepository } from "./locations.repository.js";
import { LocationsService } from "./locations.service.js";
import { notificationsService } from "./notifications.container.js";
import { createEvacuationNotifier } from "./evacuationNotifier.js";

export const locationsService = new LocationsService(
  supabaseLocationsRepository,
  supabaseGeofenceRepository,
  () => new Date(),
  createEvacuationNotifier(notificationsService),
);
