"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Attribution } from "@/components/Attribution";
import { OnboardingTour } from "@/components/OnboardingTour";
import { PhanduMascot } from "@/components/PhanduMascot";
import {
  ApiClientError,
  apiGetActiveEvacuation,
  apiGetDisasterTts,
  apiGetHomescreen,
  apiResetDemo,
  apiSendHeartbeat,
  apiTriggerDemoDisaster,
  getAuthToken,
  getStoredUser,
  isUuid,
} from "@/lib/api";
import { STAGES } from "@/lib/stages";
import { subscribeToWebPush } from "@/lib/push";
import { speakIndonesian, stopSpeech } from "@/lib/tts";
import type {
  Coordinates,
  HomescreenEventItem,
  PhanduExpression,
  StageCode,
} from "@/types/phandu";

interface StatusCardItem {
  id: string;
  iconSrc: string;
  iconAlt: string;
  dateLabel: string;
  pillClass: string;
  timeLabel: string;
  locationTitle: string;
  statusDesc: string;
  stageCode: StageCode;
  ttsScript: string;
  coordinates: Coordinates | null;
  isDemo: boolean;
}

const DEMO_STATUS_ITEMS: StatusCardItem[] = [
  {
    id: "pesisir-a",
    iconSrc: "/images/status-tsunami.png",
    iconAlt: "Gempa bumi berpotensi tsunami",
    dateLabel: "Min, 13 Des",
    pillClass: "bg-[#0B80D0] text-white",
    timeLabel: "12.41 WIB",
    locationTitle: "Pesisir Contoh A",
    statusDesc: "Gempa bumi berpotensi tsunami",
    stageCode: "STAGE_2",
    ttsScript:
      "Peringatan Pesisir Contoh A: Gempa bumi berpotensi tsunami terdeteksi pada pukul 12.41 WIB. Segera menjauh dari pantai menuju tempat tinggi.",
    coordinates: { latitude: -8.03, longitude: 110.61 },
    isDemo: true,
  },
  {
    id: "gunung-b",
    iconSrc: "/images/status-awas.png",
    iconAlt: "Gunung api Awas",
    dateLabel: "Min, 13 Des",
    pillClass: "bg-[#D92D20] text-white",
    timeLabel: "08.15 WIB",
    locationTitle: "Gunung Contoh B",
    statusDesc: "Gunung api Awas",
    stageCode: "STAGE_8",
    ttsScript:
      "Peringatan Gunung Contoh B: Status gunung api AWAS Level 4 pada pukul 08.15 WIB. Segera evakuasi mengikuti arahan petugas.",
    coordinates: { latitude: -7.5407, longitude: 110.4457 },
    isDemo: true,
  },
  {
    id: "gunung-c",
    iconSrc: "/images/status-siaga-naik.png",
    iconAlt: "Gunung api Siaga, naik dari Waspada",
    dateLabel: "Sab, 12 Des",
    pillClass: "bg-[#F26B1D] text-white",
    timeLabel: "17.30 WIB",
    locationTitle: "Gunung Contoh C",
    statusDesc: "Gunung api Siaga, naik dari Waspada",
    stageCode: "STAGE_6",
    ttsScript:
      "Halo! Di daerahmu, Gunung Contoh C, status gunung api SIAGA naik dari Waspada. Ikuti arahan petugas.",
    coordinates: { latitude: -7.5407, longitude: 110.4457 },
    isDemo: true,
  },
  {
    id: "kab-d",
    iconSrc: "/images/status-gempa.png",
    iconAlt: "Gempa bumi tidak berpotensi tsunami",
    dateLabel: "Jum, 11 Des",
    pillClass: "bg-stage-1 text-on-stage-1",
    timeLabel: "05.52 WIB",
    locationTitle: "Kab. Contoh D",
    statusDesc: "Gempa bumi tidak berpotensi tsunami",
    stageCode: "STAGE_1",
    ttsScript:
      "Info Kab. Contoh D: Gempa bumi tidak berpotensi tsunami tercatat pada pukul 05.52 WIB. Tetap waspada terhadap gempa susulan.",
    coordinates: { latitude: -8.01, longitude: 110.33 },
    isDemo: true,
  },
  {
    id: "gunung-h",
    iconSrc: "/images/status-siaga-turun.png",
    iconAlt: "Gunung api Siaga, turun dari Awas",
    dateLabel: "Kam, 10 Des",
    pillClass: "bg-[#F26B1D] text-white",
    timeLabel: "21.05 WIB",
    locationTitle: "Gunung Contoh H",
    statusDesc: "Gunung api Siaga, turun dari Awas",
    stageCode: "STAGE_7",
    ttsScript:
      "Info Gunung Contoh H: Status gunung api SIAGA turun dari Awas pada pukul 21.05 WIB. Tetap patuhi radius aman PVMBG.",
    coordinates: null,
    isDemo: true,
  },
];

function getStageVisuals(stageCode: StageCode): {
  iconSrc: string;
  pillClass: string;
} {
  switch (stageCode) {
    case "STAGE_2":
      return {
        iconSrc: "/images/status-tsunami.png",
        pillClass: "bg-[#0B80D0] text-white",
      };
    case "STAGE_1":
      return {
        iconSrc: "/images/status-gempa.png",
        pillClass: "bg-stage-1 text-on-stage-1",
      };
    case "STAGE_8":
      return {
        iconSrc: "/images/status-awas.png",
        pillClass: "bg-[#D92D20] text-white",
      };
    case "STAGE_6":
      return {
        iconSrc: "/images/status-siaga-naik.png",
        pillClass: "bg-[#F26B1D] text-white",
      };
    case "STAGE_7":
      return {
        iconSrc: "/images/status-siaga-turun.png",
        pillClass: "bg-[#F26B1D] text-white",
      };
    case "STAGE_4":
      return {
        iconSrc: "/images/status-siaga-naik.png",
        pillClass: "bg-stage-4 text-on-stage-4",
      };
    case "STAGE_5":
      return {
        iconSrc: "/images/status-siaga-turun.png",
        pillClass: "bg-stage-5 text-on-stage-5",
      };
    case "STAGE_3":
    default:
      return {
        iconSrc: "/images/status-siaga-turun.png",
        pillClass: "bg-stage-3 text-on-stage-3",
      };
  }
}

function mapApiEventToCard(item: HomescreenEventItem): StatusCardItem {
  const stageDef = STAGES[item.stage_code] ?? STAGES.STAGE_4;
  const visuals = getStageVisuals(item.stage_code);
  return {
    id: item.id,
    iconSrc: visuals.iconSrc,
    iconAlt: item.status_label,
    dateLabel: item.is_demo
      ? `[DEMO] ${stageDef.shortLabel}`
      : `${stageDef.symbol} ${stageDef.shortLabel}`,
    pillClass: visuals.pillClass,
    timeLabel: item.region || "Indonesia",
    locationTitle: item.title,
    statusDesc: item.status_label,
    stageCode: item.stage_code,
    ttsScript:
      item.simplified_tts_script ||
      `${item.title} di ${item.region}: ${item.status_label}.`,
    coordinates: item.coordinates,
    isDemo: item.is_demo,
  };
}

function buildOnboardingText(name: string): string {
  return `Halo ${name}! Selamat datang di aplikasi PHANDU, Teman Siaga Panduan Saat Bencana. Saya akan kenalkan fiturnya: ikon Peta di atas untuk melihat zona bahaya dan titik kumpul terdekat, ikon Profil untuk data diri dan kontak daruratmu, serta kartu Status Terkini di bawah yang bisa kamu geser dan ketuk untuk mendengar info bencana tiap wilayah. Jika peringatan darurat aktif, ikuti arahan evakuasi dan tekan Saya Sudah Aman.`;
}

function buildSummaryFromItems(items: StatusCardItem[]): string {
  if (items.length === 0) {
    return "Halo! Saat ini tidak ada kenaikan status gunung api maupun gempa signifikan dalam 24 jam terakhir. Tetap siaga bersama PHANDU.";
  }
  const preview = items
    .slice(0, 3)
    .map((it) => `${it.locationTitle} (${STAGES[it.stageCode].shortLabel})`)
    .join(", ");
  return `Halo! Saat ini terpantau wilayah bencana aktif: ${preview}. Ketuk kartu di bawah untuk mendengar detail tiap wilayah.`;
}

export default function HomePage() {
  const router = useRouter();
  const [userName, setUserName] = useState("Warga Siaga");
  const [userId, setUserId] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [isLiveApi, setIsLiveApi] = useState(false);
  const [muted, setMuted] = useState(false);
  const [statusItems, setStatusItems] =
    useState<StatusCardItem[]>(DEMO_STATUS_ITEMS);
  const [selectedId, setSelectedId] = useState<string>("gunung-c");
  const [cycleIndex, setCycleIndex] = useState(0);
  const [customBubbleText, setCustomBubbleText] = useState<string | null>(null);
  const [expression, setExpression] = useState<PhanduExpression>("informing");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [mouthPulse, setMouthPulse] = useState(0);
  const [demoLoading, setDemoLoading] = useState(false);
  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const statusRef = useRef<HTMLElement>(null);
  const mapBtnRef = useRef<HTMLAnchorElement>(null);
  const [scrollPct, setScrollPct] = useState(0);
  const hasGreetedRef = useRef(false);
  const [permStep, setPermStep] = useState<
    "none" | "location" | "notification"
  >("none");
  const [installPrompt, setInstallPrompt] = useState<{
    prompt: () => Promise<void>;
  } | null>(null);

  const speakWithSync = useCallback(
    (text: string) => {
      speakIndonesian(text, muted, {
        onStart: () => setIsSpeaking(true),
        onBoundary: () => setMouthPulse((p) => p + 1),
        onEnd: () => setIsSpeaking(false),
      });
    },
    [muted],
  );

  function startPermissionFlowIfNeeded() {
    if (
      typeof window !== "undefined" &&
      window.localStorage.getItem("phandu_permissions_prompted") !== "1"
    ) {
      setPermStep("location");
    }
  }

  useEffect(() => {
    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as unknown as { prompt: () => Promise<void> });
    }
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  // Kirim heartbeat ke POST /api/v1/locations/heartbeat & buka Popup Darurat jika evacuation.active === true
  const sendHeartbeatCoords = useCallback(
    async (coords: Coordinates) => {
      setUserCoords(coords);
      if (!getAuthToken()) return;
      try {
        const hb = await apiSendHeartbeat(coords);
        if (hb.evacuation.active) {
          router.push(
            hb.evacuation.isDemo ? "/emergency?demo=1" : "/emergency",
          );
          return;
        }
        // §4.1 & §11.6: STAGE_2 nyata hanya menghasilkan CRITICAL_TSUNAMI_ADVISORY tanpa timer
        const tsunamiAdvisory = hb.hazards.find(
          (h) => h.action === "CRITICAL_TSUNAMI_ADVISORY",
        );
        if (tsunamiAdvisory) {
          const msg = `PERINGATAN TSUNAMI: ${tsunamiAdvisory.title}. Segera menjauh dari pantai menuju daratan tinggi dan ikuti arahan resmi BMKG/BPBD.`;
          setExpression("critical");
          setCustomBubbleText(msg);
          speakWithSync(msg);
        }
      } catch {
        // Abaikan kegagalan jaringan heartbeat latar belakang
      }
    },
    [router, speakWithSync],
  );

  function handleEnableLocation() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setPermStep("notification");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void sendHeartbeatCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        if (permStep === "location") setPermStep("notification");
      },
      () => {
        if (permStep === "location") setPermStep("notification");
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  // Heartbeat GPS berkala setiap 45 detik bila token tersedia & izin lokasi sudah diberikan
  useEffect(() => {
    if (
      typeof navigator === "undefined" ||
      !("geolocation" in navigator) ||
      !getAuthToken()
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          void sendHeartbeatCoords({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        () => {
          // Izin belum diberikan atau GPS timeout
        },
        { enableHighAccuracy: true, timeout: 5000 },
      );
    }, 45000);

    return () => window.clearInterval(interval);
  }, [sendHeartbeatCoords]);

  function finishPermissionFlow() {
    setPermStep("none");
    if (typeof window !== "undefined") {
      window.localStorage.setItem("phandu_permissions_prompted", "1");
    }
  }

  async function handleEnableNotif() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      finishPermissionFlow();
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted" && "serviceWorker" in navigator) {
      void subscribeToWebPush();
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        reg.showNotification("PHANDU — Notifikasi Siaga Aktif", {
          body: "Anda akan menerima peringatan zona bahaya MAGMA Indonesia (PVMBG).",
          icon: "/icons/icon-192.png",
        });
      }
    }
    finishPermissionFlow();
  }

  const loadHomescreenData = useCallback(
    async (signal?: AbortSignal) => {
      if (!getAuthToken()) return;
      try {
        const [homeRes, activeEvac] = await Promise.all([
          apiGetHomescreen(signal),
          apiGetActiveEvacuation(signal).catch(() => ({ active: false as const })),
        ]);

        if (
          activeEvac.active &&
          activeEvac.phase !== "RESOLVED" &&
          activeEvac.safetyStatus === "PENDING"
        ) {
          router.push(activeEvac.isDemo ? "/emergency?demo=1" : "/emergency");
          return;
        }

        const mapped: StatusCardItem[] = [
          ...homeRes.volcanoes.map(mapApiEventToCard),
          ...homeRes.earthquakes.map(mapApiEventToCard),
        ];

        setIsLiveApi(true);
        setIsOffline(false);

        if (mapped.length > 0) {
          setStatusItems(mapped);
          setSelectedId(mapped[0].id);
          setExpression(STAGES[mapped[0].stageCode].expression);
          const summary = buildSummaryFromItems(mapped);
          if (window.localStorage.getItem("phandu_onboarded") === "1") {
            setCustomBubbleText(summary);
            if (!muted) {
              hasGreetedRef.current = true;
              speakWithSync(summary);
            }
          }
        } else {
          setStatusItems([]);
          const emptyMsg = buildSummaryFromItems([]);
          if (window.localStorage.getItem("phandu_onboarded") === "1") {
            setCustomBubbleText(emptyMsg);
            setExpression("idle");
            if (!muted) {
              hasGreetedRef.current = true;
              speakWithSync(emptyMsg);
            }
          }
        }
      } catch (err) {
        if (err instanceof ApiClientError && err.code === "NETWORK_ERROR") {
          setIsOffline(true);
        }
      }
    },
    [router],
  );

  // Inisialisasi profil user, onboarding TTS, dan fetch GET /api/v1/homescreen
  useEffect(() => {
    const controller = new AbortController();
    const storedUser = getStoredUser();
    const storedName =
      storedUser?.fullName ||
      window.localStorage.getItem("phandu_user_name") ||
      "Warga Siaga";
    const storedId =
      storedUser?.id ||
      window.localStorage.getItem("phandu_user_id") ||
      storedName;

    queueMicrotask(() => {
      setUserName(storedName);
      setUserId(storedId);

      const isReturning =
        window.localStorage.getItem("phandu_onboarded") === "1";
      const onboardingMsg = buildOnboardingText(storedName);
      const defaultSummary = buildSummaryFromItems(DEMO_STATUS_ITEMS);
      const initialText = isReturning ? defaultSummary : onboardingMsg;

      if (!isReturning) {
        setCustomBubbleText(onboardingMsg);
        setExpression("idle");
        window.localStorage.setItem("phandu_onboarded", "1");
        if (!muted) {
          hasGreetedRef.current = true;
          speakWithSync(onboardingMsg);
        }
      } else if (!getAuthToken()) {
        setCustomBubbleText(defaultSummary);
        setExpression("informing");
        if (!muted) {
          hasGreetedRef.current = true;
          speakWithSync(defaultSummary);
        }
      }

      void loadHomescreenData(controller.signal);
    });

    function handleFirstInteraction() {
      if (hasGreetedRef.current || muted) return;
      hasGreetedRef.current = true;
      const summary = buildSummaryFromItems(DEMO_STATUS_ITEMS);
      speakWithSync(summary);
    }
    window.addEventListener("pointerdown", handleFirstInteraction, {
      once: true,
    });
    return () => {
      controller.abort();
      window.removeEventListener("pointerdown", handleFirstInteraction);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handlePhanduTap() {
    const summaryText = buildSummaryFromItems(statusItems);
    const cycle: Array<{ expression: PhanduExpression; text: string }> = [
      { expression: "informing", text: summaryText },
      {
        expression: "idle",
        text: "Siapkan tas siaga berisi dokumen penting, obat, air minum, dan senter di tempat yang mudah diraih.",
      },
      {
        expression: "alert",
        text: "Jika peringatan darurat aktif, segera menuju titik kumpul aman dan tekan Saya Sudah Aman setelah tiba.",
      },
    ];
    const nextIdx = (cycleIndex + 1) % cycle.length;
    setCycleIndex(nextIdx);
    const nextState = cycle[nextIdx];
    setExpression(nextState.expression);
    setCustomBubbleText(nextState.text);
    speakWithSync(nextState.text);
  }

  async function handleCardTap(item: StatusCardItem) {
    stopSpeech();
    setSelectedId(item.id);
    setExpression(STAGES[item.stageCode].expression);

    let scriptToSpeak = item.ttsScript;
    if (isUuid(item.id) && getAuthToken()) {
      try {
        const ttsRes = await apiGetDisasterTts(item.id);
        if (ttsRes.tts_script) {
          scriptToSpeak = ttsRes.tts_script;
        }
      } catch {
        // Fallback ke simplified_tts_script yang sudah ada di item
      }
    }

    setCustomBubbleText(scriptToSpeak);
    speakWithSync(scriptToSpeak);
  }

  async function handleTriggerDemo() {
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
      // Lanjut ke halaman simulasi lokal bila server offline
    } finally {
      setDemoLoading(false);
      router.push("/emergency?demo=1");
    }
  }

  async function handleResetDemo() {
    if (!getAuthToken()) return;
    try {
      await apiResetDemo();
      await loadHomescreenData();
    } catch {
      // Abaikan jika gagal
    }
  }

  function handleToggleMute() {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (nextMuted) {
      stopSpeech();
      setIsSpeaking(false);
    }
  }

  function handleScrollPrev() {
    scrollerRef.current?.scrollBy({ left: -180, behavior: "smooth" });
  }

  function handleScrollNext() {
    scrollerRef.current?.scrollBy({ left: 180, behavior: "smooth" });
  }

  function handleScrollerScroll() {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setScrollPct(maxScroll > 0 ? el.scrollLeft / maxScroll : 0);
  }

  const selectedCard = statusItems.find((it) => it.id === selectedId);
  const hasDemoItems = !isLiveApi || statusItems.some((it) => it.isDemo);

  return (
    <div className="min-h-screen w-full max-w-[440px] lg:max-w-5xl mx-auto flex flex-col justify-between px-5 lg:px-8 pt-4 lg:py-6 pb-6 gap-5 lg:gap-8">
      {/* 1. Compact Header */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOffline((v) => !v)}
          className={`inline-flex items-center gap-1.5 min-h-12 px-3.5 lg:px-4 py-2 rounded-full text-xs font-semibold shadow-sm transition-colors ${
            isOffline
              ? "bg-light-surface-container text-light-on-surface-variant"
              : "bg-stage-3-container text-on-stage-3-container"
          }`}
        >
          {!isOffline && (
            <span
              className="w-2 h-2 rounded-full bg-stage-3"
              aria-hidden="true"
            />
          )}
          <span>{isOffline ? "Offline - Data Lama" : "Live"}</span>
        </button>

        <div className="flex items-center gap-1.5 lg:gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={
              muted ? "Aktifkan suara Phandu" : "Bisukan suara Phandu"
            }
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface text-light-on-surface border border-light-outline-variant shadow-sm hover:bg-light-surface-container-low"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              {muted ? "volume_off" : "volume_up"}
            </span>
          </button>

          <Link
            ref={mapBtnRef}
            href="/map"
            aria-label="Buka Peta Bencana"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface text-light-on-surface border border-light-outline-variant shadow-sm hover:bg-light-surface-container-low"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              map
            </span>
          </Link>

          <Link
            href="/profile"
            aria-label="Profil pengguna"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface text-light-on-surface border border-light-outline-variant shadow-sm hover:bg-light-surface-container-low"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              person
            </span>
          </Link>
        </div>
      </header>

      {/* 2. Main Beranda Siaga Layout */}
      <main className="flex-1 flex flex-col gap-4 lg:gap-6 min-w-0">
        {/* Page Heading */}
        <div className="flex flex-col gap-0.5 min-w-0">
          <h1 className="text-[22px] lg:text-[28px] leading-[28px] lg:leading-[34px] font-bold tracking-[-0.2px] text-light-on-surface truncate">
            Hai, {userName}
          </h1>
          <p className="text-sm lg:text-base text-light-on-surface-variant">
            Pantau status bencana di sekitarmu
          </p>
        </div>

        {/* 3. Hero Card (#FDEDEA) */}
        <section
          ref={heroRef}
          aria-label="Pesan Status Gunung Api"
          className="bg-[#FDEDEA] rounded-[20px] px-4 pt-4 pb-3 lg:px-8 lg:py-6 flex flex-col lg:flex-row-reverse items-center justify-center gap-3 lg:gap-8"
        >
          {/* White Speech Bubble with #F26B1D border */}
          <div className="relative bg-light-surface text-light-on-surface rounded-[20px] px-4 py-3 lg:p-6 border-2 border-[#F26B1D] shadow-sm w-full lg:max-w-sm">
            <div className="flex items-start gap-2">
              {customBubbleText ? (
                <div className="flex-1 flex flex-col gap-1.5">
                  <p className="text-sm lg:text-base leading-relaxed text-light-on-surface text-pretty">
                    {customBubbleText}
                  </p>
                  {selectedCard?.coordinates && (
                    <Link
                      href={`/map?eventId=${encodeURIComponent(selectedCard.id)}&lat=${selectedCard.coordinates.latitude}&lng=${selectedCard.coordinates.longitude}`}
                      className="self-start text-xs font-bold text-light-secondary hover:underline"
                    >
                      Lihat lokasi di Peta →
                    </Link>
                  )}
                </div>
              ) : (
                <p className="text-sm lg:text-base leading-relaxed text-light-on-surface text-pretty flex-1">
                  Halo! Di daerahmu,{" "}
                  <strong className="font-bold">Gunung Contoh C,</strong> status
                  gunung api{" "}
                  <strong className="font-bold text-[#F26B1D]">SIAGA ↑</strong>{" "}
                  naik dari Waspada. Ikuti arahan petugas.
                </p>
              )}
              <span
                className="material-symbols-outlined text-[18px] text-light-secondary shrink-0 mt-0.5"
                aria-label={muted ? "Suara dibisukan" : "Suara siap diputar"}
              >
                {muted ? "volume_off" : "graphic_eq"}
              </span>
            </div>
            {/* Bubble Pointer: bottom on mobile, left on desktop */}
            <div
              className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 lg:bottom-auto lg:-left-2.5 lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-0 w-4 h-4 bg-light-surface border-r-2 border-b-2 lg:border-r-0 lg:border-l-2 lg:border-b-2 border-[#F26B1D] rotate-45"
              aria-hidden="true"
            />
          </div>

          {/* Volcano Mascot sitting directly on #FDEDEA */}
          <button
            type="button"
            onClick={handlePhanduTap}
            aria-label="Ketuk Phandu untuk bicara"
            className="shrink-0 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-teal active:scale-95 transition-transform"
          >
            <PhanduMascot
              expression={expression}
              size={224}
              isSpeaking={isSpeaking}
              mouthPulse={mouthPulse}
              className="w-52 lg:w-64"
            />
          </button>
        </section>

        {/* 4. White Card: Status terkini (Horizontally Scrollable History List) */}
        <section
          ref={statusRef}
          aria-label="Status terkini"
          className="bg-light-surface text-light-on-surface rounded-[20px] border border-light-outline-variant shadow-sm p-3.5 lg:p-6 flex flex-col gap-3 lg:gap-4"
        >
          <div className="flex flex-col gap-0.5 px-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base lg:text-lg font-bold text-light-on-surface">
                Status terkini
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase shrink-0 ${
                  hasDemoItems
                    ? "bg-light-surface-container-low text-light-on-surface-variant"
                    : "bg-stage-3-container text-on-stage-3-container"
                }`}
              >
                {hasDemoItems ? "[SIMULASI DEMO]" : "MAGMA LIVE"}
              </span>
            </div>
            <p className="text-xs lg:text-sm text-light-on-surface-variant">
              Terbaru di kiri · geser untuk riwayat →
            </p>
          </div>

          {statusItems.length === 0 ? (
            <p className="py-6 text-center text-sm text-light-on-surface-variant">
              Belum ada aktivitas gunung api di atas Normal atau gempa dalam 24
              jam terakhir.
            </p>
          ) : (
            <>
              <div className="relative">
                {/* Round Arrow Button on the Left */}
                <button
                  type="button"
                  onClick={handleScrollPrev}
                  aria-label="Geser ke riwayat sebelumnya"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-light-surface border border-light-outline-variant shadow-md flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low active:scale-95 transition-transform z-10"
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    chevron_left
                  </span>
                </button>

                <div
                  ref={scrollerRef}
                  onScroll={handleScrollerScroll}
                  className="flex flex-nowrap overflow-x-auto no-scrollbar gap-3 lg:gap-6 items-start px-9 scroll-smooth"
                >
                  {statusItems.map((item) => {
                    const isSelected = selectedId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void handleCardTap(item)}
                        className={`w-[120px] lg:w-[190px] shrink-0 flex flex-col items-center text-center gap-1 lg:gap-2 p-1.5 rounded-2xl transition-opacity hover:opacity-90 ${
                          isSelected ? "bg-[#FDEDEA]/45" : ""
                        }`}
                      >
                        <div className="h-12 lg:h-20 flex items-center justify-center">
                          <img
                            src={item.iconSrc}
                            alt={item.iconAlt}
                            className="h-11 lg:h-18 w-auto object-contain"
                          />
                        </div>
                        <span
                          className={`inline-flex items-center justify-center px-2.5 lg:px-3.5 py-0.5 lg:py-1 rounded-full text-[11px] lg:text-[13px] leading-tight font-bold whitespace-nowrap ${item.pillClass}`}
                        >
                          {item.dateLabel}
                        </span>
                        <span className="w-full truncate text-[11px] lg:text-xs leading-tight text-light-on-surface-variant tabular-nums">
                          {item.timeLabel}
                        </span>
                        <p className="w-full truncate text-xs lg:text-base leading-tight font-bold text-light-on-surface">
                          {item.locationTitle}
                        </p>
                        <p className="line-clamp-2 text-[11px] lg:text-sm leading-tight text-light-on-surface-variant text-balance">
                          {item.statusDesc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Round Arrow Button on the Right */}
                <button
                  type="button"
                  onClick={handleScrollNext}
                  aria-label="Geser ke riwayat berikutnya"
                  className="absolute right-0 top-1/2 -translate-y-1/2 w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-light-surface border border-light-outline-variant shadow-md flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low active:scale-95 transition-transform z-10"
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                  >
                    chevron_right
                  </span>
                </button>
              </div>

              {/* Thin Scroll Indicator Below Items */}
              <div
                className="h-1 w-full bg-light-surface-container rounded-full overflow-hidden"
                aria-hidden="true"
              >
                <div
                  className="h-full w-1/2 bg-light-outline/60 rounded-full transition-transform duration-150"
                  style={{ transform: `translateX(${scrollPct * 100}%)` }}
                />
              </div>
            </>
          )}
        </section>
      </main>

      <div className="flex flex-col items-center gap-2">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={demoLoading}
            onClick={() => void handleTriggerDemo()}
            className="inline-flex items-center gap-1 rounded-full bg-stage-8 px-3.5 py-1.5 text-xs font-bold text-on-stage-8 hover:opacity-90 disabled:opacity-60"
          >
            {demoLoading
              ? "Menyiapkan Simulasi..."
              : "[SIMULASI DEMO] Peringatan Darurat"}
          </button>
          {isLiveApi && statusItems.some((it) => it.isDemo) && (
            <button
              type="button"
              onClick={() => void handleResetDemo()}
              className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface px-3.5 py-1.5 text-xs font-bold text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              Reset Demo
            </button>
          )}
          {installPrompt && (
            <button
              type="button"
              onClick={() => void installPrompt.prompt()}
              className="inline-flex items-center gap-1 rounded-full bg-light-primary px-3.5 py-1.5 text-xs font-bold text-light-on-primary hover:opacity-90"
            >
              Install Aplikasi
            </button>
          )}
        </div>
        <Attribution />
      </div>

      {/* Pre-prompt Modal: Step 1 Izin Lokasi -> Step 2 Izin Notifikasi */}
      {permStep !== "none" && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-5"
        >
          <div className="w-full max-w-sm rounded-[24px] bg-light-surface p-6 text-center shadow-2xl border border-light-outline-variant flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
              <span
                className="material-symbols-outlined text-[28px]"
                aria-hidden="true"
              >
                {permStep === "location"
                  ? "location_on"
                  : "notifications_active"}
              </span>
            </div>

            {permStep === "location" ? (
              <>
                <h2 className="text-lg font-bold text-light-on-surface">
                  Izinkan PHANDU Mengakses Lokasi
                </h2>
                <p className="text-sm text-light-on-surface-variant text-pretty">
                  Lokasi digunakan untuk mendeteksi zona bahaya gunung api atau
                  gempa di sekitarmu dan mengarahkan ke titik kumpul terdekat.
                </p>
                <div className="w-full flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleEnableLocation}
                    className="w-full min-h-12 rounded-full bg-light-primary text-light-on-primary font-bold text-sm hover:opacity-90"
                  >
                    Izinkan Lokasi
                  </button>
                  <button
                    type="button"
                    onClick={() => setPermStep("notification")}
                    className="w-full min-h-10 rounded-full text-sm font-semibold text-light-on-surface-variant hover:bg-light-surface-container-low"
                  >
                    Nanti Saja
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-lg font-bold text-light-on-surface">
                  Aktifkan Notifikasi Peringatan
                </h2>
                <p className="text-sm text-light-on-surface-variant text-pretty">
                  Dapatkan peringatan darurat real-time saat status gunung api
                  atau gempa di wilayahmu meningkat.
                </p>
                <div className="w-full flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleEnableNotif()}
                    className="w-full min-h-12 rounded-full bg-light-primary text-light-on-primary font-bold text-sm hover:opacity-90"
                  >
                    Izinkan Notifikasi
                  </button>
                  <button
                    type="button"
                    onClick={finishPermissionFlow}
                    className="w-full min-h-10 rounded-full text-sm font-semibold text-light-on-surface-variant hover:bg-light-surface-container-low"
                  >
                    Lewati
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {userId && (
        <OnboardingTour
          storageKey={`phandu_hasSeenTour:${userId}`}
          onComplete={startPermissionFlowIfNeeded}
          steps={[
            {
              target: heroRef,
              title: "Halo, aku Phandu! 👋",
              text: "Aku akan bantu membacakan berita terkini tentang bencana di daerahmu dan di seluruh Indonesia.",
            },
            {
              target: statusRef,
              title: "Pantau kondisi terbaru",
              text: "Di sini kamu bisa melihat dan memantau kondisi bencana di seluruh Indonesia. Datanya terus diperbarui. Geser untuk melihat riwayatnya.",
              showMascot: true,
            },
            {
              target: mapBtnRef,
              title: "Lihat posisimu",
              text: "Ketuk ikon peta ini untuk melihat lokasimu terhadap gunung-gunung yang ada di Indonesia.",
              showMascot: true,
              roundedFull: true,
            },
          ]}
        />
      )}
    </div>
  );
}
