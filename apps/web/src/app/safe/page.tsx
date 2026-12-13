import Link from "next/link";
import { PhanduMascot } from "@/components/PhanduMascot";

export default function SafeConfirmationPage() {
  const emergencyPhone = "6281398765432";
  const message = encodeURIComponent(
    "[PHANDU — KONFIRMASI SELAMAT] Halo, saya mengonfirmasi bahwa saat ini saya dalam kondisi AMAN pasca peringatan Gunung Merapi. Lokasi terakhir saya tercatat di Kabupaten Sleman.",
  );
  const waHref = `https://wa.me/${emergencyPhone}?text=${message}`;
  const smsHref = `sms:+${emergencyPhone}?body=${message}`;

  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center bg-gradient-to-b from-stage-3-container via-light-surface to-light-surface px-5 py-10">
      <div className="w-full max-w-md flex flex-col items-center gap-8">
        <section className="flex flex-col items-center gap-4">
          <div className="relative rounded-[20px] border border-stage-3/30 bg-light-surface p-5 text-center shadow-sm">
            <p className="text-base font-medium text-light-on-surface">
              Syukurlah kamu selamat! Tetap di titik kumpul, ikuti arahan BPBD,
              dan waspada banjir lahar atau gempa susulan.
            </p>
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
            Pengguna Terkonfirmasi Selamat di Kabupaten Sleman
          </h1>
          <p className="text-3xl font-extrabold text-on-stage-3-container tabular-nums">
            1.248 Orang
          </p>
          <div className="inline-flex items-center gap-1.5 text-light-on-surface-variant">
            <span
              role="status"
              aria-label="Pembaruan langsung"
              className="inline-block h-2.5 w-2.5 rounded-full bg-stage-3 animate-pulse"
            />
            <span className="text-xs font-semibold tabular-nums">
              Diperbarui 14:32 WIB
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
