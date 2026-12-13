"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { PhanduMascot } from "@/components/PhanduMascot";
import {
  LAST_SAFE_STORAGE_KEY,
  apiConfirmSafe,
  apiGetActiveEvacuation,
  apiSendHeartbeat,
  apiTriggerDemoDisaster,
  getAuthToken,
} from "@/lib/api";
import type { ActiveEvacuationResponse, Coordinates } from "@/types/phandu";

const DEFAULT_STEPS = [
  "Tinggalkan rumah sekarang",
  "Bawa tas siaga & dokumen penting",
  "Bantu lansia dan anak-anak",
  "Menuju titik kumpul / barak aman terdekat",
];

type ActiveSessionData = Extract<ActiveEvacuationResponse, { active: true }>;

function EmergencyPopupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isDemoQuery = searchParams.get("demo") === "1";

  const [session, setSession] = useState<ActiveSessionData | null>(null);
  const [phase, setPhase] = useState<1 | 2>(1);
  const [secondsLeft, setSecondsLeft] = useState(360);
  const [lastCoords, setLastCoords] = useState<Coordinates | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string>(
    "GPS Heartbeat aktif setiap 45 detik",
  );

  // Sinkronisasi sesi aktif dari GET /api/v1/evacuation/active (atau trigger demo jika ?demo=1)
  const syncActiveSession = useCallback(
    async (signal?: AbortSignal) => {
      if (!getAuthToken()) return;
      try {
        let activeRes = await apiGetActiveEvacuation(signal);
        if (!activeRes.active && isDemoQuery) {
          await apiTriggerDemoDisaster({ scenario: "MERAPI_AWAS" });
          activeRes = await apiGetActiveEvacuation(signal);
        }
        if (activeRes.active) {
          setSession(activeRes);
          if (
            activeRes.phase === "PHASE_2_GRACE" ||
            activeRes.phase === "DISPATCHED"
          ) {
            setPhase(2);
            setSecondsLeft(Math.max(0, activeRes.graceRemainingSeconds));
          } else {
            setPhase(1);
            setSecondsLeft(Math.max(0, activeRes.remainingSeconds));
          }
        }
      } catch {
        // Fallback ke countdown lokal bila server tidak terjangkau
      }
    },
    [isDemoQuery],
  );

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      void syncActiveSession(controller.signal);
    });
    return () => controller.abort();
  }, [syncActiveSession]);

  // 45s GPS Heartbeat -> POST /api/v1/locations/heartbeat
  useEffect(() => {
    function pingGps() {
      if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
        setGpsStatus("GPS Heartbeat aktif (mode simulasi 45 detik)");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: Coordinates = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          };
          setLastCoords(coords);
          setGpsStatus(
            `GPS Heartbeat terkirim (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}) · tiap 45d`,
          );
          if (getAuthToken()) {
            void apiSendHeartbeat(coords).catch(() => {});
          }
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

  // Countdown berdasarkan timestamp server (timerExpiresAt & graceExpiresAt) atau timer lokal
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (session) {
        const now = Date.now();
        const timerExp = Date.parse(session.timerExpiresAt);
        const graceExp = Date.parse(session.graceExpiresAt);
        if (
          Number.isFinite(timerExp) &&
          Number.isFinite(graceExp) &&
          phase === 1
        ) {
          const rem1 = Math.ceil((timerExp - now) / 1000);
          if (rem1 > 0) {
            setSecondsLeft(rem1);
          } else {
            setPhase(2);
            setSecondsLeft(Math.max(0, Math.ceil((graceExp - now) / 1000)));
          }
          return;
        }
        if (Number.isFinite(graceExp) && phase === 2) {
          setSecondsLeft(Math.max(0, Math.ceil((graceExp - now) / 1000)));
          return;
        }
      }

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
  }, [phase, session]);

  async function handleConfirmSafe() {
    setConfirming(true);
    try {
      if (session?.sessionId && getAuthToken()) {
        const res = await apiConfirmSafe(session.sessionId, lastCoords);
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(
            LAST_SAFE_STORAGE_KEY,
            JSON.stringify(res),
          );
        }
      }
    } catch {
      // Tetap lanjutkan navigasi ke layar selamat jika offline
    } finally {
      setConfirming(false);
      router.push("/safe");
    }
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const isDemo = session ? session.isDemo : true;
  const headerTitle =
    session?.title || "Gunung Merapi AWAS (Level IV) ↑!";
  const guideSteps =
    session && session.steps.length > 0 ? session.steps : DEFAULT_STEPS;
  const isDispatched =
    session?.phase === "DISPATCHED" ||
    session?.safetyStatus === "UNCONFIRMED_NEED_RESCUE" ||
    (phase === 2 && secondsLeft === 0);

  let distanceLabel = "Anda 8,4 km dari puncak — Keluar radius 15 km: 6,6 km lagi";
  if (
    session &&
    session.distanceMeters !== null &&
    session.hazardRadiusKm !== null
  ) {
    const distKm = session.distanceMeters / 1000;
    const exitKm = Math.max(0, session.hazardRadiusKm - distKm);
    distanceLabel = `Anda ${distKm.toFixed(1).replace(".", ",")} km dari pusat — Keluar radius ${session.hazardRadiusKm} km: ${exitKm.toFixed(1).replace(".", ",")} km lagi`;
  }

  if (phase === 2) {
    return (
      <div className="min-h-screen w-full flex flex-col justify-between bg-gradient-to-b from-emergency-dark via-stage-8/40 to-emergency-void text-on-emergency-void px-5 py-6">
        <header className="max-w-2xl w-full mx-auto flex flex-col gap-3">
          {isDemo && (
            <div className="flex justify-end">
              <span className="rounded-full bg-stage-4 px-3 py-1 text-xs font-bold text-on-stage-4">
                [SIMULASI DEMO]
              </span>
            </div>
          )}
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
            <strong className="font-bold">Perlu Diselamatkan</strong>.
          </p>
        </main>

        <footer className="max-w-xl w-full mx-auto flex flex-col items-center gap-3">
          <button
            type="button"
            disabled={confirming}
            onClick={() => void handleConfirmSafe()}
            className="w-full min-h-14 inline-flex items-center justify-center rounded-full bg-stage-3 px-6 py-4 text-lg font-bold text-on-stage-3 shadow-xl disabled:opacity-60"
          >
            {confirming ? "MENGONFIRMASI..." : "SAYA AMAN"}
          </button>
          <p className="text-xs">{gpsStatus}</p>
          {isDispatched && (
            <div
              role="status"
              className="w-full rounded-xl border border-stage-8 bg-stage-8-container px-4 py-2.5 text-center text-xs font-bold text-on-stage-8-container"
            >
              Status Sesi: Perlu Diselamatkan — Lokasi terakhir diteruskan ke
              relawan/SAR.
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
            <h1 className="text-base lg:text-xl font-bold">{headerTitle}</h1>
          </div>
        </div>
        {isDemo && (
          <span className="rounded-full bg-stage-4 px-3 py-1 text-xs font-bold text-on-stage-4 shrink-0">
            [SIMULASI DEMO]
          </span>
        )}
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
            {distanceLabel}
          </p>
          <button
            type="button"
            onClick={() => {
              setPhase(2);
              setSecondsLeft(session ? session.graceRemainingSeconds : 10);
            }}
            className="text-xs underline opacity-90"
          >
            Lompat ke Fase 2 (Grace Period)
          </button>
        </section>

        <section className="lg:col-span-7 rounded-[20px] bg-light-surface p-5 text-light-on-surface shadow-xl flex flex-col gap-3">
          <ol className="flex flex-col gap-2.5 text-sm lg:text-base font-bold">
            {guideSteps.map((step, idx) => (
              <li key={step}>
                {idx + 1}. {step}
              </li>
            ))}
          </ol>
          {session?.stepsSource && (
            <p className="text-[11px] font-medium text-light-on-surface-variant">
              Sumber panduan: {session.stepsSource}
            </p>
          )}
          <Link
            href="/map"
            className="rounded-xl border border-light-outline-variant bg-light-surface-container-low px-4 py-3 text-xs font-bold text-light-primary"
          >
            Buka Rute Peta ke Barak Pengungsian Terdekat →
          </Link>
        </section>
      </main>

      <footer className="max-w-4xl w-full mx-auto">
        <button
          type="button"
          disabled={confirming}
          onClick={() => void handleConfirmSafe()}
          className="w-full min-h-14 inline-flex items-center justify-center rounded-full bg-stage-3 px-6 py-4 text-lg font-bold text-on-stage-3 shadow-xl disabled:opacity-60"
        >
          {confirming ? "MENGONFIRMASI..." : "SAYA SUDAH AMAN"}
        </button>
      </footer>
    </div>
  );
}

export default function EmergencyPopupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-stage-8 text-on-stage-8 text-sm font-bold">
          Memuat Status Darurat...
        </div>
      }
    >
      <EmergencyPopupContent />
    </Suspense>
  );
}
