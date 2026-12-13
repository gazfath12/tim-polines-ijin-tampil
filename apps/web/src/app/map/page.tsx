"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Attribution } from "@/components/Attribution";
import {
  apiGetSatelliteLayers,
  apiSendHeartbeat,
  apiTriggerDemoDisaster,
  getAuthToken,
  isUuid,
} from "@/lib/api";
import type {
  Coordinates,
  EvacuationShelterItem,
  SatelliteLayerEvent,
} from "@/types/phandu";

const SatelliteMapClient = dynamic(
  () =>
    import("@/components/SatelliteMapClient").then(
      (mod) => mod.SatelliteMapClient,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[460px] w-full items-center justify-center bg-brand-navy text-on-brand-navy text-sm font-semibold">
        Memuat Peta Satelit...
      </div>
    ),
  },
);

function formatWibTime(iso: string | null | undefined): string {
  if (!iso) return "14:30 WIB";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "14:30 WIB";
  return `${d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  })} WIB`;
}

function MapContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [legendOpen, setLegendOpen] = useState(false);
  const [locPromptOpen, setLocPromptOpen] = useState(false);
  const [events, setEvents] = useState<SatelliteLayerEvent[] | null>(null);
  const [shelters, setShelters] = useState<EvacuationShelterItem[] | null>(
    null,
  );
  const [apiFocus, setApiFocus] = useState<Coordinates | null>(null);
  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const rawLatParam = searchParams.get("lat");
  const rawLngParam = searchParams.get("lng");
  const eventId = searchParams.get("eventId");

  const parsedLat = rawLatParam !== null ? Number(rawLatParam) : Number.NaN;
  const parsedLng = rawLngParam !== null ? Number(rawLngParam) : Number.NaN;
  const hasQueryCoords =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const loadLayers = useCallback(
    async (overrideCoords?: Coordinates | null, signal?: AbortSignal) => {
      if (!getAuthToken()) return;
      try {
        const lat = overrideCoords
          ? overrideCoords.latitude
          : hasQueryCoords
            ? parsedLat
            : null;
        const lng = overrideCoords
          ? overrideCoords.longitude
          : hasQueryCoords
            ? parsedLng
            : null;
        const res = await apiGetSatelliteLayers(
          {
            eventId: isUuid(eventId) ? eventId : null,
            lat,
            lng,
          },
          signal,
        );
        setEvents(res.events);
        setShelters(res.evacuation_shelters);
        if (res.focus) {
          setApiFocus(res.focus);
        }
      } catch {
        // Pertahankan layer fallback bila offline
      }
    },
    [eventId, hasQueryCoords, parsedLat, parsedLng],
  );

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      void loadLayers(null, controller.signal);
    });
    return () => controller.abort();
  }, [loadLayers]);

  function handleRequestMapLocation() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setLocPromptOpen(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: Coordinates = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setUserCoords(coords);
        setApiFocus(coords);
        setLocPromptOpen(false);

        if (getAuthToken()) {
          void apiSendHeartbeat(coords)
            .then((hb) => {
              if (hb.evacuation.active) {
                router.push(
                  hb.evacuation.isDemo ? "/emergency?demo=1" : "/emergency",
                );
              }
            })
            .catch(() => {});
          void loadLayers(coords);
        }
      },
      () => setLocPromptOpen(false),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  async function handleStartDemo() {
    setDemoLoading(true);
    try {
      if (getAuthToken()) {
        await apiTriggerDemoDisaster({
          scenario: "MERAPI_AWAS",
          ...(userCoords
            ? {
                latitude: userCoords.latitude,
                longitude: userCoords.longitude,
              }
            : {}),
        });
      }
    } catch {
      // Lanjut simulasi lokal bila offline
    } finally {
      setDemoLoading(false);
      router.push("/emergency?demo=1");
    }
  }

  const focusLat = hasQueryCoords
    ? parsedLat
    : apiFocus
      ? apiFocus.latitude
      : -7.62;
  const focusLng = hasQueryCoords
    ? parsedLng
    : apiFocus
      ? apiFocus.longitude
      : 110.45;
  const zoom = eventId || userCoords ? 12 : 11;

  const focusedEvent =
    events?.find((e) => e.id === eventId) ||
    (events && events.length > 0 ? events[0] : null);
  const nearestShelter =
    shelters && shelters.length > 0 ? shelters[0] : null;
  const latestSyncWib = formatWibTime(focusedEvent?.synced_at);

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex flex-col justify-between bg-emergency-void">
      <div className="absolute inset-0 z-0">
        <SatelliteMapClient
          focusLat={focusLat}
          focusLng={focusLng}
          zoom={zoom}
          events={events}
          shelters={shelters}
          userCoords={userCoords}
        />
      </div>

      <header className="relative z-10 p-4 lg:p-6 flex items-start justify-between gap-3 pointer-events-none">
        <div className="flex flex-col gap-2 pointer-events-auto">
          <div className="flex items-center gap-3 rounded-full border border-light-outline-variant bg-light-surface/95 p-1.5 pr-5 text-light-on-surface shadow-lg">
            <Link
              href="/home"
              aria-label="Kembali ke Beranda"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface shadow-sm hover:bg-light-surface-container-low"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
            </Link>
            <h1 className="text-base font-bold">Peta Bencana</h1>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-light-outline-variant bg-light-surface/95 px-3 py-1.5 text-xs font-semibold text-light-on-surface-variant shadow-sm">
            {eventId
              ? `Fokus: ${focusedEvent?.title || (eventId === "merapi" ? "Gunung Merapi" : "Lokasi Bencana")} (${focusLat.toFixed(4)}, ${focusLng.toFixed(4)})`
              : "Esri Satellite Hybrid + Offline Ready"}
          </span>

          {!locPromptOpen && !userCoords && (
            <button
              type="button"
              onClick={() => setLocPromptOpen(true)}
              className="inline-flex items-center gap-1.5 self-start rounded-full bg-light-primary px-3 py-1.5 text-xs font-bold text-light-on-primary shadow-md hover:opacity-90"
            >
              <span
                className="material-symbols-outlined text-[15px]"
                aria-hidden="true"
              >
                my_location
              </span>
              <span>Aktifkan Lokasi Saya</span>
            </button>
          )}
        </div>

        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => setLegendOpen((prev) => !prev)}
            aria-expanded={legendOpen}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface/95 px-4 py-2 text-xs font-semibold text-light-on-surface shadow-lg"
          >
            Legenda
          </button>

          {legendOpen ? (
            <div className="min-w-[190px] rounded-[20px] border border-light-outline-variant bg-light-surface/95 p-3.5 text-light-on-surface shadow-lg flex flex-col gap-2 text-xs font-semibold">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-stage-8 shrink-0" />
                <span>Radius Bahaya 15 km</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-stage-6 shrink-0" />
                <span>Radius KRB III 5–7 km</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-stage-3 shrink-0" />
                <span>Titik Kumpul / TES</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-stage-1 shrink-0" />
                <span>Pusat Gempa ≈</span>
              </div>
            </div>
          ) : null}
        </div>
      </header>

      <footer className="relative z-10 p-4 lg:p-6 flex flex-col gap-3 pointer-events-none">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3 pointer-events-auto">
          <article className="w-full max-w-md rounded-[20px] border border-light-outline-variant bg-light-surface p-4 text-light-on-surface shadow-xl flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-light-on-surface-variant">
                Titik Kumpul Terdekat
              </p>
              <h2 className="text-base font-bold">
                {nearestShelter
                  ? `${nearestShelter.name}${nearestShelter.distance_km !== null ? ` - ${nearestShelter.distance_km.toFixed(1).replace(".", ",")} km` : ""}`
                  : "Barak Pengungsian - 2,3 km"}
              </h2>
            </div>
            <button
              type="button"
              disabled={demoLoading}
              onClick={() => void handleStartDemo()}
              className="shrink-0 inline-flex min-h-12 items-center justify-center rounded-full bg-light-primary px-5 py-2.5 text-sm font-bold text-light-on-primary shadow-sm hover:opacity-90 disabled:opacity-60"
            >
              {demoLoading ? "Memuat..." : "Simulasi Darurat"}
            </button>
          </article>
        </div>
        <div className="pointer-events-auto max-w-md">
          <Attribution updatedAt={latestSyncWib} />
        </div>
      </footer>
      {locPromptOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-5"
        >
          <div className="w-full max-w-sm rounded-[24px] bg-light-surface p-6 text-center shadow-2xl border border-light-outline-variant flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
              <span
                className="material-symbols-outlined text-[24px]"
                aria-hidden="true"
              >
                location_on
              </span>
            </div>
            <h2 className="text-base font-bold text-light-on-surface">
              Aktifkan Lokasi di Peta
            </h2>
            <p className="text-xs text-light-on-surface-variant">
              Izinkan akses lokasi agar peta dapat menampilkan posisimu terhadap
              zona bahaya dan titik kumpul terdekat.
            </p>
            <div className="w-full flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={handleRequestMapLocation}
                className="w-full min-h-11 rounded-full bg-light-primary text-light-on-primary font-bold text-xs hover:opacity-90"
              >
                Izinkan Lokasi
              </button>
              <button
                type="button"
                onClick={() => setLocPromptOpen(false)}
                className="w-full min-h-10 rounded-full text-xs font-semibold text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                Nanti Saja
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SatelliteMapPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-brand-navy text-on-brand-navy text-sm font-semibold">
          Menyiapkan Peta Satelit...
        </div>
      }
    >
      <MapContent />
    </Suspense>
  );
}
