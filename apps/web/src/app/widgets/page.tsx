"use client";

import Link from "next/link";
import { PhanduMascot } from "@/components/PhanduMascot";

const HISTORY_ROWS = [
  {
    id: "pesisir-a",
    icon: "/images/status-tsunami.png",
    title: "Pesisir Contoh A",
    desc: "Gempa berpotensi tsunami",
    time: "13 Des 12.41",
    timeColor: "text-[#0B80D0]",
  },
  {
    id: "gunung-b",
    icon: "/images/status-awas.png",
    title: "Gunung Contoh B",
    desc: "Gunung api Awas",
    time: "13 Des 08.15",
    timeColor: "text-[#D92D20]",
  },
  {
    id: "gunung-c",
    icon: "/images/status-siaga-naik.png",
    title: "Gunung Contoh C",
    desc: "Siaga, naik dari Waspada",
    time: "12 Des 17.30",
    timeColor: "text-[#F26B1D]",
  },
  {
    id: "kab-d",
    icon: "/images/status-gempa.png",
    title: "Kab. Contoh D",
    desc: "Gempa, tidak berpotensi tsunami",
    time: "11 Des 05.52",
    timeColor: "text-[#8B5A2B]",
  },
];

export default function DesktopWidgetsPage() {
  return (
    <main className="min-h-screen w-full bg-brand-navy px-5 py-8 flex flex-col items-center justify-center">
      <div className="w-full max-w-4xl flex flex-col gap-5">
        <div className="flex items-center justify-between text-on-brand-navy">
          <h1 className="text-lg font-bold">Widget Desktop PHANDU</h1>
          <Link
            href="/home"
            className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold hover:bg-white/20"
          >
            ← Kembali ke Beranda
          </Link>
        </div>

        {/* 1. Besar: status daerahmu */}
        <section className="rounded-[24px] bg-light-surface p-5 shadow-xl flex flex-col md:flex-row items-center gap-5">
          <div className="w-full md:w-48 h-44 rounded-[18px] bg-[#FDEDEA] flex items-center justify-center shrink-0 p-3">
            <PhanduMascot expression="informing" size={140} className="w-36" />
          </div>

          <div className="flex-1 w-full flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-light-on-surface">
                  Hai, Warga Siaga
                </h2>
                <p className="text-xs text-light-on-surface-variant">
                  Status di daerahmu
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-[10px] font-bold">
                DEMO
              </span>
            </div>

            <div className="flex items-center gap-4">
              <img
                src="/images/status-siaga-naik.png"
                alt="Gunung api Siaga"
                className="h-14 w-auto object-contain shrink-0"
              />
              <div className="flex flex-col items-start gap-1">
                <p className="text-lg font-extrabold text-light-on-surface">
                  Gunung Contoh C
                </p>
                <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#F26B1D] text-white text-xs font-bold">
                  SIAGA ↑
                </span>
                <p className="text-xs text-light-on-surface-variant">
                  Gunung api Siaga, naik dari Waspada.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-light-on-surface-variant tabular-nums">
                Diperbarui Sab, 12 Des · 17.30 WIB
              </span>
              <Link
                href="/map"
                className="rounded-full bg-brand-navy px-4 py-2 text-xs font-bold text-on-brand-navy hover:opacity-90"
              >
                Lihat peta
              </Link>
            </div>
          </div>
        </section>

        {/* Bottom Row: Sedang (riwayat) + Kecil (posisimu) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* 2. Sedang: riwayat */}
          <section className="md:col-span-7 rounded-[24px] bg-light-surface p-5 shadow-xl flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-light-on-surface">
                  Status terkini se-Indonesia
                </h2>
                <p className="text-xs text-light-on-surface-variant">
                  Terbaru di atas
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-[10px] font-bold">
                DEMO
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {HISTORY_ROWS.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-light-surface-container-low/70 px-3 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={row.icon}
                      alt={row.desc}
                      className="h-8 w-8 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-light-on-surface truncate">
                        {row.title}
                      </p>
                      <p className="text-[11px] text-light-on-surface-variant truncate">
                        {row.desc}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold tabular-nums shrink-0 ${row.timeColor}`}
                  >
                    {row.time}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Kecil: posisimu (ilustrasi) */}
          <section className="md:col-span-5 rounded-[24px] bg-light-surface p-5 shadow-xl flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-light-on-surface">
                Peta gunung
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-[10px] font-bold">
                DEMO
              </span>
            </div>

            <div className="relative h-48 w-full rounded-2xl bg-[#EBF3FE] overflow-hidden flex items-center justify-center">
              {/* Dashed line connecting user dot to volcano */}
              <svg
                viewBox="0 0 200 140"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <line
                  x1="56"
                  y1="102"
                  x2="132"
                  y2="46"
                  stroke="#334155"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                />
              </svg>

              {/* Volcano marker */}
              <div className="absolute right-8 top-5 flex flex-col items-center">
                <img
                  src="/images/status-siaga-naik.png"
                  alt="Gunung Contoh C"
                  className="h-12 w-auto object-contain"
                />
                <span className="text-[11px] font-bold text-light-on-surface">
                  Contoh C
                </span>
              </div>

              {/* User blue dot */}
              <div className="absolute left-10 bottom-6 flex flex-col items-center gap-1">
                <span className="h-3.5 w-3.5 rounded-full bg-[#0B80D0] ring-4 ring-[#0B80D0]/25" />
                <span className="text-[11px] font-bold text-light-on-surface">
                  Kamu
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs text-light-on-surface-variant">
                Gunung terdekat
              </p>
              <p className="text-sm font-bold text-light-on-surface">
                Gunung Contoh C · Siaga
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
