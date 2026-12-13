"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PhanduMascot } from "@/components/PhanduMascot";

export default function EmergencyPopupPage() {
  const [phase, setPhase] = useState<1 | 2>(1);
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [gpsStatus, setGpsStatus] = useState<string>(
    "GPS Heartbeat aktif setiap 45 detik",
  );

  useEffect(() => {
    function pingGps() {
      if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
        setGpsStatus("GPS Heartbeat aktif (mode simulasi 45 detik)");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsStatus(
            `GPS Heartbeat terkirim (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}) · tiap 45d`,
          );
        },
        () => {
          setGpsStatus("GPS Heartbeat aktif (mode simulasi 45 detik)");
        },
        { enableHighAccuracy: true, timeout: 5000 },
      );
    }

    pingGps();
    const hb = window.setInterval(pingGps, 45000);
    return () => window.clearInterval(hb);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        if (phase === 1) {
          setPhase(2);
          return 10;
        }
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  if (phase === 2) {
    return (
      <div className="min-h-screen w-full flex flex-col justify-between bg-gradient-to-b from-emergency-dark via-stage-8/40 to-emergency-void text-on-emergency-void px-5 py-6">
        <header className="max-w-2xl w-full mx-auto flex flex-col gap-3">
          <div className="flex justify-end">
            <span className="rounded-full bg-stage-4 px-3 py-1 text-xs font-bold text-on-stage-4">
              [SIMULASI DEMO]
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-center">
            Waktu Evakuasi Habis! Segera Konfirmasi
          </h1>
        </header>

        <main className="max-w-xl w-full mx-auto flex flex-col items-center gap-6 text-center">
          <div>
            <p className="font-mono text-5xl font-bold tabular-nums">
              {mins}:{secs}
            </p>
            <p className="mt-1 text-sm font-semibold">
              Masa Tenggang Konfirmasi (Grace Period)
            </p>
          </div>
          <PhanduMascot expression="critical" size={148} />
          <p className="text-base max-w-md">
            Jika tidak ada konfirmasi, data lokasi terakhir Anda akan dikirim
            otomatis ke relawan &amp; SAR dengan status{" "}
            <code className="font-mono font-bold">UNCONFIRMED_NEED_RESCUE</code>.
          </p>
        </main>

        <footer className="max-w-xl w-full mx-auto flex flex-col items-center gap-3">
          <Link
            href="/safe"
            className="w-full min-h-14 inline-flex items-center justify-center rounded-full bg-stage-3 px-6 py-4 text-lg font-bold text-on-stage-3 shadow-xl"
          >
            SAYA AMAN
          </Link>
          <p className="text-xs">{gpsStatus}</p>
          {secondsLeft === 0 && (
            <div
              role="status"
              className="w-full rounded-xl border border-stage-8 bg-stage-8-container px-4 py-2.5 text-center text-xs font-bold text-on-stage-8-container"
            >
              Status Sesi: UNCONFIRMED_NEED_RESCUE — Lokasi terakhir diteruskan ke relawan/SAR.
            </div>
          )}
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-stage-8 text-on-stage-8 px-5 py-6">
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between gap-4 rounded-[20px] bg-emergency-dark p-4 border border-white/20">
        <div className="flex items-center gap-3">
          <PhanduMascot expression="critical" size={56} />
          <div>
            <p className="text-xs font-bold uppercase text-stage-4">
              Peringatan Darurat
            </p>
            <h1 className="text-base lg:text-xl font-bold">
              Gunung Merapi AWAS (Level IV) ↑!
            </h1>
          </div>
        </div>
        <span className="rounded-full bg-stage-4 px-3 py-1 text-xs font-bold text-on-stage-4 shrink-0">
          [SIMULASI DEMO]
        </span>
      </header>

      <main className="max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-center my-4">
        <section className="lg:col-span-5 flex flex-col items-center text-center gap-3">
          <div className="flex h-44 w-44 flex-col items-center justify-center rounded-full border-8 border-white/80">
            <span className="font-mono text-4xl font-bold tabular-nums">
              {mins}:{secs}
            </span>
            <span className="text-xs font-semibold">Waktu Evakuasi</span>
          </div>
          <p className="rounded-full bg-emergency-dark/80 px-4 py-2 text-xs font-semibold">
            Anda 8,4 km dari puncak — Keluar radius 15 km: 6,6 km lagi
          </p>
          <button
            type="button"
            onClick={() => {
              setPhase(2);
              setSecondsLeft(10);
            }}
            className="text-xs underline opacity-90"
          >
            Lompat ke Fase 2 (Grace Period)
          </button>
        </section>

        <section className="lg:col-span-7 rounded-[20px] bg-light-surface p-5 text-light-on-surface shadow-xl flex flex-col gap-3">
          <ol className="flex flex-col gap-2.5 text-sm lg:text-base font-bold">
            <li>1. Tinggalkan rumah sekarang</li>
            <li>2. Bawa tas siaga &amp; dokumen penting</li>
            <li>3. Bantu lansia dan anak-anak</li>
            <li>4. Menuju titik kumpul / barak aman terdekat</li>
          </ol>
          <Link
            href="/map"
            className="rounded-xl border border-light-outline-variant bg-light-surface-container-low px-4 py-3 text-xs font-bold text-light-primary"
          >
            Buka Rute Peta ke Barak Pengungsian (2,3 km) →
          </Link>
        </section>
      </main>

      <footer className="max-w-4xl w-full mx-auto">
        <Link
          href="/safe"
          className="w-full min-h-14 inline-flex items-center justify-center rounded-full bg-stage-3 px-6 py-4 text-lg font-bold text-on-stage-3 shadow-xl"
        >
          SAYA SUDAH AMAN
        </Link>
      </footer>
    </div>
  );
}
