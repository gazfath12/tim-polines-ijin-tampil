# TEAM_PLAYBOOK.md — Pembagian Tugas 5 Orang & Alur Kerja Tim PHANDU

Dokumen ini menjadi panduan praktis bagi seluruh **5 anggota tim** (3 Engineer + 1 UI/UX Designer + 1 Product/Ide, Konten & QA) selama masa pengembangan **MAGMA API Hackathon 2026 (10–13 Desember 2026, deadline sebelum 14 Desember 2026)**.

> **Papan Trello Tim:** [`tim polines ijin tampil`](https://trello.com/b/6Yh9bohI/tim-polines-ijin-tampil)
> **Aturan Teknis & Keamanan Wajib:** [`AGENTS.md`](../AGENTS.md) · [`PRD.md`](../PRD.md)

---

## 1. Pembagian Peran Tim (5 Orang)

### Engineer 1 — Backend, Geospatial & Dead-Man's Switch (`apps/api`)
- **Tanggung Jawab:**
  - Setup pnpm workspace, Supabase CLI lokal (PostgreSQL + PostGIS), struktur Express.js (`apps/api`) & Cloudflare Worker (`apps/worker`).
  - Migrasi database sesuai `PRD.md` §5 (`users`, `user_locations`, `disaster_events`, `evacuation_sessions`, `mitigation_guides`, `api_sync_logs`).
  - Autentikasi (`/api/v1/auth/*`): 7 field registrasi, validasi 16 digit NIK, enkripsi **AES-256** (`nik_encrypted`) + `nik_hash` (SHA-256), `bcrypt` password, `emergency_contact_phone !== phone_number`, dan sesi 30 hari.
  - Integrasi terpusat MAGMA Open API v2 (`MagmaClient` di `apps/worker`, cron sync interval ≥ 15–30s, token cache Cloudflare KV maks 1 login/jam, penanganan `401/403/429`, dan mode `MAGMA_MODE=mock`).
  - `StageTransitionMapper` (`STAGE_1`..`STAGE_8`), `TtsScriptService` (Template Kalimat Deterministik), `GeofenceService` (`PostGIS ST_DWithin` lintas kabupaten), `EvacuationTimerService`, dan cron `process_expired_evacuations()` via Supabase RPC (`UNCONFIRMED_NEED_RESCUE`).
  - Endpoint `/api/v1/homescreen`, `/api/v1/disasters/{id}/tts`, `/api/v1/locations/heartbeat`, `/api/v1/evacuation/active`, `/api/v1/evacuation/{sessionId}/confirm-safe` (anti-BOLA), `/api/v1/stats/safe-count`, `/api/v1/volunteer/rescue-feed`, dan mode `[SIMULASI DEMO]`.

### Engineer 2 — Frontend Core, Karakter Phandu & TTS (`apps/web`)
- **Tanggung Jawab:**
  - Scaffold Next.js (App Router) + TypeScript `strict` + Tailwind CSS.
  - **Layar 1 — Welcome & Auth Screen:** Login, Register (7 field + checkbox persetujuan privasi), Forgot Password, persistent session 30 hari + *encrypted local profile cache*.
  - **Layar 2 — Minimalist Homescreen (*Zero-Clutter*):** Header ringkas (`Live`/`Offline Data Lama`, Mute/Unmute, navigasi Peta Satelit & Profil), Baris indikator **8 Stage** (`STAGE_1`..`STAGE_8` + simbol arah `↑`/`↓`/`•`/`≈`/`🌊 !`), dan Kartu Info Singkat Gunung Api & Gempa aktif.
  - **Karakter Phandu & Web Speech API (`id-ID`):** Integrasi Rive/Lottie (7 state), Bubble Chat sinkron TTS, siklus klik karakter, `window.speechSynthesis.cancel()` saat klik item bencana baru, unlock `AudioContext` pada interaksi awal, serta tombol pemicu **`[SIMULASI DEMO]`**.

### Engineer 3 — Interactive Satellite Map, Emergency Flow & PWA (`apps/web`)
- **Tanggung Jawab:**
  - **Layar 3 — Interactive Satellite Map:** Leaflet.js + Esri World Imagery & Reference Hybrid Tiles + fallback cached tiles offline (marker user, gunung + radius Stage, episentrum gempa, dan titik kumpul/TES pilot DIY).
  - **Layar 4 — Popup Darurat (2 Fase):** Fase 1 (jarak batas aman, countdown $T_{\text{evak}}$, langkah evakuasi resmi, tombol **"Saya Sudah Aman"**) → Fase 2 (*Grace Period* 5 menit dengan audio/getar intensif), plus GPS *heartbeat* tiap 45 detik.
  - **Layar 5 — Popup Layar Selamat:** Karakter Phandu (`Completed / Relieved`), tombol tunggal 1-tap **"Kirim Situasi ke Kontak Tepercaya"** (`wa.me` fallback `sms:`), dan statistik realtime korban selamat lokal (`/api/v1/stats/safe-count`).
  - **PWA & Push:** Service Worker (offline cache shell, panduan, & data terakhir), `manifest.webmanifest`, serta Web Push notification yang langsung membuka Popup Darurat saat diklik.

### UI/UX Designer
- **Tanggung Jawab:**
  - Desain 5 layar inti (mobile-first `360px+` & desktop) mengikuti prinsip *zero-clutter*.
  - Pembuatan/penyediaan aset Rive/Lottie Phandu untuk **7 state** (`Idle/Calm`, `Informing`, `Alert`, `Critical Alert`, `Guiding`, `Completed/Relieved`, `Uncertain/Stale`) dan ikon PWA `192×192` / `512×512` (**dilarang memakai logo PVMBG, Badan Geologi, atau Kementerian ESDM**).
  - Penetapan token warna 8 Stage + simbol arah agar lolos kontras **WCAG 2.1 AA (≥ 4.5:1)** dan target sentuh **≥ 48×48px**.

### Product / Ide, Konten Resmi, QA & Submission Lead
- **Tanggung Jawab:**
  - Kurasi teks panduan evakuasi resmi PVMBG/BNPB dan verifikasi skrip Template Kalimat Deterministik TTS Bahasa Indonesia.
  - Pengelolaan papan Trello (`tim polines ijin tampil`), koordinasi kepatuhan **Peraturan & Ketentuan Teknis MAGMA API Hackathon 2026** (atribusi `"MAGMA Indonesia, PVMBG"`, disclaimer non-kanal-resmi, HKI, lisensi open source runtime).
  - Menjalankan audit akhir (`gitleaks`, `pnpm audit`, test suite), melengkapi `docs/DEPENDENCIES.md`, `docs/AI_USAGE.md`, `docs/SECURITY_AUDIT.md`, `README.md`, serta merekam video demo 2–3 menit sebelum **14 Desember 2026**.

---

## 2. Alur Kerja Harian & Sinkronisasi Trello

1. Ambil 1 kartu dari kolom masing-masing di Trello (`tim polines ijin tampil`).
2. Buat branch sesuai ID fitur (`feat/f1-auth`, `feat/f4-geofence`, dll.).
3. Kerjakan perubahan kecil & teruji, pastikan lint + typecheck + test lulus (`AGENTS.md` §11).
4. Commit dengan Conventional Commits, lalu pindahkan kartu Trello ke **`✅ Done`**.

---

## 3. Aturan Kritis Lomba (Ringkas untuk Seluruh Tim)

- **Kredensial & Keamanan:** `MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, `MAGMA_TOKEN`, dan `NIK_ENCRYPTION_KEY` hanya boleh ada di `apps/api/.env` (dilarang keras di frontend, git, fixture, log, atau chat).
- **Batas API MAGMA:** Hanya `apps/api` yang memanggil `vsi.esdm.go.id`; login maks 1x/jam; polling ≥ 15–30 detik (dilarang `< 3` detik).
- **Akurasi & Etika:** Jangan mengubah angka magnitudo, koordinat, atau level resmi MAGMA. Timeout *Grace Period* 5 menit dilabeli **`UNCONFIRMED_NEED_RESCUE`** (bukan "Meninggal/Tidak Selamat").
- **Open Source & HKI:** Seluruh komponen runtime wajib open source (tanpa Firebase/FCM, Google Maps, n8n, atau API LLM proprietary berbayar).
