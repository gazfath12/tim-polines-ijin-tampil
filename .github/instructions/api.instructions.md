---
applyTo: "apps/api/**,apps/worker/**"
---

# Instruksi Copilot untuk apps/api (Express.js) & apps/worker (Cloudflare Worker)

Baca `AGENTS.md` & `docs/BACKEND_PATTERNS.md` lebih dulu:
- `apps/api` (Express.js + TypeScript + Supabase SDK): Auth JWT 30 hari, NIK `AES-256-GCM` + `nik_hash`, `bcrypt`, `check_user_hazard_zones()` (`ST_DWithin` lintas kabupaten), rumus $T_{\text{evak}}$, dan anti-BOLA pada `confirm-safe`.
- `apps/worker` (Cloudflare Worker Cron `* * * * *`): satu-satunya modul yang memanggil `vsi.esdm.go.id`; token cache di KV (`MAGMA_CACHE`, maks 1x/jam); sweep `process_expired_evacuations()` → `UNCONFIRMED_NEED_RESCUE`.
- Jangan log token, password, NIK mentah, atau secret.
