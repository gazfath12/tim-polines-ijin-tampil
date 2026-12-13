import { haversineKm } from "../utils/geo.js";
import { AppError } from "../utils/errors.js";
import { stageMeta } from "../utils/stages.js";
import type {
  DisasterCoordinates,
  DisasterEventRow,
  DisastersRepository,
  HomescreenDisasterItem,
  HomescreenResponse,
  MapEventItem,
  MapShelterItem,
  SatelliteLayersQuery,
  SatelliteLayersResponse,
  TtsResponse,
} from "./disasters.types.js";

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function coordinatesOf(row: DisasterEventRow): DisasterCoordinates | null {
  const latitude = toNumber(row.latitude);
  const longitude = toNumber(row.longitude);
  if (latitude === null || longitude === null) {
    return null;
  }
  return { latitude, longitude };
}

function regionLabel(row: DisasterEventRow): string {
  const parts = [row.regency_name, row.province_name].filter(
    (part): part is string => Boolean(part),
  );
  return parts.length > 0 ? parts.join(" - ") : "Indonesia";
}

function toHomescreenItem(row: DisasterEventRow): HomescreenDisasterItem {
  return {
    id: row.id,
    title: row.title,
    region: regionLabel(row),
    stage_code: row.stage_code,
    status_label: stageMeta(row.stage_code).statusLabel,
    hazard_radius_km: toNumber(row.hazard_radius_km),
    coordinates: coordinatesOf(row),
    simplified_tts_script: row.simplified_tts_script,
    is_demo: row.is_demo,
  };
}

function toMapEvent(row: DisasterEventRow): MapEventItem {
  const meta = stageMeta(row.stage_code);
  return {
    ...toHomescreenItem(row),
    category: row.category,
    stage_color_hex: meta.colorHex,
    stage_symbol: meta.symbol,
    magnitude: toNumber(row.magnitude),
    tsunami_potential: row.tsunami_potential,
    official_published_at: row.official_published_at,
    synced_at: row.synced_at,
  };
}

function roundDistance(distanceKm: number): number {
  return Math.round(distanceKm * 100) / 100;
}

export class DisastersService {
  constructor(
    private readonly repository: DisastersRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async homescreen(): Promise<HomescreenResponse> {
    const now = this.now();
    const [volcanoes, earthquakes] = await Promise.all([
      this.repository.listHomeVolcanoes(),
      this.repository.listHomeEarthquakes(now),
    ]);

    return {
      volcanoes: volcanoes.map(toHomescreenItem),
      earthquakes: earthquakes.map(toHomescreenItem),
    };
  }

  async satelliteLayers(
    query: SatelliteLayersQuery,
  ): Promise<SatelliteLayersResponse> {
    const now = this.now();
    const [volcanoes, earthquakes, shelters, focusEvent] = await Promise.all([
      this.repository.listMapVolcanoes(),
      this.repository.listMapEarthquakes(now),
      this.repository.listActiveShelters(),
      query.event_id
        ? this.repository.findEventById(query.event_id)
        : Promise.resolve(null),
    ]);

    if (query.event_id && !focusEvent) {
      throw new AppError(404, "Bencana tidak ditemukan", "EVENT_NOT_FOUND");
    }

    const queryFocus =
      query.lat !== undefined && query.lng !== undefined
        ? { latitude: query.lat, longitude: query.lng }
        : null;
    const eventFocus = focusEvent ? coordinatesOf(focusEvent) : null;
    const focus = queryFocus ?? eventFocus;

    const shelterItems: MapShelterItem[] = shelters.map((shelter) => ({
      id: shelter.id,
      name: shelter.name,
      province_name: shelter.province_name,
      regency_name: shelter.regency_name,
      latitude: shelter.latitude,
      longitude: shelter.longitude,
      capacity: shelter.capacity,
      distance_km: focus
        ? roundDistance(
            haversineKm(
              focus.latitude,
              focus.longitude,
              shelter.latitude,
              shelter.longitude,
            ),
          )
        : null,
    }));

    shelterItems.sort((a, b) => {
      if (a.distance_km === null && b.distance_km === null) return 0;
      if (a.distance_km === null) return 1;
      if (b.distance_km === null) return -1;
      return a.distance_km - b.distance_km;
    });

    return {
      focus_event_id: query.event_id ?? null,
      focus,
      events: [...volcanoes, ...earthquakes].map(toMapEvent),
      evacuation_shelters: shelterItems.slice(0, 20),
    };
  }

  async tts(id: string): Promise<TtsResponse> {
    const event = await this.repository.findEventById(id);
    if (!event) {
      throw new AppError(404, "Bencana tidak ditemukan", "EVENT_NOT_FOUND");
    }
    const script = event.simplified_tts_script?.trim();
    if (!script) {
      throw new AppError(404, "Skrip TTS belum tersedia", "TTS_NOT_AVAILABLE");
    }

    return {
      id: event.id,
      title: event.title,
      category: event.category,
      stage_code: event.stage_code,
      tts_script: script,
      official_published_at: event.official_published_at,
      synced_at: event.synced_at,
      is_demo: event.is_demo,
    };
  }
}
