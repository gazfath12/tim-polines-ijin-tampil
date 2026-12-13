---
trigger: always_on
description: Aturan wajib PHANDU (PRD v2.0)
---

Baca dan patuhi `AGENTS.md` (sumber kebenaran), `PRD.md`, `docs/FEATURES.md`,
`docs/ARCHITECTURE.md`, `docs/MAGMA_API.md`, `docs/BACKEND_PATTERNS.md`, dan `docs/UI_UX.md`.

Batas keras:
- Hanya `apps/api` (Laravel 12) yang boleh memanggil `vsi.esdm.go.id`. `apps/web` hanya memanggil `/api/v1/*`.
- Jangan menulis secret/token/NIK mentah; simpan token MAGMA di Redis (maks 1 login/jam). 401/403 → stale + `auth_error`; 429 → `Retry-After`.
- NIK wajib AES-256 + `nik_hash`; password bcrypt; cek BOLA pada konfirmasi evakuasi; label timeout `UNCONFIRMED_NEED_RESCUE`.
- Homescreen zero-clutter; 8 Stage (`STAGE_1`..`STAGE_8`) pakai simbol arah; klik item bencana panggil `speechSynthesis.cancel()`.
- Stack wajib: Next.js App Router + Tailwind + Leaflet + Rive/Lottie + TTS (`apps/web`), Laravel 12 + PostgreSQL/PostGIS + Redis (`apps/api`). Runtime open source.

Alur: sebut ID fitur `F1`–`F12`, rencana ≤ 6 poin, perubahan kecil & teruji, verifikasi lint, typecheck, & test frontend/backend.
