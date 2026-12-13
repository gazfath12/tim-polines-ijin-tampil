"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";

interface SatelliteMapClientProps {
  focusLat: number;
  focusLng: number;
  zoom?: number;
}

const MERAPI_COORDS: [number, number] = [-7.5407, 110.4457];
const GEMPA_GK_COORDS: [number, number] = [-8.03, 110.61];
const USER_COORDS: [number, number] = [-7.65, 110.42];
const BARAK_COORDS: [number, number] = [-7.664, 110.418];
const TES_COORDS: [number, number] = [-7.68, 110.48];

export function SatelliteMapClient({
  focusLat,
  focusLng,
  zoom = 11,
}: SatelliteMapClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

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

    // Radius Zona Bahaya Merapi (15 km & 6 km KRB III)
    L.circle(MERAPI_COORDS, {
      radius: 15000,
      color: "#DC2626",
      weight: 2,
      fillColor: "#DC2626",
      fillOpacity: 0.16,
    })
      .bindPopup("<b>Gunung Merapi</b><br/>Radius Bahaya 15 km (Awas)")
      .addTo(map);

    L.circle(MERAPI_COORDS, {
      radius: 6000,
      color: "#F97316",
      weight: 2,
      fillColor: "#F97316",
      fillOpacity: 0.24,
    })
      .bindPopup("<b>KRB III Merapi</b><br/>Radius 5–7 km")
      .addTo(map);

    // Marker Puncak Merapi
    L.circleMarker(MERAPI_COORDS, {
      radius: 9,
      color: "#FFFFFF",
      weight: 2,
      fillColor: "#EAB308",
      fillOpacity: 1,
    })
      .bindPopup("<b>Puncak Gunung Merapi</b><br/>Waspada (Level II)")
      .addTo(map);

    // Marker Episentrum Gempa Gunungkidul
    L.circleMarker(GEMPA_GK_COORDS, {
      radius: 9,
      color: "#FFFFFF",
      weight: 2,
      fillColor: "#8B5A2B",
      fillOpacity: 1,
    })
      .bindPopup("<b>Gempa M 5.2 Gunungkidul</b><br/>≈ Tidak Berpotensi Tsunami")
      .addTo(map);

    // Marker Lokasi Pengguna
    L.circleMarker(USER_COORDS, {
      radius: 8,
      color: "#FFFFFF",
      weight: 2.5,
      fillColor: "#1D4ED8",
      fillOpacity: 1,
    })
      .bindPopup("<b>Lokasi Anda (Dummy)</b>")
      .addTo(map);

    // Marker Barak Pengungsian & TES
    L.circleMarker(BARAK_COORDS, {
      radius: 8,
      color: "#FFFFFF",
      weight: 2,
      fillColor: "#16A34A",
      fillOpacity: 1,
    })
      .bindPopup("<b>Barak Pengungsian Pakem</b><br/>Jarak: 2,3 km")
      .addTo(map);

    L.circleMarker(TES_COORDS, {
      radius: 7,
      color: "#FFFFFF",
      weight: 2,
      fillColor: "#16A34A",
      fillOpacity: 1,
    })
      .bindPopup("<b>TES (Tempat Evakuasi Sementara)</b>")
      .addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [focusLat, focusLng, zoom]);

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
