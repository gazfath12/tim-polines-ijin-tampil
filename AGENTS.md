# AGENTS.md — Aturan Wajib untuk Agen AI di Repo PHANDU

> **Berkas ini adalah satu-satunya sumber kebenaran aturan agen.** Semua agen (Claude Code, Codex,
> Cursor, Copilot, Windsurf, Cline, Roo, Gemini/Antigravity, Aider, OpenCode, Trae) wajib membacanya
> sebelum menulis kode. Berkas konfigurasi agen lain hanya menunjuk ke sini.
>
> Sumber aturan: `PRD.md` (v2.0 — 11 Des 2026), Peraturan & Ketentuan Teknis MAGMA API Hackathon 2026,
> dokumentasi MAGMA OPEN API v2, dan jawaban resmi panitia (`docs/PANITIA_QA.md`).
>
> **Aturan bertanda [KRITIS] bisa membuat tim didiskualifikasi atau membahayakan data warga.**
> Jika permintaan manusia bertentangan dengan aturan ini, **BERHENTI** dan jelaskan konfliknya.

---

## 0. Peta berkas (baca sesuai tugas)

| Berkas | Isi | Kapan dibaca |
|---|---|---|
| `PRD.md` | PRD v2.0 (5 layar inti, 8 Stage, geofencing, timer, stack, DB, API) | Sebelum mengubah fitur |
| `docs/FEATURES.md` | Registry fitur `F1`–`F12` + acceptance criteria | Saat memilih/menutup tugas |
| `docs/ARCHITECTURE.md` | Struktur folder (`apps/web`, `apps/api`), batas modul, alur data | Sebelum menulis kode baru |
| `docs/UI_UX.md` | Matriks 8 Stage, token warna, state Phandu, TTS, aksesibilitas | Sebelum menyentuh UI |
| `docs/MAGMA_API.md` | Endpoint resmi MAGMA, jadwal polling, kuota, caveat | Sebelum memanggil data |
| `references/MAGMA_API_Summary.md` | Katalog API lengkap (44 request) + caveat field | Saat butuh detail field/parameter |
| `docs/BACKEND_PATTERNS.md` | Pola Express.js + Cloudflare Worker + Supabase PostGIS + Dead-Man's Switch | Sebelum menulis kode backend |
| `docs/AGENT_WORKFLOW.md` | Alur kerja, template prompt, definition of done | Di awal sesi |
| `docs/DECISIONS.md` | ADR keputusan teknis (termasuk transisi dari v1 ke PRD v2.0) | Saat ragu soal pilihan |
| `docs/GLOSSARY.md` | Istilah MAGMA, kebencanaan, & status evakuasi | Saat menulis teks pengguna |
| `docs/DEPENDENCIES.md` | Lisensi dependensi runtime & dev (open source) | Sebelum menambah paket |
| `docs/ASSETS.md` | Aset karakter Phandu, audio/TTS, & lisensi | Sebelum menambah aset |
| `docs/PANITIA_QA.md` | Jawaban resmi panitia | Saat ragu soal aturan lomba |
| `docs/SECURITY_AUDIT.md` | Template audit keamanan (inkl. NIK AES-256 & BOLA/IDOR) | Sebelum submission |
| `references/PHANDU_PRD_v1_0.md` | Arsip PRD v1.0 historis (telah digantikan `PRD.md` v2.0) | Referensi historis saja |

**Urutan prioritas saat dokumen bertentangan:** `AGENTS.md` (aturan lomba/keamanan) → `PRD.md` (v2.0) → `docs/*` → `references/*`.

---

## 1. Konteks

**PHANDU** (*Teman Siaga, Panduan Saat Bencana*) adalah Progressive Web App (PWA) kesiapsiagaan dan pendamping evakuasi bencana geologi (gunung api dan gempa bumi/tsunami) berbasis data resmi **MAGMA Indonesia Open API v2** (PVMBG).
- Cakupan: Monitoring Nasional (Indonesia) & Geofencing Evakuasi Presisi Pilot DI Yogyakarta (Gunung Merapi & Gempa/Tsunami).
- Kredensial MAGMA belum dibagikan / terbatas → seluruh fitur P0 wajib mendukung mode `MAGMA_MODE=mock` menggunakan fixture di `apps/worker/fixtures/`.
- Utamakan 5 tampilan inti yang berjalan utuh, akurat, dan aman sebelum fitur P1.

---

## 2. Arsitektur wajib (`PRD.md` §4 & `docs/DECISIONS.md` ADR-011)

```
PWA (apps/web: Next.js App Router + Tailwind + Leaflet + Rive/Lottie + SW + Web Speech TTS)
   │  HTTPS REST (/api/v1/*, JWT 30 hari) + 45s GPS Heartbeat
   ▼
Express.js Core API (apps/api: phandu-api) ──► Supabase (phandu-db: PostgreSQL + PostGIS + RPC)
                                                       ▲
Cloudflare Worker (apps/worker: Cron 1m + KV) ─────────┘
   └──► MAGMA API v2 (vsi.esdm.go.id)
```

- **Frontend (`apps/web`):** Next.js (App Router), TypeScript `strict`, Tailwind CSS, Service Worker, `leaflet` (Esri World Imagery + offline fallback), Rive/Lottie, Web Speech API (`id-ID`).
- **Core API (`apps/api`):** Express.js (Node.js + TypeScript `strict`), `zod`, `bcrypt`, `AES-256-GCM` NIK, JWT 30 hari, Supabase SDK.
- **Worker (`apps/worker`):** Cloudflare Worker (Cron `* * * * *`), Cloudflare KV (`MAGMA_CACHE`, token max 1 login/jam), RPC `process_expired_evacuations()`.
- **Database (`Supabase`):** PostgreSQL + PostGIS (`ST_DWithin`, `check_user_hazard_zones()`, `process_expired_evacuations()`).
- **Jangan mengganti stack** tanpa keputusan tertulis di `docs/DECISIONS.md`.

---

## 3. Kredensial, Privasi & Keamanan [KRITIS]

1. **Hanya `apps/worker` (Cloudflare Worker) yang boleh menghubungi domain MAGMA (`vsi.esdm.go.id`)**, termasuk Geospatial API dan CAP yang tidak butuh token. `apps/api` membaca PostgreSQL/Supabase, dan `apps/web` hanya memanggil `/api/v1/*` milik PHANDU.
   - **Pengecualian (ADR-012):** skrip operasional sekali-jalan di `scripts/` (mis. `magma-login.sh`, `inject-volcanoes.sh`) boleh memanggil MAGMA secara manual untuk backfill/login. Skrip ini bukan runtime dan tidak dipanggil dari kode aplikasi.
2. **Jangan menulis `MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, `MAGMA_TOKEN`, `APP_KEY`, `NIK_ENCRYPTION_KEY`, atau password** di kode, test, fixture, komentar, log, commit, atau chat.
   - `secret_key` dikirim di query string saat login MAGMA: jangan pernah log URL login dan jangan pernah memanggil login dari browser.
   - Perbarui `.env.example` (hanya placeholder) setiap menambah variabel.
3. **Jangan membuat kode auto-login berulang.** Login MAGMA dibatasi **1 sukses/jam** dan **10 gagal/jam** per `app_id`. Simpan dan pakai ulang Bearer token di Cloudflare KV (`MAGMA_CACHE`) atau env; gunakan `scripts/magma-login.sh` untuk perolehan manual (menulis ke `apps/worker/.dev.vars`) atau guard lock KV minimal 1 jam jika diotomasi aman.
4. **Penanganan status error MAGMA:**
   - `401`/`403`: set status `auth_error`, tandai data `stale`, **jangan retry dalam loop, jangan auto-login**.
   - `429`: hormati header `Retry-After`; tunda polling di Cloudflare KV sampai waktunya habis.
5. **Hanya akses endpoint yang tercantum di `docs/MAGMA_API.md`.** Dilarang menebak path, scanning, fuzzing, atau melewati autentikasi/rate limit.
6. **Menemukan kerentanan sistem MAGMA/PVMBG:** berhenti, catat, lapor tertutup ke panitia ≤ 1×24 jam. Jangan dieksploitasi atau dibahas publik.
7. **Perlindungan Data Pribadi Warga (UU PDP & OWASP):**
   - `nik` (16 digit) wajib dienkripsi **AES-256** (`nik_encrypted`) di database + disimpan `nik_hash` (SHA-256) untuk pengecekan keunikan.
   - `password` wajib di-hash dengan **bcrypt** (cost ≥ 12) via `Hash::make()`.
   - Registrasi wajib memvalidasi `emergency_contact_phone !== phone_number` dan mencentang persetujuan privasi eksplisit (*explicit consent*).
   - **BOLA/IDOR Prevention:** Endpoint sesi evakuasi (`POST /api/v1/evacuation/{sessionId}/confirm-safe`) wajib memverifikasi bahwa `session->user_id === auth()->id()`.
   - Endpoint relawan (`GET /api/v1/volunteer/rescue-feed`) wajib terlindungi otorisasi role/token demo dan hanya mendekripsi data secara terbatas untuk otoritas.
   - Logging dilarang mencatat token, password, NIK mentah, atau payload login.
8. **Semua input divalidasi ketat** (`zod` di `apps/api` dan `apps/web`). SQL selalu memakai parameterized query / Supabase RPC binding; hindari XSS (`dangerouslySetInnerHTML`) tanpa sanitasi.
9. **Deployment HTTPS**, CORS hanya mengizinkan `FRONTEND_URL`, header keamanan (`CSP`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).

---

## 4. Kuota API MAGMA & Polling Terpusat [KRITIS]

Batas MAGMA per `app_id`: **60 request/menit, 5.000 request/hari** (reset 00:00 UTC = 07:00 WIB).

1. **Centralized Polling:** Hanya Cron `apps/worker` yang menarik data MAGMA dengan interval **≥ 15–30 detik** (dilarang keras polling < 3 detik). Request pengguna membaca PostgreSQL/Supabase, tidak pernah langsung meneruskan ke MAGMA (kecuali lookup zona ter-cache per sel).
2. Hitung pemakaian kuota harian di Cloudflare KV (`> 4.000` req/hari → jalankan endpoint prioritas 1 saja).
3. Bandingkan status gunung api sebelumnya vs terbaru saat sinkronisasi untuk memetakan perubahan status ke **8 Stage (`STAGE_1`..`STAGE_8`)**.
4. Data dianggap **stale** jika melebihi `STALE_AFTER_MINUTES` (default 30 menit) atau saat upstream gagal: tampilkan label `Offline Data Lama` / belum diperbarui, dan jangan menampilkan data lama sebagai realtime.
5. Perhatikan zona waktu MAGMA: filter tanggal gunung umumnya **UTC (`YYYY-MM-DD`)**, filter gempa **WIB**, dan utamakan `iso_datetime`/`issued_utc` sebelum konversi tampilan ke **WIB (+7)**.

---

## 5. Akurasi, Etika & Atribusi [KRITIS]

1. **Batasan Sistem (Non-Goals):**
   - PHANDU **bukan** alat prediksi gempa bumi dan **bukan** pengganti sirene/arahan resmi BNPB, BPBD, BMKG, atau PVMBG.
   - **Dilarang** mengubah angka magnitudo, titik koordinat, kedalaman, atau level status resmi dari MAGMA.
   - **Dilarang** melabeli pengguna sebagai "Meninggal/Tidak Selamat" secara medis. Pengguna yang melewati *grace period* 5 menit tanpa respons wajib dilabeli **`UNCONFIRMED_NEED_RESCUE`**.
2. **8 Stage & Geofencing:**
   - Penentu utama zona bahaya adalah jarak radius geospasial (`PostGIS ST_DWithin` / Haversine) dari sumber bencana/KRB, **tidak dibatasi batas administratif kabupaten/provinsi** (`PRD.md` §3.4).
   - Analisis gempa MAGMA ditampilkan dengan atribusi resmi PVMBG (bukan sensor real-time).
3. **Atribusi & Logo:**
   - Setiap tampilan informasi bencana wajib mencantumkan sumber **MAGMA Indonesia, PVMBG**, waktu pembaruan, dan disclaimer *"PHANDU bukan kanal peringatan resmi PVMBG."*
   - **Dilarang** memakai logo resmi PVMBG, Badan Geologi, atau Kementerian ESDM.
4. **Simulasi Demo:** Mode `[SIMULASI DEMO]` (pemicu Merapi Level IV Awas + timer dipercepat, mis. 15s + 10s grace period) wajib terisolasi dari data produksi MAGMA dan selalu menampilkan badge **`[SIMULASI DEMO]`** yang tegas.

---

## 6. Dependensi, Lisensi & Kebijakan AI [KRITIS]

Panitia menegaskan: **seluruh komponen hasil akhir termasuk runtime wajib open source dengan lisensi jelas.**

1. **DILARANG:** Firebase/FCM, Google Maps, Mapbox berbayar, n8n, atau layanan SaaS proprietary yang mengunci runtime inti.
2. **Stack Open Source:** Next.js (MIT), Tailwind CSS (MIT), Leaflet (BSD-2-Clause), Express.js (MIT), Cloudflare Workers (MIT tooling) + KV, PostgreSQL (PostgreSQL License) + PostGIS (GPL-2.0), Supabase (Apache-2.0), Rive/Lottie (MIT), Web Push VAPID, Web Speech API.
3. **Peran AI & Fallback Deterministik (`PRD.md` §4.2):**
   - Jika memakai simplifier teks untuk *bubble chat*/TTS, **wajib memiliki Template Kalimat Deterministik berbasis parameter resmi** sebagai jalur utama/fallback agar tidak pernah menunda peringatan maupun mengubah angka/status resmi.
   - Di runtime produksi hackathon, jangan bergantung pada API LLM proprietary berbayar (`AI_SIMPLIFIER_ENABLED=false` secara default dengan template deterministik, atau hubungkan hanya ke model open-source).
4. Setiap menambah dependensi (`package.json`), catat nama, versi, sumber, dan lisensi di `docs/DEPENDENCIES.md`. Catat aset di `docs/ASSETS.md`.

---

## 7. Registry Fitur & Prioritas (`docs/FEATURES.md`)

- **P0 (Wajib Demo MVP):**
  - `F1` Welcome Screen & Auth Lengkap (7 field, enkripsi NIK, forgot password, persistent session)
  - `F2` Minimalist Homescreen, Karakter Phandu & TTS (`id-ID`, clickable state, kartu info singkat)
  - `F3` Matriks 8 Stage Kondisi Bencana (`STAGE_1`..`STAGE_8` + simbol `↑`/`↓`/`•`/`≈`/`🌊 !`)
  - `F4` Integrasi MAGMA API v2 Terpusat & Geofencing Radius (`PostGIS ST_DWithin`, Merapi I–IV, Gempa/Tsunami)
  - `F5` Peta Satelit Interaktif (Leaflet + Esri World Imagery + offline fallback) & Push Notification
  - `F6` Popup Darurat 2 Fase, Timer Evakuasi Nasional & Server-Side Dead-Man's Switch (45s heartbeat, 5m Grace Period, `SAFE_EVACUATED`/`SAFE_AT_SHELTER`/`UNCONFIRMED_NEED_RESCUE`)
  - `F7` Popup Layar Selamat (`Completed/Relieved`, 1-tap `wa.me`/`sms:` kontak darurat, statistik selamat realtime per daerah)
  - `F8` PWA, Offline Resilience & Atribusi Global
  - `F9` Mode `[SIMULASI DEMO]` (Merapi Awas + timer dipercepat)
- **P1 (Pasca-Hackathon):** `F10` Dashboard Komando Relawan/BPBD · `F11` WhatsApp Business/SMS Gateway otomatis · `F12` Educational Corner & Q&A.

Sebut **ID fitur** di rencana, branch, commit, dan PR.

---

## 8. UX, Karakter & Aksesibilitas

- **Zero-Clutter Homescreen:** Hanya Header ringkas, Karakter Phandu + Bubble Chat, Baris 8 Stage, dan Kartu Info Singkat Bencana Aktif. Tidak ada artikel berita panjang atau widget dekoratif.
- **TTS & Bubble Chat:** Setiap pemutaran TTS wajib sinkron dengan *Bubble Chat*; klik ikon bencana baru wajib memanggil `speechSynthesis.cancel()` agar suara tidak bertumpuk; tombol/tap awal membuka `AudioContext` untuk melewati blokir autoplay browser.
- **Aksesibilitas (WCAG 2.1 AA):** Target sentuh ≥ 48×48px, kontras ≥ 4.5:1, warna 8 Stage wajib disertai simbol arah (`↑`, `↓`, `•`), hormati `prefers-reduced-motion`.

---

## 9. Konvensi Kode & Verifikasi

- **Frontend (`apps/web`):** TypeScript `strict` (tanpa `any` tanpa alasan), ESLint + Prettier, Vitest. Komponen `PascalCase.tsx`, utilitas `kebab-case.ts`.
- **Backend (`apps/api`):** Node.js 22 + TypeScript `strict`, Express.js, `zod` validation, Service layer untuk logika domain (`GeofenceService`, `EvacuationTimerService`, `NikEncryptionService`), Vitest untuk unit & feature test. **`apps/worker`**: Cloudflare Worker + TypeScript, Vitest, `wrangler`. MAGMA poller (`MagmaPoller`) tinggal di `apps/worker`.
- **Test wajib:**
  - Mapping level & transisi 8 Stage (`STAGE_1`..`STAGE_8`), normalisasi fixture MAGMA.
  - Kalkulasi geofencing radius (`ST_DWithin` / Haversine lintas batas kabupaten).
  - Rumus timer evakuasi $T_{\text{evak}}$ (kelompok rentan 0.75 m/s vs dewasa 1.00 m/s, plafon 20/35/45m, min 10m).
  - Transisi Fase 1 → Fase 2 (5m Grace Period) → Server-side Dead-Man's Switch `UNCONFIRMED_NEED_RESCUE` vs `SAFE_EVACUATED` / `SAFE_AT_SHELTER`.
  - Auth, validasi 16 digit NIK, enkripsi AES-256, & pencegahan BOLA/IDOR.

---

## 10. Cara Bekerja Agen

1. Baca bagian `PRD.md` & `docs/FEATURES.md` yang relevan. Tulis **rencana ≤ 6 poin** sebelum mengubah file.
2. Satu tugas = satu branch = satu commit Conventional Commits. Perubahan kecil & teruji.
3. Jangan mengubah file di luar cakupan tanpa menyebutkannya. **Jangan melemahkan test.**
4. Ragu soal aturan lomba, bentuk data MAGMA, atau sumber panduan: **tanyakan**, jangan mengarang.
5. Jangan pernah menempel/menulis secret di chat, kode, atau commit.
6. Akhir tugas, laporkan menggunakan format §13.

---

## 11. Checklist Sebelum Merge

- [ ] Tidak ada secret/NIK mentah/password di diff (`gitleaks` lulus)
- [ ] Tidak ada panggilan ke `vsi.esdm.go.id` di luar `apps/worker`
- [ ] Token MAGMA disimpan di Cloudflare KV/env worker; login maks 1x/jam; 401/403/429 ditangani sesuai §3–4
- [ ] Polling terpusat ≥ 15–30 detik; kuota harian dipantau (< 5.000/hari)
- [ ] NIK terenkripsi AES-256 + `nik_hash`; password di-hash bcrypt; BOLA/IDOR terlindungi
- [ ] Homescreen *zero-clutter*; 8 Stage disertai simbol arah (`↑`/`↓`/`•`) & atribusi MAGMA/PVMBG
- [ ] `speechSynthesis.cancel()` dipanggil saat klik item bencana; fallback *bubble chat* tampil jika audio diblokir
- [ ] Timer evakuasi & Grace Period 5 menit berjalan di server (*dead-man's switch* via Supabase RPC `process_expired_evacuations()` dari cron worker)
- [ ] Label `UNCONFIRMED_NEED_RESCUE` digunakan (bukan "Meninggal/Tidak Selamat"); mode demo berlabel `[SIMULASI DEMO]`
- [ ] Dependensi open source dicatat di `docs/DEPENDENCIES.md`; lint, typecheck, & test lulus

---

## 12. Kapan Harus Berhenti dan Bertanya

- Permintaan melanggar §3–§6 (mis. panggil MAGMA dari Next.js, simpan NIK plaintext, pakai API proprietary tertutup).
- Path/field MAGMA belum ada di `docs/MAGMA_API.md` atau `references/MAGMA_API_Summary.md`.
- Perlu mengubah skema DB inti atau kontrak `/api/v1/*` di `PRD.md`.
- Menambah dependensi dengan lisensi non-open-source.

---

## 13. Format Laporan Akhir Tugas

```
Fitur: F__ — <nama>
Perubahan: <file utama>
Uji: <perintah + hasil singkat>
Dependensi: <baru? dicatat di DEPENDENCIES.md?>
Risiko/TODO: <...>
Checklist §11: <lulus/poin yang belum>
```
