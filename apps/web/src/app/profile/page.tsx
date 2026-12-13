"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PhanduMascot } from "@/components/PhanduMascot";
import { clearAuthSession, getStoredUser } from "@/lib/api";
import { subscribeToWebPush } from "@/lib/push";
import type { AuthUser } from "@/types/phandu";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [fallbackName, setFallbackName] = useState("Warga Siaga");
  const [notifPerm, setNotifPerm] = useState<string>("granted");

  useEffect(() => {
    const stored = getStoredUser();
    const name =
      stored?.fullName ||
      window.localStorage.getItem("phandu_user_name") ||
      "Warga Siaga";
    const perm =
      typeof window !== "undefined" && "Notification" in window
        ? Notification.permission
        : "granted";
    queueMicrotask(() => {
      setUser(stored);
      setFallbackName(name);
      setNotifPerm(perm);
    });
  }, []);

  async function handleEnableNotif() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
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
  }

  function handleLogout() {
    clearAuthSession();
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("phandu_user_id");
      window.localStorage.removeItem("phandu_user_name");
    }
    router.push("/");
  }

  return (
    <main className="min-h-screen w-full bg-light-background px-5 py-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-md rounded-[24px] border border-light-outline-variant bg-light-surface p-6 shadow-sm flex flex-col gap-5">
        <header className="flex items-center justify-between">
          <Link
            href="/home"
            aria-label="Kembali ke Beranda"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </Link>
          <h1 className="text-base font-bold text-light-on-surface">
            Profil Warga Siaga
          </h1>
          <div className="w-11" aria-hidden="true" />
        </header>

        <div className="flex flex-col items-center gap-2 text-center bg-[#FDEDEA] rounded-[20px] py-4 px-4">
          <PhanduMascot expression="idle" size={112} className="w-28" />
          <h2 className="text-lg font-bold text-light-on-surface">
            {user?.fullName || fallbackName}
          </h2>
          <p className="text-xs text-light-on-surface-variant">
            Akun Terdaftar PHANDU
          </p>
        </div>

        <dl className="flex flex-col gap-3 text-sm">
          <div className="flex items-center justify-between border-b border-light-outline-variant/60 pb-2">
            <dt className="text-light-on-surface-variant">Nomor Telepon</dt>
            <dd className="font-semibold text-light-on-surface tabular-nums">
              {user?.phoneNumber || "-"}
            </dd>
          </div>
          <div className="flex items-center justify-between border-b border-light-outline-variant/60 pb-2">
            <dt className="text-light-on-surface-variant">Jenis Kelamin</dt>
            <dd className="font-semibold text-light-on-surface">
              {user?.gender === "P"
                ? "Perempuan"
                : user?.gender === "L"
                  ? "Laki-laki"
                  : "-"}
            </dd>
          </div>
          <div className="flex items-center justify-between border-b border-light-outline-variant/60 pb-2">
            <dt className="text-light-on-surface-variant">Tanggal Lahir</dt>
            <dd className="font-semibold text-light-on-surface tabular-nums">
              {user?.birthDate || "-"}
            </dd>
          </div>
          <div className="flex items-center justify-between pb-1">
            <dt className="text-light-on-surface-variant">Kontak Darurat</dt>
            <dd className="font-semibold text-light-on-surface tabular-nums">
              {user?.emergencyContactPhone || "-"}
            </dd>
          </div>
        </dl>

        {notifPerm !== "granted" && (
          <button
            type="button"
            onClick={() => void handleEnableNotif()}
            className="w-full min-h-12 rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-primary font-bold text-sm hover:bg-light-surface-container"
          >
            Aktifkan Notifikasi Peringatan
          </button>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-12 rounded-full bg-stage-8 text-on-stage-8 font-bold text-sm hover:opacity-90 active:scale-95 transition-transform"
        >
          Keluar (Logout)
        </button>
      </div>
    </main>
  );
}
