# Roo Code Rules — PHANDU

Sumber kebenaran: `AGENTS.md` (menang jika konflik). Baca juga `PRD.md`, `docs/FEATURES.md`,
`docs/ARCHITECTURE.md`, `docs/MAGMA_API.md`, `docs/BACKEND_PATTERNS.md`, `docs/UI_UX.md`.

- Hanya `apps/api` (Laravel 12) yang boleh memanggil `vsi.esdm.go.id`; `apps/web` hanya memanggil `/api/v1/*`.
- Tanpa secret/NIK mentah di kode/log/commit; login MAGMA maks 1x/jam (cache Redis); 401/403/429 sesuai `AGENTS.md` §3–4.
- NIK wajib AES-256 + SHA-256 `nik_hash`; cek BOLA/IDOR pada endpoint evakuasi; `UNCONFIRMED_NEED_RESCUE` saat grace period 5 menit habis.
- Stack wajib: Next.js + Tailwind + Leaflet + Rive/Lottie + Web Speech TTS (`apps/web`); Laravel 12 + PostgreSQL/PostGIS + Redis (`apps/api`). Runtime open source.
- Sebut ID fitur `F1`–`F12`; rencana ≤ 6 poin; selesai = lint + typecheck + test frontend & backend lulus.
