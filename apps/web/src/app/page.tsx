"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { PhanduMascot } from "@/components/PhanduMascot";

const loginSchema = z.object({
  phoneNumber: z.string().min(9, "Nomor telepon minimal 9 digit"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter"),
});

const registerSchema = z
  .object({
    fullName: z.string().min(3, "Nama lengkap minimal 3 karakter").max(100),
    nik: z.string().regex(/^\d{16}$/, "NIK wajib 16 digit angka"),
    gender: z.enum(["L", "P"]),
    birthDate: z.string().min(1, "Tanggal lahir wajib diisi"),
    phoneNumber: z.string().min(9, "Nomor telepon minimal 9 digit"),
    emergencyContactPhone: z
      .string()
      .min(9, "Nomor kontak darurat minimal 9 digit"),
    password: z.string().min(8, "Kata sandi minimal 8 karakter"),
    privacyConsent: z.literal(true, {
      message: "Persetujuan privasi wajib dicentang",
    }),
  })
  .refine((data) => data.emergencyContactPhone !== data.phoneNumber, {
    message: "Nomor kontak darurat tidak boleh sama dengan nomor telepon Anda",
    path: ["emergencyContactPhone"],
  });

export default function WelcomeAuthPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = loginSchema.safeParse({
      phoneNumber: loginPhone.trim(),
      password: loginPassword,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Periksa input masuk");
      return;
    }
    setErrorMsg(null);
    router.push("/home");
  }

  function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = registerSchema.safeParse({
      fullName: fullName.trim(),
      nik: nik.trim(),
      gender,
      birthDate,
      phoneNumber: phoneNumber.trim(),
      emergencyContactPhone: emergencyContactPhone.trim(),
      password,
      privacyConsent,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Periksa data registrasi");
      return;
    }
    setErrorMsg(null);
    router.push("/home");
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12">
      <aside className="lg:col-span-5 bg-gradient-to-b from-brand-navy via-brand-navy to-accent-teal flex flex-col items-center justify-center px-6 py-10 text-center">
        <div className="mb-4">
          <PhanduMascot expression="idle" size={148} />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-on-brand-navy">
          PHANDU
        </h1>
        <p className="mt-2 max-w-xs text-base text-on-brand-navy/90">
          Teman Siaga, Panduan Saat Bencana
        </p>
      </aside>

      <main className="lg:col-span-7 flex items-center justify-center p-5 lg:p-8 bg-light-background">
        <div className="w-full max-w-lg rounded-[20px] border border-light-outline-variant bg-light-surface p-6 lg:p-8 shadow-sm">
          <div
            role="tablist"
            aria-label="Autentikasi"
            className="grid grid-cols-2 rounded-full border border-light-outline-variant bg-light-surface-container-low p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "login"}
              onClick={() => {
                setTab("login");
                setErrorMsg(null);
              }}
              className={`min-h-12 rounded-full text-sm font-bold transition-colors ${
                tab === "login"
                  ? "bg-light-primary text-light-on-primary shadow-sm"
                  : "text-light-on-surface-variant"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "register"}
              onClick={() => {
                setTab("register");
                setErrorMsg(null);
              }}
              className={`min-h-12 rounded-full text-sm font-bold transition-colors ${
                tab === "register"
                  ? "bg-light-primary text-light-on-primary shadow-sm"
                  : "text-light-on-surface-variant"
              }`}
            >
              Daftar
            </button>
          </div>

          {errorMsg ? (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-stage-8-container px-4 py-3 text-sm font-semibold text-on-stage-8-container"
            >
              {errorMsg}
            </p>
          ) : null}

          {tab === "login" ? (
            <form
              onSubmit={handleLoginSubmit}
              className="mt-6 flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1">
                <span className="text-sm font-semibold">Nomor Telepon</span>
                <input
                  type="tel"
                  inputMode="tel"
                  value={loginPhone}
                  onChange={(e) => setLoginPhone(e.target.value)}
                  placeholder="081234567890"
                  className="min-h-12 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-4 text-base focus:border-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-sm font-semibold">Kata Sandi</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="min-h-12 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-4 text-base focus:border-light-primary focus:outline-none"
                />
              </label>

              <button
                type="submit"
                className="mt-2 min-h-12 w-full rounded-full bg-light-primary px-6 py-3 text-base font-bold text-light-on-primary shadow-sm hover:opacity-95"
              >
                Masuk
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleRegisterSubmit}
              className="mt-6 flex flex-col gap-3.5"
            >
              <label className="flex flex-col gap-1">
                <span className="text-sm font-semibold">Nama Lengkap</span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Siti Rahmawati"
                  className="min-h-12 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-4 text-base"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-sm font-semibold">NIK (16 digit)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={16}
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  placeholder="3404012345670001"
                  className="min-h-12 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-4 text-base tabular-nums"
                />
                <span className="text-xs font-semibold text-light-secondary">
                  Dienkripsi AES-256 &amp; aman
                </span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-semibold">Jenis Kelamin</span>
                  <div className="grid grid-cols-2 rounded-full border border-light-outline-variant bg-light-surface-container-low p-1">
                    {(["L", "P"] as const).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setGender(item)}
                        className={`min-h-10 rounded-full text-sm font-bold ${
                          gender === item
                            ? "bg-light-primary text-light-on-primary"
                            : "text-light-on-surface-variant"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-sm font-semibold">Tanggal Lahir</span>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="min-h-12 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-sm font-semibold">Nomor Telepon</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="081234567890"
                    className="min-h-12 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-4 text-base"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-sm font-semibold">Kontak Darurat</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={emergencyContactPhone}
                    onChange={(e) => setEmergencyContactPhone(e.target.value)}
                    placeholder="081398765432"
                    className="min-h-12 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-4 text-base"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-sm font-semibold">Kata Sandi</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="min-h-12 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-4 text-base"
                />
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-light-outline-variant bg-light-surface-container-low p-3 text-xs text-light-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacyConsent}
                  onChange={(e) => setPrivacyConsent(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded"
                />
                <span>
                  Saya setuju data profil dan lokasi terakhir diteruskan
                  otomatis ke relawan resmi jika saya di zona bahaya dan tidak
                  merespons hingga batas waktu evakuasi habis.
                </span>
              </label>

              <button
                type="submit"
                className="mt-1 min-h-12 w-full rounded-full bg-light-primary px-6 py-3 text-base font-bold text-light-on-primary shadow-sm hover:opacity-95"
              >
                Daftar
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
