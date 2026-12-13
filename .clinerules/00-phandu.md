# Cline Rules — PHANDU

Sumber kebenaran: `AGENTS.md`. Baca juga `PRD.md`, `docs/FEATURES.md`, `docs/ARCHITECTURE.md`,
`docs/MAGMA_API.md`, `docs/BACKEND_PATTERNS.md`, `docs/UI_UX.md`, `docs/AGENT_WORKFLOW.md`.

## Batas keras
- Hanya `apps/api` (Laravel 12) yang boleh memanggil `vsi.esdm.go.id` (termasuk Geospatial & CAP).
- Jangan menulis secret/token/NIK mentah di kode, test, fixture, komentar, log, atau commit.
- Login MAGMA maks 1x/jam (simpan token di Redis). 401/403 → stale + `auth_error` tanpa retry loop; 429 → hormati `Retry-After`.
- NIK wajib AES-256 (`nik_encrypted`) + `nik_hash`; password bcrypt; verifikasi BOLA di konfirmasi evakuasi.
- Jangan ubah magnitudo/level MAGMA; expired session dilabeli `UNCONFIRMED_NEED_RESCUE`; mode demo wajib berlabel `[SIMULASI DEMO]`.
- Stack wajib: Next.js App Router + Tailwind + Leaflet + Rive/Lottie + TTS (`apps/web`); Laravel 12 + PostgreSQL/PostGIS + Redis (`apps/api`). Runtime wajib open source.

## Alur
Sebut ID fitur (`F1`–`F12`), rencana ≤ 6 poin, perubahan kecil & teruji.
Selesai = lint, typecheck, & test lulus + checklist `AGENTS.md` §11.
