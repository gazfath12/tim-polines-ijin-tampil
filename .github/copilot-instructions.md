# GitHub Copilot Instructions — PHANDU

Sumber kebenaran aturan: **`AGENTS.md`**. Jika instruksi ini bertentangan dengan `AGENTS.md`,
`AGENTS.md` menang. Baca juga `PRD.md`, `docs/FEATURES.md`, `docs/ARCHITECTURE.md`,
`docs/MAGMA_API.md`, `docs/BACKEND_PATTERNS.md`, `docs/UI_UX.md`.

## Konteks
PHANDU = PWA kesiapsiagaan & pendamping evakuasi bencana geologi (MAGMA Indonesia PVMBG) dengan
5 layar inti, karakter interaktif Phandu + TTS (`id-ID`), matriks 8 Stage, geofencing radius
lintas kabupaten, timer evakuasi standar nasional, dan *Server-Side Dead-Man's Switch*.
Mode pengembangan default: `MAGMA_MODE=mock` dengan fixture.

## Aturan wajib
- Hanya `apps/api` (Laravel 12) yang menghubungi `vsi.esdm.go.id` (termasuk Geospatial & CAP). `apps/web` hanya memanggil `/api/v1/*`.
- Jangan menulis secret, `MAGMA_TOKEN`, `MAGMA_SECRET_KEY`, atau NIK mentah di kode, test, fixture, log, atau commit.
- Simpan Bearer token MAGMA di Redis (maks 1 login/jam); polling terpusat ≥ 15–30 detik; tangani 401/403/429 sesuai `AGENTS.md` §3–4.
- NIK (16 digit) wajib dienkripsi AES-256 + `nik_hash`; password di-hash bcrypt; cek BOLA/IDOR pada konfirmasi evakuasi.
- Jangan ubah magnitudo/koordinat/level resmi MAGMA; sesi timeout 5 menit grace period dilabeli `UNCONFIRMED_NEED_RESCUE` (bukan "Meninggal/Tidak Selamat").
- Stack wajib: Next.js (App Router) + Tailwind CSS + Leaflet + Rive/Lottie + TTS (`apps/web`); Laravel 12 + PostgreSQL/PostGIS + Redis (`apps/api`). Runtime wajib open source.
- TTS menggunakan Template Kalimat Deterministik sebagai jalur utama/fallback non-blocking.

## Gaya & Verifikasi
- Frontend: TypeScript strict, target sentuh ≥ 48px, kontras WCAG AA, `speechSynthesis.cancel()` saat ganti bencana, atribusi PVMBG.
- Backend: PSR-12 (Laravel Pint), parameterized PostGIS `ST_DWithin`, Pest/PHPUnit.
- Sebut ID fitur (`F1`–`F12`) di rencana, commit, dan PR.
- Selesai = lint, typecheck, & test frontend/backend lulus + checklist `AGENTS.md` §11.
