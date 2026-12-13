import Link from "next/link";
import { Attribution } from "@/components/Attribution";

export default function SatelliteMapPage() {
  return (
    <div className="min-h-screen w-full max-w-5xl mx-auto flex flex-col justify-between px-5 py-5 gap-4">
      <header className="flex items-center justify-between gap-3">
        <Link
          href="/home"
          className="inline-flex items-center justify-center min-h-12 px-4 rounded-full border border-light-outline-variant bg-light-surface text-sm font-bold shadow-sm"
        >
          ← Beranda
        </Link>
        <h1 className="text-base lg:text-lg font-bold">
          Peta Satelit Bencana
        </h1>
        <span className="inline-flex items-center min-h-10 px-3 rounded-full bg-stage-3-container text-on-stage-3-container text-xs font-semibold">
          Esri Hybrid + Offline Ready
        </span>
      </header>

      <main className="flex-1 rounded-[20px] border border-light-outline-variant bg-brand-navy text-on-brand-navy p-6 flex flex-col justify-between min-h-[420px]">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-stage-8 px-3 py-1 text-xs font-bold text-on-stage-8">
            Merapi Radius 15 km
          </span>
          <span className="rounded-full bg-stage-6 px-3 py-1 text-xs font-bold text-on-stage-6">
            KRB III 5–7 km
          </span>
          <span className="rounded-full bg-stage-3 px-3 py-1 text-xs font-bold text-on-stage-3">
            Barak Pengungsian / TES
          </span>
          <span className="rounded-full bg-stage-1 px-3 py-1 text-xs font-bold text-on-stage-1">
            Episentrum Gempa ≈
          </span>
        </div>

        <div className="my-auto text-center py-8">
          <p className="text-lg font-bold">
            Canvas Leaflet + Esri World Imagery
          </p>
          <p className="mt-1 text-sm text-on-brand-navy/80">
            Siap diintegrasikan dengan layer /api/v1/map/satellite-layers &amp;
            cached fallback tiles.
          </p>
        </div>

        <div className="rounded-[20px] bg-light-surface p-4 text-light-on-surface flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-light-on-surface-variant">
              Titik Kumpul Terdekat
            </p>
            <p className="text-base font-bold">Barak Pengungsian — 2,3 km</p>
          </div>
          <Link
            href="/emergency"
            className="inline-flex items-center min-h-12 px-5 rounded-full bg-light-primary text-light-on-primary text-sm font-bold"
          >
            Simulasi Darurat
          </Link>
        </div>
      </main>

      <Attribution updatedAt="14:30 WIB" />
    </div>
  );
}
