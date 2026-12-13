"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PhanduMascot } from "@/components/PhanduMascot";
import {
  LAST_SAFE_STORAGE_KEY,
  apiGetSafeCount,
  getAuthToken,
  getStoredUser,
} from "@/lib/api";
import type { ConfirmSafeResponse, SafeCountResponse } from "@/types/phandu";

function formatWibTime(iso: string | null | undefined): string {
  if (!iso) return "Baru saja";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Baru saja";
  return `${d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  })} WIB`;
}

function toCleanWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits || "6281398765432";
}

export default function SafeConfirmationPage() {
  const [confirmData, setConfirmData] = useState<ConfirmSafeResponse | null>(
    null,
  );
  const [safeStats, setSafeStats] = useState<SafeCountResponse | null>(null);
  const [fallbackPhone, setFallbackPhone] = useState("6281398765432");

  useEffect(() => {
    const controller = new AbortController();
    let parsed: ConfirmSafeResponse | null = null;

    const raw = window.sessionStorage.getItem(LAST_SAFE_STORAGE_KEY);
    if (raw) {
      try {
        parsed = JSON.parse(raw) as ConfirmSafeResponse;
      } catch {
        parsed = null;
      }
    }
    const storedUser = getStoredUser();

    queueMicrotask(() => {
      if (parsed) {
        setConfirmData(parsed);
      }
      if (storedUser?.emergencyContactPhone) {
        setFallbackPhone(toCleanWaNumber(storedUser.emergencyContactPhone));
      }
    });

    const targetRegency = parsed?.regencyName || "Sleman";
    if (getAuthToken()) {
      void apiGetSafeCount(targetRegency, controller.signal)
        .then((res) => setSafeStats(res))
        .catch(() => {});
    }

    return () => controller.abort();
  }, []);

  const regencyLabel =
    safeStats?.regency || confirmData?.regencyName || "Kabupaten Sleman";
  const defaultEncodedMsg = encodeURIComponent(
    `[PHANDU — KONFIRMASI SELAMAT] Halo, saya mengonfirmasi bahwa saat ini saya dalam kondisi AMAN pasca peringatan bencana. Lokasi terakhir saya tercatat di ${regencyLabel}.`,
  );

  const waHref =
    confirmData?.whatsappUrl ||
    `https://wa.me/${fallbackPhone}?text=${defaultEncodedMsg}`;
  const smsHref =
    confirmData?.smsUrl || `sms:${fallbackPhone}?body=${defaultEncodedMsg}`;

  const safeCountText = safeStats
    ? `${safeStats.safe_count.toLocaleString("id-ID")} Orang`
    : "1.248 Orang";
  const updatedWibText = safeStats
    ? `Diperbarui ${formatWibTime(safeStats.updated_at)}`
    : confirmData
      ? `Diperbarui ${formatWibTime(confirmData.confirmedSafeAt)}`
      : "Diperbarui 14:32 WIB";

  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center bg-gradient-to-b from-stage-3-container via-light-surface to-light-surface px-5 py-10">
      <div className="w-full max-w-md flex flex-col items-center gap-8">
        {confirmData?.isDemo && (
          <span className="rounded-full bg-stage-4 px-3 py-1 text-xs font-bold text-on-stage-4">
            [SIMULASI DEMO]
          </span>
        )}

        <section className="flex flex-col items-center gap-4">
          <div className="relative rounded-[20px] border border-stage-3/30 bg-light-surface p-5 text-center shadow-sm">
            <p className="text-base font-medium text-light-on-surface">
              Syukurlah kamu selamat! Tetap di titik kumpul, ikuti arahan BPBD,
              dan waspada banjir lahar atau gempa susulan.
            </p>
            {confirmData?.lateConfirmation && (
              <p className="mt-2 text-xs font-semibold text-on-stage-3-container">
                Status sebelumnya diperbarui menjadi Aman untuk tim relawan.
              </p>
            )}
            <div
              className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 h-5 w-5 rotate-45 border-b border-r border-stage-3/30 bg-light-surface"
              aria-hidden="true"
            />
          </div>
          <PhanduMascot expression="relieved" size={160} />
        </section>

        <div className="w-full flex flex-col gap-2.5">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-14 inline-flex items-center justify-center gap-2 rounded-full bg-stage-3 px-6 py-4 text-sm font-bold text-on-stage-3 shadow-md hover:opacity-95"
          >
            <span>Kirim Situasi ke Kontak Tepercaya (WhatsApp)</span>
          </a>

          <a
            href={smsHref}
            className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-6 py-3 text-sm font-bold text-light-on-surface shadow-sm hover:bg-light-surface-container-low"
          >
            <span>Kirim via SMS (Alternatif Offline)</span>
          </a>
        </div>

        <article className="w-full rounded-[20px] border border-light-outline-variant bg-light-surface p-6 text-center shadow-sm flex flex-col items-center gap-2">
          <h1 className="text-base font-bold text-light-on-surface">
            Pengguna Terkonfirmasi Selamat di {regencyLabel}
          </h1>
          <p className="text-3xl font-extrabold text-on-stage-3-container tabular-nums">
            {safeCountText}
          </p>
          <div className="inline-flex items-center gap-1.5 text-light-on-surface-variant">
            <span
              role="status"
              aria-label="Pembaruan langsung"
              className="inline-block h-2.5 w-2.5 rounded-full bg-stage-3 animate-pulse"
            />
            <span className="text-xs font-semibold tabular-nums">
              {updatedWibText}
            </span>
          </div>
        </article>

        <Link
          href="/home"
          className="min-h-12 inline-flex items-center px-5 text-sm font-bold text-light-primary hover:underline"
        >
          ← Kembali ke Beranda Siaga
        </Link>
      </div>
    </main>
  );
}
