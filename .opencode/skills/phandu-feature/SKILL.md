---
name: phandu-feature
description: Implement a PHANDU feature (F1–F12) end-to-end following AGENTS.md, PRD.md v2.0, docs/FEATURES.md, and docs/ARCHITECTURE.md. Use when asked to build, fix, or extend a PHANDU feature in apps/web or apps/api.
---

# Implement a PHANDU feature (PRD v2.0)

## Steps

1. **Identify the feature ID** (`F1`–`F12`) and read its acceptance criteria in `docs/FEATURES.md`.
2. **Read the rules first:** `AGENTS.md` (source of truth) + `PRD.md` v2.0, `docs/ARCHITECTURE.md`,
   `docs/MAGMA_API.md` (data), `docs/BACKEND_PATTERNS.md` (`apps/api`), `docs/UI_UX.md` (`apps/web`).
3. **Write a plan ≤ 6 points** in chat: files to touch, tests to add, risks.
4. **Respect module boundaries:** `apps/worker` (Cloudflare Worker) is the ONLY module allowed
   to call `vsi.esdm.go.id`; `apps/api` (Express + Supabase) reads Postgres/PostGIS; `apps/web`
   (Next.js App Router) calls `/api/v1/*` only.
5. **Enforce security & accuracy invariants:** AES-256 NIK + `nik_hash`, bcrypt password, BOLA check on
   evacuation confirmation, `ST_DWithin` radius across regency borders, 8-Stage badges with direction icons,
   `speechSynthesis.cancel()` on disaster click, and `UNCONFIRMED_NEED_RESCUE` on timeout.
6. **Verify:**
   - Frontend: `pnpm lint && pnpm typecheck && pnpm test`
   - Backend: `pnpm -C apps/api lint && pnpm -C apps/api typecheck && pnpm -C apps/api test && pnpm -C apps/worker typecheck && pnpm -C apps/worker test`
7. **Report** using the format in `AGENTS.md` §13.

## Hard stops

- Never write secrets/tokens/plaintext NIK or add tight auto-login loops against MAGMA.
- Never use proprietary closed-source runtime dependencies (Firebase/FCM, Google Maps, n8n, paid proprietary LLM APIs).
- Never alter official MAGMA numbers/levels or label unconfirmed users as deceased.
- If a request conflicts with `AGENTS.md` §3–§6, stop and explain.
