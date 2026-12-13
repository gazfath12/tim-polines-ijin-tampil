"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { PhanduMascot } from "@/components/PhanduMascot";
import { speakIndonesian } from "@/lib/tts";
import {
  ApiClientError,
  apiForgotPassword,
  apiLogin,
  apiRegister,
  saveAuthSession,
} from "@/lib/api";

function normalizePhoneInput(raw: string): string {
  return raw.trim().replace(/[\s-]/g, "");
}

const phoneSchema = z
  .string()
  .transform(normalizePhoneInput)
  .refine(
    (val) => /^(\+62|62|08)\d{7,14}$/.test(val),
    "Nomor telepon harus diawali +62, 62, atau 08 (9–16 digit)",
  );

const loginSchema = z.object({
  phoneNumber: phoneSchema,
  password: z.string().min(8, "Kata sandi minimal 8 karakter"),
});

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(3, "Nama lengkap minimal 3 karakter")
      .max(100, "Nama lengkap maksimal 100 karakter"),
    nik: z.string().regex(/^\d{16}$/, "NIK wajib tepat 16 digit angka"),
    gender: z.enum(["L", "P"]),
    birthDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal lahir wajib diisi")
      .refine((val) => {
        const today = new Date().toISOString().slice(0, 10);
        return val <= today;
      }, "Tanggal lahir tidak boleh di masa depan"),
    phoneNumber: phoneSchema,
    emergencyContactPhone: phoneSchema,
    password: z.string().min(8, "Kata sandi minimal 8 karakter"),
    privacyConsent: z.literal(true, {
      message: "Persetujuan privasi wajib dicentang",
    }),
  })
  .refine((data) => data.emergencyContactPhone !== data.phoneNumber, {
    message: "Nomor kontak darurat tidak boleh sama dengan nomor telepon Anda",
    path: ["emergencyContactPhone"],
  });

const forgotPasswordSchema = z.object({
  phoneNumber: phoneSchema,
  nikLast4: z
    .string()
    .regex(/^\d{4}$/, "Masukkan tepat 4 digit terakhir NIK Anda"),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal lahir wajib diisi"),
  newPassword: z.string().min(8, "Kata sandi baru minimal 8 karakter"),
});

export default function WelcomeAuthPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register" | "forgot">("login");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [networkOfflineFallback, setNetworkOfflineFallback] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showLoginPw, setShowLoginPw] = useState(false);
  const [showRegPw, setShowRegPw] = useState(false);
  const [showForgotPw, setShowForgotPw] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [mouthPulse, setMouthPulse] = useState(0);
  const hasGreetedRef = useRef(false);

  const WELCOME_TTS =
    "Halo! Selamat datang di PHANDU, Teman Siaga dan Panduan Saat Bencana. Silakan masuk atau daftar akun untuk memantau status bencana di sekitarmu.";

  function speakWelcome() {
    speakIndonesian(WELCOME_TTS, false, {
      onStart: () => setIsSpeaking(true),
      onBoundary: () => setMouthPulse((p) => p + 1),
      onEnd: () => setIsSpeaking(false),
    });
  }

  useEffect(() => {
    function handleFirstTap() {
      if (hasGreetedRef.current) return;
      hasGreetedRef.current = true;
      speakWelcome();
    }
    window.addEventListener("pointerdown", handleFirstTap, { once: true });
    return () => window.removeEventListener("pointerdown", handleFirstTap);
  }, []);

  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [fullName, setFullName] = useState("");
  const [nik, setNik] = useState("");
  const [gender, setGender] = useState<"L" | "P">("L");
  const [birthDate, setBirthDate] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [password, setPassword] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const [forgotPhone, setForgotPhone] = useState("");
  const [forgotNikLast4, setForgotNikLast4] = useState("");
  const [forgotBirthDate, setForgotBirthDate] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState<string | null>(null);

  function enterOfflineDemoFallback() {
    const fallbackName =
      (tab === "register" ? fullName.trim() : loginPhone.trim()) ||
      "Warga Siaga";
    const fallbackId =
      normalizePhoneInput(tab === "register" ? phoneNumber : loginPhone) ||
      "demo-user";
    if (typeof window !== "undefined") {
      window.localStorage.setItem("phandu_user_id", fallbackId);
      window.localStorage.setItem("phandu_user_name", fallbackName);
    }
    router.push("/home");
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNetworkOfflineFallback(false);
    const parsed = loginSchema.safeParse({
      phoneNumber: loginPhone,
      password: loginPassword,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Periksa input masuk");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const auth = await apiLogin(parsed.data);
      saveAuthSession(auth);
      router.push("/home");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
        if (err.code === "NETWORK_ERROR") {
          setNetworkOfflineFallback(true);
        }
      } else {
        setErrorMsg("Gagal memproses permintaan masuk.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNetworkOfflineFallback(false);
    const parsed = registerSchema.safeParse({
      fullName,
      nik: nik.trim(),
      gender,
      birthDate,
      phoneNumber,
      emergencyContactPhone,
      password,
      privacyConsent,
    });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Periksa data registrasi",
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const auth = await apiRegister(parsed.data);
      saveAuthSession(auth);
      router.push("/home");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
        if (err.code === "NETWORK_ERROR") {
          setNetworkOfflineFallback(true);
        }
      } else {
        setErrorMsg("Gagal memproses pendaftaran akun.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setForgotSuccessMsg(null);
    setNetworkOfflineFallback(false);
    const parsed = forgotPasswordSchema.safeParse({
      phoneNumber: forgotPhone,
      nikLast4: forgotNikLast4.trim(),
      birthDate: forgotBirthDate,
      newPassword: forgotNewPassword,
    });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Periksa data pemulihan kata sandi",
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await apiForgotPassword(parsed.data);
      setForgotSuccessMsg(res.message);
      setForgotNewPassword("");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Gagal mengatur ulang kata sandi.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex flex-col lg:grid lg:grid-cols-12 bg-gradient-to-b from-brand-navy via-brand-navy to-accent-teal lg:bg-none">
      {/* Brand + Calm Waving Phandu Mascot */}
      <header className="lg:col-span-5 lg:bg-gradient-to-b lg:from-brand-navy lg:via-brand-navy lg:to-accent-teal flex flex-col items-center justify-center pt-8 pb-6 px-5 lg:px-8 lg:py-10 text-center">
        <button
          type="button"
          onClick={speakWelcome}
          aria-label="Ketuk Phandu untuk mendengar sambutan"
          className="mb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-teal active:scale-95 transition-transform"
        >
          <PhanduMascot
            expression="idle"
            size={148}
            isSpeaking={isSpeaking}
            mouthPulse={mouthPulse}
          />
        </button>
        <h1 className="text-[30px] lg:text-[36px] leading-[36px] lg:leading-[42px] font-extrabold tracking-[-0.5px] text-on-brand-navy">
          PHANDU
        </h1>
        <p className="mt-1 text-sm lg:text-base text-on-brand-navy/90 text-pretty">
          Teman Siaga, Panduan Saat Bencana
        </p>
      </header>

      {/* White Card */}
      <main className="flex-1 lg:col-span-7 bg-light-surface lg:bg-light-background text-light-on-surface rounded-t-[20px] lg:rounded-none shadow-xl lg:shadow-none px-5 pt-8 pb-6 lg:p-8 flex flex-col lg:items-center lg:justify-center">
        <div className="w-full max-w-lg lg:rounded-[20px] lg:border lg:border-light-outline-variant lg:bg-light-surface lg:p-8 lg:shadow-sm flex-1 lg:flex-none flex flex-col justify-between">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-stage-8 bg-stage-8-container px-4 py-3 text-sm font-medium text-on-stage-8-container flex flex-col gap-2"
            >
              <span>{errorMsg}</span>
              {networkOfflineFallback && (
                <button
                  type="button"
                  onClick={enterOfflineDemoFallback}
                  className="self-start rounded-full bg-light-primary px-3.5 py-1.5 text-xs font-bold text-light-on-primary hover:opacity-90"
                >
                  Lanjut Mode Demo Offline →
                </button>
              )}
            </div>
          )}

          {tab === "login" && (
            <>
              <form className="flex flex-col gap-4" onSubmit={handleLoginSubmit}>
                <h2 className="text-[22px] leading-[28px] font-bold tracking-[-0.2px] text-light-on-surface">
                  Masuk
                </h2>

                <label className="flex flex-col gap-1 w-full">
                  <span className="text-[13px] leading-[18px] font-semibold text-light-on-surface">
                    Nomor Telepon
                  </span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    placeholder="0812-3456-7890"
                    className="w-full min-h-12 px-4 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-outline text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                  />
                </label>

                <div className="flex flex-col gap-1 w-full">
                  <label
                    htmlFor="login-password"
                    className="text-[13px] leading-[18px] font-semibold text-light-on-surface"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="login-password"
                      type={showLoginPw ? "text" : "password"}
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="w-full min-h-12 pl-4 pr-12 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-outline text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPw((v) => !v)}
                      aria-label="Tampilkan atau sembunyikan kata sandi"
                      className="absolute right-1 w-10 h-10 flex items-center justify-center rounded-full text-light-on-surface-variant hover:text-light-on-surface"
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        {showLoginPw ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center min-h-12 px-6 py-3 rounded-full bg-light-primary text-light-on-primary text-[15px] font-bold shadow-sm hover:opacity-90 active:scale-95 transition-transform mt-1 disabled:opacity-60"
                >
                  {submitting ? "Memproses..." : "Masuk"}
                </button>

                <div className="flex flex-col items-center gap-1 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setForgotSuccessMsg(null);
                      setNetworkOfflineFallback(false);
                      setTab("forgot");
                    }}
                    className="inline-flex items-center justify-center min-h-12 px-4 text-[13px] font-semibold text-light-secondary hover:underline"
                  >
                    Lupa Kata Sandi?
                  </button>
                </div>
              </form>

              <footer className="pt-4 mt-4 text-center border-t border-light-outline-variant/60">
                <p className="text-sm text-light-on-surface-variant">
                  Belum punya akun?
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setNetworkOfflineFallback(false);
                      setTab("register");
                    }}
                    className="font-semibold text-light-primary hover:underline ml-1"
                  >
                    Daftar
                  </button>
                </p>
              </footer>
            </>
          )}

          {tab === "register" && (
            <>
              <form className="flex flex-col gap-3.5" onSubmit={handleRegisterSubmit}>
                <h2 className="text-[22px] leading-[28px] font-bold tracking-[-0.2px] text-light-on-surface">
                  Daftar Akun
                </h2>

                <label className="flex flex-col gap-1 w-full">
                  <span className="text-[13px] font-semibold text-light-on-surface">
                    Nama Lengkap
                  </span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Sesuai KTP"
                    className="w-full min-h-12 px-4 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-outline text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1 w-full">
                  <span className="text-[13px] font-semibold text-light-on-surface">
                    NIK (16 Digit)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={16}
                    value={nik}
                    onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))}
                    placeholder="3404xxxxxxxxxxxx"
                    className="w-full min-h-12 px-4 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-outline text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 w-full">
                    <span className="text-[13px] font-semibold text-light-on-surface">
                      Jenis Kelamin
                    </span>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as "L" | "P")}
                      className="w-full min-h-12 px-3 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                    >
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1 w-full">
                    <span className="text-[13px] font-semibold text-light-on-surface">
                      Tanggal Lahir
                    </span>
                    <input
                      type="date"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className="w-full min-h-12 px-3 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1 w-full">
                  <span className="text-[13px] font-semibold text-light-on-surface">
                    Nomor Telepon
                  </span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="0812-3456-7890"
                    className="w-full min-h-12 px-4 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-outline text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1 w-full">
                  <span className="text-[13px] font-semibold text-light-on-surface">
                    Kontak Darurat (Keluarga/Kerabat)
                  </span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={emergencyContactPhone}
                    onChange={(e) => setEmergencyContactPhone(e.target.value)}
                    placeholder="0813-xxxx-xxxx"
                    className="w-full min-h-12 px-4 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-outline text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                  />
                </label>

                <div className="flex flex-col gap-1 w-full">
                  <label
                    htmlFor="reg-password"
                    className="text-[13px] font-semibold text-light-on-surface"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="reg-password"
                      type={showRegPw ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      className="w-full min-h-12 pl-4 pr-12 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-outline text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPw((v) => !v)}
                      aria-label="Tampilkan atau sembunyikan kata sandi"
                      className="absolute right-1 w-10 h-10 flex items-center justify-center rounded-full text-light-on-surface-variant hover:text-light-on-surface"
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        {showRegPw ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-3 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyConsent}
                    onChange={(e) => setPrivacyConsent(e.target.checked)}
                    className="mt-1 h-5 w-5 rounded border-light-outline-variant text-light-primary focus:ring-accent-teal"
                  />
                  <span className="text-xs leading-relaxed text-light-on-surface-variant">
                    Saya menyetujui penyimpanan data pribadi (NIK terenkripsi AES-256) untuk keperluan darurat dan evakuasi sesuai UU PDP.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center min-h-12 px-6 py-3 rounded-full bg-light-primary text-light-on-primary text-[15px] font-bold shadow-sm hover:opacity-90 active:scale-95 transition-transform mt-1 disabled:opacity-60"
                >
                  {submitting ? "Memproses..." : "Daftar Sekarang"}
                </button>
              </form>

              <footer className="pt-4 mt-4 text-center border-t border-light-outline-variant/60">
                <p className="text-sm text-light-on-surface-variant">
                  Sudah punya akun?
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setNetworkOfflineFallback(false);
                      setTab("login");
                    }}
                    className="font-semibold text-light-primary hover:underline ml-1"
                  >
                    Masuk
                  </button>
                </p>
              </footer>
            </>
          )}

          {tab === "forgot" && (
            <>
              <form className="flex flex-col gap-3.5" onSubmit={handleForgotSubmit}>
                <h2 className="text-[22px] leading-[28px] font-bold tracking-[-0.2px] text-light-on-surface">
                  Lupa Kata Sandi
                </h2>
                <p className="text-sm text-light-on-surface-variant">
                  Verifikasi nomor telepon, 4 digit terakhir NIK, dan tanggal lahir untuk mengatur ulang kata sandi.
                </p>

                <label className="flex flex-col gap-1 w-full">
                  <span className="text-[13px] font-semibold text-light-on-surface">
                    Nomor Telepon
                  </span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={forgotPhone}
                    onChange={(e) => setForgotPhone(e.target.value)}
                    placeholder="0812-3456-7890"
                    className="w-full min-h-12 px-4 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-outline text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 w-full">
                    <span className="text-[13px] font-semibold text-light-on-surface">
                      4 Digit Akhir NIK
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={forgotNikLast4}
                      onChange={(e) =>
                        setForgotNikLast4(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="0001"
                      className="w-full min-h-12 px-4 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-outline text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1 w-full">
                    <span className="text-[13px] font-semibold text-light-on-surface">
                      Tanggal Lahir
                    </span>
                    <input
                      type="date"
                      value={forgotBirthDate}
                      onChange={(e) => setForgotBirthDate(e.target.value)}
                      className="w-full min-h-12 px-3 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-1 w-full">
                  <label
                    htmlFor="forgot-new-password"
                    className="text-[13px] font-semibold text-light-on-surface"
                  >
                    Kata Sandi Baru
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="forgot-new-password"
                      type={showForgotPw ? "text" : "password"}
                      value={forgotNewPassword}
                      onChange={(e) => setForgotNewPassword(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      className="w-full min-h-12 pl-4 pr-12 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-outline text-base font-medium focus:border-light-primary focus:ring-2 focus:ring-accent-teal focus:bg-light-surface outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotPw((v) => !v)}
                      aria-label="Tampilkan atau sembunyikan kata sandi baru"
                      className="absolute right-1 w-10 h-10 flex items-center justify-center rounded-full text-light-on-surface-variant hover:text-light-on-surface"
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        {showForgotPw ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                {forgotSuccessMsg && (
                  <div className="rounded-xl bg-light-secondary-container px-4 py-3 text-sm font-medium text-light-on-secondary-container">
                    {forgotSuccessMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center min-h-12 px-6 py-3 rounded-full bg-light-primary text-light-on-primary text-[15px] font-bold shadow-sm hover:opacity-90 active:scale-95 transition-transform disabled:opacity-60"
                >
                  {submitting ? "Memproses..." : "Atur Ulang Kata Sandi"}
                </button>
              </form>

              <footer className="pt-4 mt-4 text-center border-t border-light-outline-variant/60">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setForgotSuccessMsg(null);
                    setTab("login");
                  }}
                  className="font-semibold text-sm text-light-primary hover:underline"
                >
                  Kembali ke Masuk
                </button>
              </footer>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
