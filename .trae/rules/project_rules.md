# Trae Rules — PHANDU

Sumber kebenaran: `AGENTS.md`. Baca `PRD.md`, `docs/FEATURES.md`, `docs/ARCHITECTURE.md`,
`docs/MAGMA_API.md`, `docs/BACKEND_PATTERNS.md`, `docs/UI_UX.md`.

- Hanya `apps/api` (Laravel 12) yang boleh memanggil `vsi.esdm.go.id`; `apps/web` ke `/api/v1/*` saja.
- Tanpa secret/NIK mentah; login MAGMA maks 1x/jam di Redis; tangani 401/403/429 sesuai `AGENTS.md` §3–4.
- NIK wajib dienkripsi AES-256 + `nik_hash`; cek BOLA di `confirm-safe`; geofencing memakai `PostGIS ST_DWithin` lintas kabupaten.
- Stack wajib: Next.js App Router + Tailwind + Leaflet + Rive/Lottie + TTS (`apps/web`); Laravel 12 + PostgreSQL/PostGIS + Redis (`apps/api`). Runtime open source.
- Sebut ID fitur `F1`–`F12`, rencana ≤ 6 poin, selesai = lint + typecheck + test lulus.
