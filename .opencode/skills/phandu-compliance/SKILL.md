---
name: phandu-compliance
description: Audit PHANDU changes against the AGENTS.md §11 pre-merge checklist (secrets, NIK AES-256, BOLA/IDOR, MAGMA calls only in apps/api, 8-Stage accessibility, Dead-Man's Switch, open-source runtime). Use before commit/merge or when asked to review compliance or security.
---

# PHANDU compliance audit (PRD v2.0)

Run this before committing/merging. Report pass/fail per item and fix failures.

## Checklist (`AGENTS.md` §11)

- [ ] No secrets, MAGMA keys, passwords, or raw NIK in diff — `gitleaks detect` / `gitleaks protect --staged`.
- [ ] No call to `vsi.esdm.go.id` outside `apps/api`.
- [ ] MAGMA token cached in Redis (max 1 login/hour); polling ≥ 15–30s; 401/403 → `auth_error` + stale; 429 → `Retry-After`.
- [ ] NIK encrypted with AES-256 + `nik_hash`; passwords hashed with bcrypt; BOLA/IDOR check on `confirm-safe`.
- [ ] No proprietary runtime deps (Firebase/FCM, Google Maps, n8n); `docs/DEPENDENCIES.md` updated.
- [ ] Zero-clutter Homescreen; 8 Stage badges include direction symbols (`↑`/`↓`/`•`/`≈`/`🌊 !`) and PVMBG attribution.
- [ ] `speechSynthesis.cancel()` called on disaster item click; Bubble Chat always rendered.
- [ ] Geofencing uses `ST_DWithin` / Haversine across administrative borders (`PRD.md` §3.4).
- [ ] Grace period timeout uses Redis delayed job and sets `UNCONFIRMED_NEED_RESCUE` (never "Meninggal/Tidak Selamat").
- [ ] Simulation mode strictly isolated and labeled `[SIMULASI DEMO]`.
- [ ] Frontend (`pnpm lint && pnpm typecheck && pnpm test`) and backend (`./vendor/bin/pint --test && php artisan test`) pass.

## Quick greps

```bash
grep -rn "vsi.esdm.go.id" apps --include=*.ts --include=*.tsx --include=*.php | grep -v apps/api
grep -rniE "firebase|fcm|n8n|google maps" apps
grep -rnE "console\.log|Log::(info|debug|error)" apps | grep -iE "token|secret|nik|password"
```

Report: list each item as ✅/❌, cite `file:line` for failures, and propose the fix.
