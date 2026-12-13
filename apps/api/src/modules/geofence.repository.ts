import { supabase } from "../config/supabase.js";
import type { HazardRow } from "./locations.types.js";

export interface GeofenceRepository {
  checkUserHazardZones(
    longitude: number,
    latitude: number,
  ): Promise<HazardRow[]>;
}

export const supabaseGeofenceRepository: GeofenceRepository = {
  async checkUserHazardZones(
    longitude: number,
    latitude: number,
  ): Promise<HazardRow[]> {
    const { data, error } = await supabase.rpc("check_user_hazard_zones", {
      p_lon: longitude,
      p_lat: latitude,
    });

    if (error) {
      throw new Error(`check_user_hazard_zones failed: ${error.message}`);
    }
    return (data ?? []) as HazardRow[];
  },
};
