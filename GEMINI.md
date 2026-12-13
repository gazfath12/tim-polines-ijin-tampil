# GEMINI.md — Instruksi untuk Gemini CLI / Antigravity

Proyek: **PHANDU** — PWA kesiapsiagaan & pendamping evakuasi bencana geologi (MAGMA/PVMBG).

**Wajib baca dulu, sebelum menulis kode:**
- `AGENTS.md` — aturan wajib (sumber kebenaran; menang jika ada konflik)
- `PRD.md` — PRD & Spesifikasi Teknis v2.0 (5 layar inti, 8 Stage, geofencing, timer)
- `docs/FEATURES.md` — registry fitur `F1`–`F12` + acceptance criteria
- `docs/ARCHITECTURE.md` — struktur folder (`apps/web`, `apps/api`) & batas modul
- `docs/MAGMA_API.md` — endpoint resmi & kuota
- `docs/BACKEND_PATTERNS.md` — pola Express.js (`apps/api`) + Cloudflare Worker (`apps/worker`) + Supabase (PostGIS)
- `docs/UI_UX.md`, `docs/AGENT_WORKFLOW.md`

## Batas keras (ringkas)
- Hanya `apps/worker` (Cloudflare Worker) yang boleh memanggil `vsi.esdm.go.id`. `apps/web` hanya memanggil `apps/api` (`/api/v1/*`).
- Jangan menulis `MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, NIK mentah, atau password di kode/fixture/log/commit.
- NIK wajib dienkripsi `AES-256-GCM` + `nik_hash` (SHA-256); password di-hash `bcrypt`; cek BOLA pada konfirmasi evakuasi.
- Jangan ubah angka/level MAGMA; timeout grace period 5 menit dilabeli `UNCONFIRMED_NEED_RESCUE` (bukan "Meninggal/Tidak Selamat").
- Stack: Next.js App Router + Tailwind + Leaflet + Rive/Lottie + TTS (`apps/web`); Express.js (`apps/api`) + Cloudflare Worker (`apps/worker`) + Supabase PostgreSQL/PostGIS.
- Seluruh komponen runtime wajib open source; TTS memakai Template Kalimat Deterministik sebagai jalur utama.

## Alur
Sebut ID fitur (`F1`–`F12`), tulis rencana ≤ 6 poin, buat perubahan kecil & teruji, lalu verifikasi frontend & backend serta checklist `AGENTS.md` §11.
Laporkan dengan format `AGENTS.md` §13.
