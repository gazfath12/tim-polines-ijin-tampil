"use client";

import Link from "next/link";
import { useState } from "react";
import { Attribution } from "@/components/Attribution";
import { PhanduMascot } from "@/components/PhanduMascot";
import { STAGE_LIST, STAGES } from "@/lib/stages";
import { speakIndonesian, stopSpeech } from "@/lib/tts";
import type {
  DisasterCardSummary,
  PhanduExpression,
  StageCode,
} from "@/types/phandu";

const MOCK_CARDS: DisasterCardSummary[] = [
  {
    id: "merapi",
    category: "VOLCANO",
    title: "Gunung Merapi",
    region: "DI Yogyakarta - Sleman",
    stageCode: "STAGE_4",
    statusLabel: "Waspada (Level II) ↑ Naik dari Normal",
    hazardRadiusKm: 3.0,
    coordinates: {
      latitude: -7.5407,
      longitude: 110.4457,
    },
    ttsScript:
      "Halo! Di daerahmu, Gunung Merapi berstatus Waspada Level 2, naik dari Normal. Tetap tenang dan ikuti arahan petugas.",
    updatedAtWib: "Min, 13 Des · 14:30 WIB",
  },
  {
    id: "gempa-gk",
    category: "EARTHQUAKE",
    title: "Gempa M 5.2, Gunungkidul",
    region: "DI Yogyakarta - Kedalaman 10 km",
    stageCode: "STAGE_1",
    statusLabel: "≈ Tidak Berpotensi Tsunami",
    hazardRadiusKm: 50.0,
    coordinates: {
      latitude: -8.03,
      longitude: 110.61,
    },
    ttsScript:
      "Gempa magnitudo 5 koma 2 terjadi di Gunungkidul, kedalaman 10 kilometer, tidak berpotensi tsunami.",
    updatedAtWib: "Min, 13 Des · 14:15 WIB",
  },
];

const PHANDU_CYCLE: Array<{ expression: PhanduExpression; text: string }> = [
  {
    expression: "informing",
    text: "Halo! Di daerahmu, Gunung Merapi berstatus Waspada (Level II) ↑ naik dari Normal. Ikuti arahan petugas.",
  },
  {
    expression: "idle",
    text: "Siapkan tas siaga berisi dokumen penting, obat, air minum, dan senter di tempat yang mudah diraih.",
  },
  {
    expression: "alert",
    text: "Jika peringatan darurat aktif, segera menuju titik kumpul aman dan tekan Saya Sudah Aman setelah tiba.",
  },
];

export default function HomePage() {
  const [isOffline, setIsOffline] = useState(false);
  const [muted, setMuted] = useState(false);
  const [activeStage, setActiveStage] = useState<StageCode>("STAGE_4");
  const [cycleIndex, setCycleIndex] = useState(0);
  const [bubbleText, setBubbleText] = useState(PHANDU_CYCLE[0].text);
  const [expression, setExpression] = useState<PhanduExpression>("informing");

  function handlePhanduTap() {
    const nextIdx = (cycleIndex + 1) % PHANDU_CYCLE.length;
    setCycleIndex(nextIdx);
    const nextState = PHANDU_CYCLE[nextIdx];
    setExpression(nextState.expression);
    setBubbleText(nextState.text);
    speakIndonesian(nextState.text, muted);
  }

  function handleCardTap(card: DisasterCardSummary) {
    setActiveStage(card.stageCode);
    setExpression(STAGES[card.stageCode].expression);
    setBubbleText(card.ttsScript);
    speakIndonesian(card.ttsScript, muted);
  }

  function handleToggleMute() {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (nextMuted) {
      stopSpeech();
    }
  }

  return (
    <div className="min-h-screen w-full max-w-5xl mx-auto flex flex-col justify-between px-5 py-5 gap-6">
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOffline((prev) => !prev)}
          className={`inline-flex items-center gap-2 min-h-12 px-4 rounded-full text-xs font-semibold shadow-sm ${
            isOffline
              ? "bg-light-surface-container text-light-on-surface-variant"
              : "bg-stage-3-container text-on-stage-3-container"
          }`}
        >
          {!isOffline ? (
            <span className="h-2 w-2 rounded-full bg-stage-3" aria-hidden="true" />
          ) : null}
          <span>{isOffline ? "Offline Data Lama" : "Live"}</span>
        </button>

        <div className="flex items-center gap-2">
          <Link
            href="/emergency?demo=1"
            className="inline-flex items-center min-h-12 px-3.5 rounded-full bg-stage-4 text-on-stage-4 text-xs font-bold shadow-sm hover:opacity-90"
          >
            [SIMULASI DEMO]
          </Link>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? "Aktifkan suara Phandu" : "Bisukan suara Phandu"}
            className="inline-flex items-center justify-center min-h-12 min-w-12 px-3 rounded-full border border-light-outline-variant bg-light-surface text-xs font-semibold shadow-sm"
          >
            {muted ? "Bisukan" : "Suara"}
          </button>

          <Link
            href="/map"
            aria-label="Buka Peta Satelit"
            className="inline-flex items-center justify-center min-h-12 px-4 rounded-full border border-light-outline-variant bg-light-surface text-xs font-bold shadow-sm"
          >
            Peta
          </Link>

          <Link
            href="/"
            aria-label="Profil dan Akun"
            className="inline-flex items-center justify-center min-h-12 px-4 rounded-full border border-light-outline-variant bg-light-surface text-xs font-bold shadow-sm"
          >
            Profil
          </Link>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 flex flex-col gap-3">
          <div>
            <h1 className="text-xl lg:text-2xl font-extrabold text-light-on-surface">
              Hai, Warga Siaga
            </h1>
            <p className="text-xs lg:text-sm text-light-on-surface-variant">
              Pantau status bencana di sekitarmu
            </p>
          </div>

          <div className="rounded-[20px] border border-stage-6/30 bg-[#FFF3EC] p-5 flex flex-col items-center gap-4 shadow-sm">
            <div
              aria-live="polite"
              className="relative w-full rounded-[16px] border border-stage-6/25 bg-light-surface p-4 shadow-sm"
            >
              <p className="text-sm text-light-on-surface">{bubbleText}</p>
              <div
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-4 w-4 rotate-45 border-b border-r border-stage-6/25 bg-light-surface"
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              onClick={handlePhanduTap}
              className="flex flex-col items-center gap-1.5 rounded-[20px] p-1 active:scale-95 transition-transform"
            >
              <PhanduMascot expression={expression} size={156} />
              <span className="text-xs font-semibold text-light-on-surface-variant">
                Ketuk Phandu untuk bicara
              </span>
            </button>
          </div>
        </section>

        <section className="lg:col-span-7 flex flex-col gap-5">
          <div
            aria-label="Matriks 8 Stage Kondisi Bencana"
            className="grid grid-cols-4 sm:grid-cols-8 gap-2 justify-items-center"
          >
            {STAGE_LIST.map((stage) => {
              const isActive = stage.code === activeStage;
              return (
                <button
                  key={stage.code}
                  type="button"
                  onClick={() => {
                    setActiveStage(stage.code);
                    setExpression(stage.expression);
                    setBubbleText(stage.label);
                    speakIndonesian(stage.label, muted);
                  }}
                  className="flex flex-col items-center gap-1 min-h-12 min-w-12"
                  aria-label={stage.label}
                >
                  <span
                    className={`inline-flex items-center justify-center rounded-full font-bold shadow-sm ${
                      stage.bgClass
                    } ${stage.textClass} ${
                      isActive
                        ? `h-12 w-12 text-base ring-4 ${stage.ringClass}`
                        : "h-10 w-10 text-xs"
                    }`}
                  >
                    {stage.symbol}
                  </span>
                  <span className="text-[11px] font-semibold text-light-on-surface-variant">
                    {stage.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-light-on-surface">
                Status terkini
              </h2>
              <p className="text-xs text-light-on-surface-variant">
                Terbaru di kiri · klik kartu untuk TTS &amp; Peta
              </p>
            </div>
            <span className="rounded-full border border-light-outline-variant bg-light-surface-container-low px-3 py-1 text-[11px] font-bold text-light-on-surface-variant">
              DATA DEMO
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {MOCK_CARDS.map((card) => {
              const stage = STAGES[card.stageCode];
              const mapHref = `/map?lat=${card.coordinates.latitude}&lng=${card.coordinates.longitude}&eventId=${card.id}`;
              return (
                <div
                  key={card.id}
                  className="w-full rounded-[20px] border border-light-outline-variant bg-light-surface p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <button
                    type="button"
                    onClick={() => handleCardTap(card)}
                    className="text-left flex flex-col gap-1.5 flex-1"
                  >
                    <span className="text-[11px] font-semibold text-light-on-surface-variant">
                      {card.updatedAtWib}
                    </span>
                    <h3 className="text-base lg:text-lg font-bold text-light-on-surface">
                      {card.title}
                    </h3>
                    <p className="text-xs text-light-on-surface-variant">
                      {card.region} · ({card.coordinates.latitude.toFixed(4)},{" "}
                      {card.coordinates.longitude.toFixed(4)})
                    </p>
                    <span
                      className={`mt-1 inline-flex items-center self-start rounded-full px-3 py-1 text-xs font-semibold ${stage.containerBgClass} ${stage.containerTextClass}`}
                    >
                      {card.statusLabel}
                    </span>
                  </button>

                  <Link
                    href={mapHref}
                    className="shrink-0 inline-flex items-center justify-center min-h-12 px-4 rounded-full bg-light-primary text-light-on-primary text-xs font-bold shadow-sm hover:opacity-90"
                  >
                    Lihat di Peta →
                  </Link>
                </div>
              );
            })}
          </div>

          <Link
            href="/map"
            className="w-full rounded-[20px] border border-light-outline-variant bg-brand-navy p-4 text-on-brand-navy shadow-sm flex items-center justify-between gap-4 hover:opacity-95"
          >
            <div>
              <p className="text-xs font-semibold text-accent-teal">
                Peta Satelit Interaktif (Dummy DIY)
              </p>
              <p className="text-sm font-bold">
                Lihat Radius Merapi, Episentrum Gempa &amp; Barak Terdekat
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-light-surface px-3.5 py-2 text-xs font-bold text-light-on-surface">
              Buka Peta →
            </span>
          </Link>

          <Attribution updatedAt="14:30 WIB" isStale={isOffline} />
        </section>
      </main>
    </div>
  );
}
