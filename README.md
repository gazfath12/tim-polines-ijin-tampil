# PHANDU — Teman Siaga, Panduan Saat Bencana

**PHANDU** adalah **Progressive Web App (PWA)** kesiapsiagaan dan pendamping evakuasi bencana geologi
(gunung api dan gempa bumi/tsunami) berbasis data resmi **MAGMA Indonesia Open API v2** (PVMBG).
Cakupan aplikasi mencakup monitoring nasional Indonesia serta geofencing evakuasi presisi wilayah
pilot DI Yogyakarta (Gunung Merapi & Gempa/Tsunami).

> **Sumber kebenaran aturan agen AI:** [`AGENTS.md`](AGENTS.md).
> **Spesifikasi produk & teknis terkini:** [`PRD.md`](PRD.md) (v2.0 — 11 Desember 2026).

---

## Ringkasan Alur Produk (5 Layar Inti)

1. **Welcome & Auth Screen:** Login, Register 7 field wajib (termasuk enkripsi NIK AES-256 & kontak darurat), Lupa Kata Sandi, serta persistent session 30 hari.
2. **Minimalist Homescreen (Zero-Clutter):** Karakter interaktif **"Phandu"** + Bubble Chat sinkron **Web Speech API (`id-ID`)**, Baris indikator **8 Stage (`STAGE_1`..`STAGE_8`)** berwarna + simbol arah (`↑`/`↓`/`•`), serta Kartu Info Singkat Gunung Api & Gempa aktif (*clickable TTS*).
3. **Interactive Satellite Map:** Peta satelit hybrid (**Leaflet + Esri World Imagery**) berisi posisi pengguna, gunung/radius zona bahaya aktif, episentrum gempa, dan titik kumpul/TES pilot DIY.
4. **Popup Darurat (2 Fase):** Fase 1 menghitung Timer Evakuasi Standar Nasional ($v_{\text{user}}$ 0,75 m/s rentan vs 1,00 m/s dewasa) → Fase 2 Masa Tenggang 5 menit (*Grace Period*). Bila habis tanpa konfirmasi, *Server-Side Dead-Man's Switch* mengirim lokasi terakhir ke relawan berstatus **`UNCONFIRMED_NEED_RESCUE`**.
5. **Popup Layar Selamat:** Apresiasi Phandu (`Completed / Relieved`), tombol tunggal 1-tap **"Kirim Situasi ke Kontak Tepercaya"** (`wa.me` / `sms:`), dan statistik realtime korban selamat per kabupaten/kota.

---

## Stack Teknologi (`PRD.md` §7)

| Layer | Teknologi |
|---|---|
| **Frontend & PWA (`apps/web`)** | Next.js (App Router) + TypeScript + Tailwind CSS + Service Worker |
| **Animasi & Suara** | Rive / Lottie + Web Speech API (`window.speechSynthesis` `id-ID`) |
| **Peta Geospasial** | Leaflet.js + Esri World Imagery & Reference Hybrid Tiles (dengan fallback offline) |
| **Backend (`apps/api`)** | Laravel 12 (PHP 8.3+) + Laravel Scheduler & Queues |
| **Database & Cache** | PostgreSQL + PostGIS (`ST_DWithin`) + Redis |

---

## Mulai Cepat (Pengembangan Lokal)

```bash
# 1. Verifikasi prasyarat
node -v && pnpm -v && php -v && composer -V && docker -v

# 2. Salin konfigurasi contoh (JANGAN commit .env asli)
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local

# 3. Jalankan PostgreSQL+PostGIS & Redis
docker compose up -d

# 4. Jalankan Backend (apps/api)
cd apps/api && composer install && php artisan migrate && php artisan serve
# Di terminal terpisah:
php artisan schedule:work
php artisan queue:work

# 5. Jalankan Frontend (apps/web)
cd apps/web && pnpm install && pnpm dev
```

Default pengembangan memakai `MAGMA_MODE=mock` dengan fixture di `apps/api/fixtures/`.
Untuk memperoleh token resmi (hanya lead backend, maks 1x/jam), lihat [`scripts/magma-login.sh`](scripts/magma-login.sh).

---

## Peta Dokumen

| Dokumen | Isi |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Aturan wajib semua agen AI (keamanan, PII/NIK, kuota, akurasi, checklist) |
| [`PRD.md`](PRD.md) | PRD & Spesifikasi Teknis v2.0 (11 Des 2026) |
| [`docs/FEATURES.md`](docs/FEATURES.md) | Registry fitur `F1`–`F12` + acceptance criteria |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Struktur folder, batas modul, alur Polling & Dead-Man's Switch |
| [`docs/BACKEND_PATTERNS.md`](docs/BACKEND_PATTERNS.md) | Pola Laravel 12, PostGIS `ST_DWithin`, AES-256 NIK, Redis Queue |
| [`docs/UI_UX.md`](docs/UI_UX.md) | Matriks 8 Stage, state Phandu, aturan TTS & aksesibilitas |
| [`docs/MAGMA_API.md`](docs/MAGMA_API.md) | Endpoint resmi MAGMA, jadwal polling, kuota, caveat |
| [`docs/AGENT_WORKFLOW.md`](docs/AGENT_WORKFLOW.md) | Alur kerja & urutan prompt `P0`–`P9` |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Architecture Decision Records (ADR-001 s.d. ADR-010) |
| [`docs/GLOSSARY.md`](docs/GLOSSARY.md) | Istilah MAGMA, kebencanaan, dan status evakuasi |
| [`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md) | Daftar dependensi open source |
| [`docs/SECURITY_AUDIT.md`](docs/SECURITY_AUDIT.md) | Audit keamanan, enkripsi NIK, anti-BOLA, gitleaks |
| [`docs/AI_USAGE.md`](docs/AI_USAGE.md) | Kebijakan template deterministik & log asisten AI |
| [`docs/PANITIA_QA.md`](docs/PANITIA_QA.md) | Catatan jawaban resmi panitia |
| [`SETUP_AGENT.md`](SETUP_AGENT.md) | Panduan setup tim & eksekusi prompt |
| [`docs/TEAM_PLAYBOOK.md`](docs/TEAM_PLAYBOOK.md) | Pembagian tugas 5 orang (3 Eng, UI/UX, Konten/QA) & alur Trello |
| [`references/MAGMA_API_Summary.md`](references/MAGMA_API_Summary.md) | Katalog lengkap 44 request MAGMA Open API v2 |

---

## Integrasi Agen AI

| Agen / IDE | Berkas yang dibaca |
|---|---|
| Codex, Antigravity, agen berbasis `AGENTS.md` | `AGENTS.md` |
| Claude Code | `CLAUDE.md` |
| Gemini CLI | `GEMINI.md` |
| GitHub Copilot | `.github/copilot-instructions.md` + `.github/instructions/*.instructions.md` |
| Cursor | `.cursor/rules/*.mdc` |
| Windsurf | `.windsurf/rules/00-phandu.md`, `.windsurfrules` |
| Cline | `.clinerules/00-phandu.md` |
| Roo Code | `.roo/rules/00-phandu.md` |
| Aider | `.aider.conf.yml` |
| OpenCode | `opencode.json` |
| Trae | `.trae/rules/project_rules.md` |
