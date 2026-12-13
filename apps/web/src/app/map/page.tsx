"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Attribution } from "@/components/Attribution";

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

function MapContent() {
  const searchParams = useSearchParams();
  const [legendOpen, setLegendOpen] = useState(false);
  const [locPromptOpen, setLocPromptOpen] = useState(false);

  function handleRequestMapLocation() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setLocPromptOpen(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => setLocPromptOpen(false),
      () => setLocPromptOpen(false),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  const rawLat = Number(searchParams.get("lat"));
  const rawLng = Number(searchParams.get("lng"));
  const eventId = searchParams.get("eventId");

  const focusLat = Number.isFinite(rawLat) && rawLat !== 0 ? rawLat : -7.62;
  const focusLng = Number.isFinite(rawLng) && rawLng !== 0 ? rawLng : 110.45;
  const zoom = eventId ? 12 : 11;

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex flex-col justify-between bg-emergency-void">
      <div className="absolute inset-0 z-0">
        <SatelliteMapClient focusLat={focusLat} focusLng={focusLng} zoom={zoom} />
      </div>

      <header className="relative z-10 p-4 lg:p-6 flex items-start justify-between gap-3 pointer-events-none">
        <div className="flex flex-col gap-2 pointer-events-auto">
          <div className="flex items-center gap-3 rounded-full border border-light-outline-variant bg-light-surface/95 p-1.5 pr-5 text-light-on-surface shadow-lg">
            <Link
              href="/home"
              aria-label="Kembali ke Beranda"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface shadow-sm hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </Link>
            <h1 className="text-base font-bold">Peta Bencana</h1>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-light-outline-variant bg-light-surface/95 px-3 py-1.5 text-xs font-semibold text-light-on-surface-variant shadow-sm">
            {eventId
              ? `Fokus: ${eventId === "merapi" ? "Gunung Merapi" : "Gempa Gunungkidul"} (${focusLat.toFixed(4)}, ${focusLng.toFixed(4)})`
              : "Esri Satellite Hybrid + Offline Ready"}
          </span>

          {!locPromptOpen && (
            <button
              type="button"
              onClick={() => setLocPromptOpen(true)}
              className="inline-flex items-center gap-1.5 self-start rounded-full bg-light-primary px-3 py-1.5 text-xs font-bold text-light-on-primary shadow-md hover:opacity-90"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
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
                Barak Pengungsian - 2,3 km
              </h2>
            </div>
            <Link
              href="/emergency"
              className="shrink-0 inline-flex min-h-12 items-center justify-center rounded-full bg-light-primary px-5 py-2.5 text-sm font-bold text-light-on-primary shadow-sm hover:opacity-90"
            >
              Simulasi Darurat
            </Link>
          </article>
        </div>
        <div className="pointer-events-auto max-w-md">
          <Attribution updatedAt="14:30 WIB" />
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
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                location_on
              </span>
            </div>
            <h2 className="text-base font-bold text-light-on-surface">
              Aktifkan Lokasi di Peta
            </h2>
            <p className="text-xs text-light-on-surface-variant">
              Izinkan akses lokasi agar peta dapat menampilkan posisimu terhadap zona bahaya dan titik kumpul terdekat.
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
