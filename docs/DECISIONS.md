# DECISIONS.md — Architecture Decision Records (ADR)

Catatan keputusan teknis. Format: konteks → keputusan → konsekuensi. ADR lama dipertahankan sebagai
catatan historis (ditandai **Digantikan** bila sudah ada keputusan baru dari `PRD.md` v2.0).

---

## ADR-001 — Stack Awal: Cloudflare (Hono + D1) + React/Vite

**Status:** Digantikan oleh **ADR-007** (`PRD.md` v2.0, 11 Des 2026).
**Konteks:** Pada iterasi awal agent kit (10 Des 2026), tim sempat mengevaluasi stack serverless ringan Cloudflare Workers + Hono + D1 + React/Vite.
**Keputusan Awal:** Menggunakan Workers + D1 + Vite + MapLibre.
**Konsekuensi:** Tidak mendukung query spasial `ST_DWithin` asli maupun delayed queue job yang kompleks untuk *Server-Side Dead-Man's Switch* dan manajemen sesi evakuasi relawan.

## ADR-002 — Tanpa LLM generatif di runtime inti

**Status:** Digantikan sebagian oleh **ADR-010** (`PRD.md` v2.0 §4.2).
**Konteks:** Risiko misinformasi bencana dan aturan runtime open source panitia (`docs/PANITIA_QA.md`).
**Keputusan:** Tidak mengandalkan LLM proprietary untuk menjawab bebas; penyederhanaan teks memakai template deterministik resmi (atau simplifier opsional non-blocking).

## ADR-003 — Mock-first (`MAGMA_MODE=mock`)

**Status:** Diterima (Masih Berlaku).
**Konteks:** Kredensial MAGMA belum dibagikan atau memiliki batas kuota 5.000 req/hari bersama.
**Keputusan:** `MAGMA_MODE=mock` membaca `apps/worker/fixtures/` sebagai default pengembangan lokal dan pengujian otomatis. `MAGMA_MODE=live` hanya diaktifkan dengan kredensial resmi di backend.
**Konsekuensi:** Seluruh fitur P0 harus berjalan penuh pada mode mock tanpa menyentuh server PVMBG.

## ADR-004 — Tanpa akun pengguna di server (Iterasi v1/v2.1 Awal)

**Status:** Digantikan oleh **ADR-008** (`PRD.md` v2.0 §3.1, §3.6, §5).
**Konteks:** Iterasi awal tidak memiliki alur *Dead-Man's Switch* dan rekap triase relawan.
**Keputusan Awal:** Menyimpan preferensi lokal tanpa tabel `users`.
**Konsekuensi:** Tidak dapat meneruskan identitas warga, kelompok rentan (umur), dan lokasi terakhir secara otomatis saat perangkat mati di zona bahaya.

## ADR-005 — Centralized polling + cache berbasis hash

**Status:** Digantikan oleh **ADR-011** (Express.js + Cloudflare Worker + Supabase). Catatan historis.
**Konteks:** Batas 60 req/menit dan 5.000 req/hari per `app_id`; login maks 1x/jam.
**Keputusan Awal:** Backend Laravel melakukan centralized polling terjadwal (interval ≥ 15–30 detik) dan menyimpan Bearer token serta cache di Redis/PostgreSQL.

## ADR-006 — Atribusi & akurasi sebagai batas keras

**Status:** Diterima (Masih Berlaku).
**Konteks:** Informasi bencana berdampak langsung pada keselamatan jiwa dan aturan PVMBG.
**Keputusan:** Data level, magnitudo, dan koordinat resmi MAGMA tidak boleh diubah. Setiap tampilan bencana wajib menyertakan atribusi `MAGMA Indonesia, PVMBG`, waktu pembaruan, serta disclaimer non-kanal-resmi. Data kadaluarsa wajib ditandai `Offline Data Lama` / stale.

---

## ADR-007 — Stack PRD v2.0: Next.js + Tailwind + Leaflet + Laravel 12 + PostgreSQL/PostGIS + Redis

**Status:** Diterima (`PRD.md` v2.0, 11 Des 2026).
**Konteks:** PRD v2.0 membutuhkan autentikasi warga, enkripsi NIK AES-256, kalkulasi radius geospasial presisi lintas batas kabupaten (`ST_DWithin`), antrean timer evakuasi + *Grace Period* 5 menit di server (*Dead-Man's Switch*), dan peta satelit hybrid. Seluruh komponen stack harus open source (`docs/PANITIA_QA.md`).
**Keputusan:**
- **Frontend PWA (`apps/web`):** Next.js (App Router, MIT) + Tailwind CSS (MIT) + Service Worker + Leaflet.js (BSD-2-Clause) dengan Esri World Imagery & Reference Hybrid Tiles + Rive/Lottie (MIT) + Web Speech API (`id-ID`).
- **Backend (`apps/api`):** Laravel 12 (PHP 8.3+, MIT) + Laravel Scheduler & Queues.
- **Database & Cache:** PostgreSQL (open source) + PostGIS (GPL-2.0) + Redis/Valkey (open source).
**Konsekuensi:** Mendukung query radius spasial asli (`ST_DWithin`), enkripsi Laravel/AES-256 bawaan, dan job timer tertunda di Redis meskipun tab browser pengguna ditutup. Membutuhkan Docker/PostgreSQL+PostGIS+Redis pada lingkungan dev dan deploy.

## ADR-008 — Akun Pengguna, Enkripsi NIK AES-256, & Server-Side Dead-Man's Switch

**Status:** Diterima (`PRD.md` v2.0 §3.1, §3.6, §5).
**Konteks:** Relawan/SAR membutuhkan identitas triase warga (Nama, NIK, Umur, Gender, Nomor HP, Kontak Darurat) dan lokasi terakhir apabila warga di zona bahaya gagal merespons sampai batas waktu evakuasi + *grace period* 5 menit habis.
**Keputusan:**
- Registrasi mewajibkan 7 field inti + persetujuan privasi eksplisit.
- `nik` dienkripsi **AES-256** (`nik_encrypted`) + disimpan `nik_hash` (SHA-256) untuk indeks keunikan; `password` di-hash `bcrypt`.
- Sesi autentikasi bertahan 30 hari + cache profil terenkripsi di PWA agar tidak ter-logout saat darurat.
- Saat `PHASE_1_EVAC` dimulai, backend menjadwalkan delayed job ke `grace_expires_at` dan klien mengirim GPS *heartbeat* tiap 45 detik. Jika tidak ada konfirmasi hingga `grace_expires_at`, status berubah menjadi `UNCONFIRMED_NEED_RESCUE` (bukan "Meninggal/Tidak Selamat") dan diteruskan ke *rescue feed* relawan.
**Konsekuensi:** Wajib menerapkan otorisasi ketat (anti-BOLA/IDOR) dan audit keamanan PII (UU PDP).

## ADR-009 — Matriks 8 Stage Transisi & Geofencing Berbasis Radius Fisik

**Status:** Diterima (`PRD.md` v2.0 §3.3, §3.4).
**Konteks:** Bencana geologi menembus batas administratif (mis. Merapi mencakup Sleman, Magelang, Boyolali, Klaten; episentrum gempa di laut). Pengguna juga perlu membedakan eskalasi (`↑`) dan de-eskalasi (`↓`).
**Keputusan:**
- Backend membandingkan status sebelumnya vs terbaru untuk memetakan peristiwa ke `STAGE_1`..`STAGE_8` dengan warna hex khusus, ikon arah (`↑`, `↓`, `•`, `≈`, `🌊 !`), dan ekspresi Phandu.
- Zona bahaya wajib dievaluasi menggunakan jarak radius fisik (`ST_DWithin` / Haversine) terhadap pusat bencana/KRB, **bukan** kesamaan kabupaten semata. Kesamaan kabupaten hanya menjadi filter sekunder (*banner* kewaspadaan regional).

## ADR-010 — Template Kalimat Deterministik sebagai Jalur Utama TTS & Bubble Chat

**Status:** Diterima (`PRD.md` v2.0 §4.2 & `docs/PANITIA_QA.md`).
**Konteks:** PRD v2.0 §4.2 mencantumkan LLM Service sebagai *Optional Simplifier* dengan fallback template deterministik, sementara aturan hackathon mewajibkan runtime open source dan melarang keterlambatan/distorsi data resmi.
**Keputusan:** Seluruh skrip *bubble chat* dan TTS Phandu dihasilkan melalui **Template Kalimat Deterministik** berbasis parameter resmi MAGMA sebagai mekanisme primer (`AI_SIMPLIFIER_ENABLED=false` secara default). Jika simplifier AI diaktifkan, sifatnya opsional, non-blocking, tidak boleh mengubah angka/status resmi, dan wajib menggunakan model/layanan yang sesuai ketentuan open source.

## ADR-011 — Arsitektur Backend 3-Komponen: Express.js + Cloudflare Worker + Supabase

**Status:** Diterima (Backend Spec v2.1, menggantikan implementasi Laravel + Redis pada ADR-007).
**Konteks:** Tim membutuhkan backend yang mudah dideploy gratis (HTTPS), mendukung kueri spasial PostGIS (`ST_DWithin`), cron 1 menit terpusat untuk MAGMA & *Dead-Man's Switch*, serta satu bahasa utama (TypeScript) dengan `apps/web`.
**Keputusan:** Memecah backend menjadi:
1. **`apps/api` (Express.js / TypeScript):** REST API `/api/v1/*`, Auth JWT 30 hari, enkripsi NIK `AES-256-GCM`, kalkulasi $T_{\text{evak}}$, dan evaluasi zona via RPC Supabase.
2. **`apps/worker` (Cloudflare Worker + KV):** Cron 1 menit untuk sinkronisasi MAGMA API v2 (token cache KV maks 1x/jam) dan sweep `process_expired_evacuations()` (`FOR UPDATE SKIP LOCKED`).
3. **Supabase (`phandu-db`):** PostgreSQL + PostGIS + Supavisor Pooler + Realtime.
**Konsekuensi:** Seluruh codebase `apps/web`, `apps/api`, dan `apps/worker` seragam memakai TypeScript, hemat biaya (free tier), dan tetap memenuhi seluruh kontrak `PRD.md` v2.0.

## ADR-012 — Skrip Operasional Sekali-Jalan Boleh Memanggil MAGMA

**Status:** Diterima (pengecualian terdokumentasi untuk `scripts/*`).
**Konteks:** Aturan runtime `AGENTS.md` §3.1 membatasi egress MAGMA hanya ke `apps/worker`. Namun data referensi statis (mis. daftar gunung api + koordinat dari `/api/v2/volcano/list`) perlu dimuat sekali ke database dan tidak cocok dijadikan polling cron.
**Keputusan:** Skrip operasional manual di `scripts/` (`magma-login.sh`, `inject-volcanoes.sh`) **diperbolehkan** memanggil `vsi.esdm.go.id` secara langsung untuk tugas sekali-jalan (login manual, backfill data referensi). Skrip ini bukan runtime: tidak dijalankan oleh `apps/api`, `apps/web`, maupun `apps/worker`, dan tidak dipanggil dari kode aplikasi.
**Konsekuensi:** Aturan single-egress untuk runtime tetap berlaku. Kredensial tetap hanya di environment/prompt, tidak dicetak ke log, tidak di-commit. Setiap penambahan skrip MAGMA baru wajib merujuk ADR ini.
