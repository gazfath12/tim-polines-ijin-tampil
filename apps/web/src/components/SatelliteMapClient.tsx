"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import type {
  Coordinates,
  EvacuationShelterItem,
  SatelliteLayerEvent,
} from "@/types/phandu";

interface SatelliteMapClientProps {
  focusLat: number;
  focusLng: number;
  zoom?: number;
  events?: SatelliteLayerEvent[] | null;
  shelters?: EvacuationShelterItem[] | null;
  userCoords?: Coordinates | null;
}

const MERAPI_COORDS: [number, number] = [-7.5407, 110.4457];
const GEMPA_GK_COORDS: [number, number] = [-8.03, 110.61];
const DEFAULT_USER_COORDS: [number, number] = [-7.65, 110.42];
const BARAK_COORDS: [number, number] = [-7.664, 110.418];
const TES_COORDS: [number, number] = [-7.68, 110.48];

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function SatelliteMapClient({
  focusLat,
  focusLng,
  zoom = 11,
  events,
  shelters,
  userCoords,
}: SatelliteMapClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = L.map(containerRef.current, {
      center: [focusLat, focusLng],
      zoom,
      zoomControl: false,
    });

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri",
        maxZoom: 18,
      },
    ).addTo(map);

    L.tileLayer(
      "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 18,
      },
    ).addTo(map);

    const group = L.layerGroup().addTo(map);
    overlayGroupRef.current = group;
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      overlayGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const group = overlayGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (events && events.length > 0) {
      for (const ev of events) {
        if (!ev.coordinates) continue;
        const pos: [number, number] = [
          ev.coordinates.latitude,
          ev.coordinates.longitude,
        ];
        const color = ev.stage_color_hex || "#F97316";
        const demoPrefix = ev.is_demo ? "[SIMULASI DEMO] " : "";

        if (ev.hazard_radius_km > 0) {
          L.circle(pos, {
            radius: ev.hazard_radius_km * 1000,
            color,
            weight: 2,
            fillColor: color,
            fillOpacity: 0.18,
          })
            .bindPopup(
              `<b>${escapeHtml(demoPrefix + ev.title)}</b><br/>Radius Bahaya ${ev.hazard_radius_km} km (${escapeHtml(ev.status_label)})`,
            )
            .addTo(group);
        }

        L.circleMarker(pos, {
          radius: 9,
          color: "#FFFFFF",
          weight: 2,
          fillColor: color,
          fillOpacity: 1,
        })
          .bindPopup(
            `<b>${escapeHtml(demoPrefix + ev.title)}</b><br/>${escapeHtml(ev.stage_symbol)} ${escapeHtml(ev.status_label)}`,
          )
          .addTo(group);
      }
    } else {
      // Fallback layer saat offline / belum terautentikasi
      L.circle(MERAPI_COORDS, {
        radius: 15000,
        color: "#DC2626",
        weight: 2,
        fillColor: "#DC2626",
        fillOpacity: 0.16,
      })
        .bindPopup("<b>Gunung Merapi</b><br/>Radius Bahaya 15 km (Awas)")
        .addTo(group);

      L.circle(MERAPI_COORDS, {
        radius: 6000,
        color: "#F97316",
        weight: 2,
        fillColor: "#F97316",
        fillOpacity: 0.24,
      })
        .bindPopup("<b>KRB III Merapi</b><br/>Radius 5–7 km")
        .addTo(group);

      L.circleMarker(MERAPI_COORDS, {
        radius: 9,
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#EAB308",
        fillOpacity: 1,
      })
        .bindPopup("<b>Puncak Gunung Merapi</b><br/>Waspada (Level II)")
        .addTo(group);

      L.circleMarker(GEMPA_GK_COORDS, {
        radius: 9,
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#8B5A2B",
        fillOpacity: 1,
      })
        .bindPopup(
          "<b>Gempa M 5.2 Gunungkidul</b><br/>≈ Tidak Berpotensi Tsunami",
        )
        .addTo(group);
    }

    if (shelters && shelters.length > 0) {
      for (const sh of shelters) {
        const distText =
          sh.distance_km !== null
            ? `<br/>Jarak: ${sh.distance_km.toFixed(2).replace(".", ",")} km`
            : "";
        const capText =
          sh.capacity !== null ? `<br/>Kapasitas: ${sh.capacity} orang` : "";
        L.circleMarker([sh.latitude, sh.longitude], {
          radius: 8,
          color: "#FFFFFF",
          weight: 2,
          fillColor: "#16A34A",
          fillOpacity: 1,
        })
          .bindPopup(
            `<b>${escapeHtml(sh.name)}</b><br/>${escapeHtml(sh.regency_name)}${distText}${capText}`,
          )
          .addTo(group);
      }
    } else {
      L.circleMarker(BARAK_COORDS, {
        radius: 8,
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#16A34A",
        fillOpacity: 1,
      })
        .bindPopup("<b>Barak Pengungsian Pakem</b><br/>Jarak: 2,3 km")
        .addTo(group);

      L.circleMarker(TES_COORDS, {
        radius: 7,
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#16A34A",
        fillOpacity: 1,
      })
        .bindPopup("<b>TES (Tempat Evakuasi Sementara)</b>")
        .addTo(group);
    }

    const activeUserPos: [number, number] = userCoords
      ? [userCoords.latitude, userCoords.longitude]
      : DEFAULT_USER_COORDS;

    L.circleMarker(activeUserPos, {
      radius: 8,
      color: "#FFFFFF",
      weight: 2.5,
      fillColor: "#1D4ED8",
      fillOpacity: 1,
    })
      .bindPopup(
        userCoords
          ? "<b>Lokasi GPS Anda</b>"
          : "<b>Lokasi Anda (Simulasi)</b>",
      )
      .addTo(group);
  }, [events, shelters, userCoords]);

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView([focusLat, focusLng], zoom, { animate: true });
    }
  }, [focusLat, focusLng, zoom]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full min-h-[460px] z-0"
      aria-label="Peta Satelit Interaktif PHANDU"
    />
  );
}
