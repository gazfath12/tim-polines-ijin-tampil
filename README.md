# PHANDU — Teman Siaga, Panduan Saat Bencana

**PHANDU** adalah **Progressive Web App (PWA)** kesiapsiagaan dan pendamping evakuasi bencana geologi
(gunung api dan gempa bumi/tsunami) berbasis data resmi **MAGMA Indonesia Open API v2** (PVMBG).
Cakupan aplikasi mencakup monitoring nasional Indonesia serta geofencing evakuasi presisi wilayah
pilot DI Yogyakarta (Gunung Merapi & Gempa/Tsunami).

> **Sumber kebenaran aturan agen AI:** [`AGENTS.md`](AGENTS.md).
> **Spesifikasi produk & teknis terkini:** [`PRD.md`](PRD.md) (v2.0) & [`docs/BACKEND_PATTERNS.md`](docs/BACKEND_PATTERNS.md).

---

## Ringkasan Alur Produk (5 Layar Inti)

1. **Welcome & Auth Screen (`/`):** Login, Register 7 field wajib (enkripsi NIK `AES-256-GCM` & kontak darurat), Lupa Kata Sandi, serta persistent session JWT 30 hari.
2. **Minimalist Homescreen (`/home`):** Karakter interaktif **"Phandu"** + Bubble Chat sinkron **Web Speech API (`id-ID`)**, Baris indikator **8 Stage (`STAGE_1`..`STAGE_8`)** berwarna + simbol arah (`↑`/`↓`/`•`), serta Kartu Info Singkat Gunung Api & Gempa aktif (*clickable TTS*).
3. **Interactive Satellite Map (`/map`):** Peta satelit hybrid (**Leaflet + Esri World Imagery**) berisi posisi pengguna, gunung/radius zona bahaya aktif, episentrum gempa, dan titik kumpul/TES pilot DIY.
4. **Popup Darurat 2 Fase (`/emergency`):** Fase 1 menghitung Timer Evakuasi Standar Nasional ($v_{\text{user}}$ 0,75 m/s rentan vs 1,00 m/s dewasa) → Fase 2 Masa Tenggang 5 menit (*Grace Period*). Bila habis tanpa konfirmasi, *Server-Side Dead-Man's Switch* di Cloudflare Worker + Supabase mengirim lokasi terakhir ke relawan berstatus **`UNCONFIRMED_NEED_RESCUE`**.
5. **Popup Layar Selamat (`/safe`):** Apresiasi Phandu (`Completed / Relieved`), tombol tunggal 1-tap **"Kirim Situasi ke Kontak Tepercaya"** (`wa.me` / `sms:`), dan statistik realtime korban selamat per kabupaten/kota.

---

## Stack Teknologi Keseluruhan

| Komponen | Teknologi | Peran |
|---|---|---|
| **Frontend & PWA (`apps/web`)** | Next.js (App Router) + TypeScript + Tailwind CSS + Service Worker | UI mobile-first 5 layar inti, offline cache, Web Push VAPID, Web Speech API (`id-ID`), Leaflet.js + Esri World Imagery, Rive/Lottie |
| **Core API (`apps/api`)** | Express.js (Node.js + TypeScript) + `zod` + `bcrypt` + `AES-256-GCM` | REST API `/api/v1/*`, Auth JWT 30 hari, GPS *heartbeat*, kalkulasi $T_{\text{evak}}$, anti-BOLA, & *rescue feed* |
| **Edge Cron (`apps/worker`)** | Cloudflare Worker (Cron `* * * * *`) + Cloudflare KV (`MAGMA_CACHE`) | Polling terpusat **MAGMA Open API v2** (token KV maks 1x/jam), pemetaan 8 Stage, fallback TTS deterministik, & sweep `process_expired_evacuations()` |
| **Database (`phandu-db`)** | Supabase (**PostgreSQL + PostGIS** + Supavisor + Realtime) | Kueri radius spasial `ST_DWithin` (`check_user_hazard_zones()`), RPC atomik (`FOR UPDATE SKIP LOCKED`), & penyimpanan persisten |

---

## Mulai Cepat (Pengembangan Lokal)

```bash
# 1. Verifikasi prasyarat
node -v && pnpm -v && git --version

# 2. Salin konfigurasi contoh (JANGAN commit .env / .dev.vars asli)
cp .env.example apps/api/.env
cp apps/worker/.dev.vars.example apps/worker/.dev.vars
cp .env.example apps/web/.env.local

# 3. Install workspace backend (apps/api + apps/worker)
pnpm install

# 4. Jalankan Express.js Core API (apps/api)
pnpm api:dev

# 5. Jalankan Cloudflare Worker lokal (apps/worker)
pnpm worker:dev

# 6. Jalankan Frontend PWA (apps/web) — terpisah, memakai npm
cd apps/web && npm install && npm run dev
```

Default pengembangan memakai `MAGMA_MODE=mock` agar tidak memakan kuota tim.
Untuk memperoleh token resmi (hanya lead backend, maks 1x/jam), lihat [`scripts/magma-login.sh`](scripts/magma-login.sh).

---

## Peta Dokumen

| Dokumen | Isi |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Aturan wajib semua agen AI (keamanan, PII/NIK, kuota, akurasi, checklist) |
| [`PRD.md`](PRD.md) | PRD & Spesifikasi Teknis v2.0 (11 Des 2026) |
| [`docs/FEATURES.md`](docs/FEATURES.md) | Registry fitur `F1`–`F12` + acceptance criteria |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Topologi & batas modul (`apps/web`, `apps/api`, `apps/worker`, Supabase) |
| [`docs/BACKEND_PATTERNS.md`](docs/BACKEND_PATTERNS.md) | Pola Express.js + Cloudflare Worker + Supabase PostGIS RPC |
| [`docs/UI_UX.md`](docs/UI_UX.md) | Matriks 8 Stage, state Phandu, aturan TTS, token Tailwind & aksesibilitas |
| [`docs/MAGMA_API.md`](docs/MAGMA_API.md) | Endpoint resmi MAGMA, jadwal polling, kuota, caveat |
| [`docs/TEAM_PLAYBOOK.md`](docs/TEAM_PLAYBOOK.md) | Pembagian tugas 5 orang (3 Eng, UI/UX, Konten/QA) & alur Trello |
| [`docs/AGENT_WORKFLOW.md`](docs/AGENT_WORKFLOW.md) | Alur kerja & urutan prompt `P0`–`P9` |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Architecture Decision Records (ADR-001 s.d. ADR-011) |
| [`docs/GLOSSARY.md`](docs/GLOSSARY.md) | Istilah MAGMA, kebencanaan, dan status evakuasi |
| [`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md) | Daftar dependensi open source |
| [`docs/SECURITY_AUDIT.md`](docs/SECURITY_AUDIT.md) | Audit keamanan, enkripsi NIK, anti-BOLA, gitleaks |
| [`docs/AI_USAGE.md`](docs/AI_USAGE.md) | Kebijakan template deterministik & log asisten AI |
| [`docs/PANITIA_QA.md`](docs/PANITIA_QA.md) | Catatan jawaban resmi panitia |
| [`SETUP_AGENT.md`](SETUP_AGENT.md) | Panduan setup tim & eksekusi prompt |
| [`references/MAGMA_API_Summary.md`](references/MAGMA_API_Summary.md) | Katalog lengkap 44 request MAGMA Open API v2 |

---

## Demonstrasi Aplikasi & Peta Bahan Pengumpulan (Hackathon)

- **URL Aplikasi Live (PWA):** https://phandu.waraz.my.id/
- **API Healthcheck:** https://phandu.talularp.my.id/health
- **Repository Kode Sumber:** https://github.com/gazfath12/tim-polines-ijin-tampil

### Panduan Singkat Demonstrasi Interaktif (1–2 Menit)
1. Buka **https://phandu.waraz.my.id/** → Daftar akun baru (atau Login) untuk masuk ke Beranda (`/home`).
2. Di **Beranda (`/home`)**, ketuk karakter **Phandu** atau kartu **Status terkini** (8 Stage `STAGE_1`–`STAGE_8`) untuk mendengarkan pembacaan status bencana berbasis **Web Speech API (`id-ID`)** yang sinkron dengan *Bubble Chat*.
3. Ketuk ikon **Peta** di kanan atas (`/map`) untuk melihat posisi pengguna terhadap gunung api aktif, radius KRB/zona bahaya, dan titik kumpul evakuasi.
4. Kembali ke `/home` dan tekan tombol **`[SIMULASI DEMO] Peringatan Darurat`** untuk mencoba alur **Popup Darurat (`/emergency`)** (timer evakuasi + GPS heartbeat) lalu tekan **`SAYA AMAN`** untuk masuk ke **Layar Selamat (`/safe`)** dengan fitur 1-tap kirim pesan ke kontak darurat.

### Lokasi Bahan Pengumpulan di Repository
| Ketentuan | Lokasi di Repository |
|---|---|
| **1. Kode Sumber Aplikasi** | [`apps/web`](apps/web) (Frontend PWA), [`apps/api`](apps/api) (Core API), [`apps/worker`](apps/worker) (Cloudflare Worker & Poller MAGMA), [`apps/android-widget`](apps/android-widget) (Widget Android) |
| **2. Aplikasi Dapat Dijalankan** | Live PWA: https://phandu.waraz.my.id/ (atau jalankan lokal sesuai bagian *Mulai Cepat* di atas) |
| **3. Dokumentasi Singkat & Pemanfaatan MAGMA** | [`README.md`](README.md), [`PRD.md`](PRD.md), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/MAGMA_API.md`](docs/MAGMA_API.md) |
| **4. Demonstrasi Aplikasi** | Tutorial interaktif langsung di https://phandu.waraz.my.id/ (lihat *Panduan Singkat Demonstrasi Interaktif* di atas) |
| **5. Komponen & Dependensi Open Source** | [`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md) (nama, versi, sumber, dan lisensi tiap paket) |
