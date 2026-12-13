# AGENT_WORKFLOW.md — Alur Kerja Agen (PRD v2.0)

Baca `AGENTS.md` lebih dulu. Dokumen ini menjelaskan siklus kerja, konvensi git, dan template
prompt untuk mengeksekusi fitur `F1`–`F12` pada stack **Next.js + Express.js + Cloudflare Worker + Supabase PostGIS** (ADR-011).

---

## 1. Siklus Satu Tugas

1. **Pilih satu fitur** dari `docs/FEATURES.md` (sebut ID `F1`–`F12`).
2. **Baca konteks:** `PRD.md` bagian terkait, `docs/ARCHITECTURE.md`, `docs/MAGMA_API.md` (data), `docs/BACKEND_PATTERNS.md` (`apps/api`), `docs/UI_UX.md` (`apps/web`).
3. **Tulis rencana ≤ 6 poin** sebelum mengubah file (file yang disentuh, test yang ditambah, risiko).
4. **Implementasi kecil & teruji.** Satu tugas = satu branch = satu commit Conventional Commits.
5. **Verifikasi:**
   - Frontend (`apps/web`): `pnpm lint && pnpm typecheck && pnpm test`
   - Backend (`apps/api`, `apps/worker`): `pnpm -C apps/api lint && pnpm -C apps/api typecheck && pnpm -C apps/api test && pnpm -C apps/worker typecheck && pnpm -C apps/worker test`
6. **Laporkan** menggunakan format `AGENTS.md` §13.

---

## 2. Branch & Commit

- Branch: `feat/f__-<slug>` · `fix/f__-<slug>` · `docs/<slug>` · `chore/<slug>`.
- Contoh commit:
  - `feat(f1): implement register with AES-256 nik encryption and consent`
  - `feat(f3): add 8-stage transition mapper with direction badges`
  - `feat(f6): add server-side dead-man switch evacuation job`
- Jangan pernah commit `.env`, token MAGMA, kunci enkripsi, atau NIK mentah.

---

## 3. Template Prompt Bertahap (MVP Hackathon)

### P0 — Scaffold Workspace (`apps/api`, `apps/worker`, `supabase/`)
```
Fitur: setup — scaffold
Baca AGENTS.md, PRD.md, docs/ARCHITECTURE.md. Siapkan pnpm workspace (apps/api + apps/worker; apps/web
memakai npm sendiri), Supabase CLI (supabase/config.toml + migrations PostGIS), apps/api (Express 5 +
TypeScript strict, zod, Vitest, ESLint), dan apps/worker (Cloudflare Worker + wrangler + KV + Vitest).
Tambahkan .env.example/.dev.vars.example tanpa secret dan perbarui docs/DEPENDENCIES.md. Tulis rencana dulu.
```

### P1 — Database Schema & Auth Lengkap (`F1`)
```
Fitur: F1 — Welcome Screen & Auth
Di apps/api: migrasi PostgreSQL+PostGIS sesuai PRD §5 (users, user_locations, disaster_events,
evacuation_sessions, mitigation_guides, api_sync_logs). Implementasikan /api/v1/auth/register
(7 field, validasi 16 digit NIK, enkripsi AES-256 + SHA-256 nik_hash, emergency_contact_phone !=
phone_number, bcrypt, privacy consent), login (30-day token), dan forgot-password.
Di apps/web: Welcome Screen, form Login/Register/Forgot Password, encrypted local profile cache.
Test lengkap di backend & frontend.
```

### P2 — Integrasi MAGMA Terpusat, 8 Stage & TTS Script (`F3`, `F4`)
```
Fitur: F3/F4 — MAGMA Poller & 8 Stage
Di apps/worker: ikuti docs/BACKEND_PATTERNS.md & docs/MAGMA_API.md. Bangun MagmaClient (mode mock dari
apps/worker/fixtures/ & live via Bearer token di Cloudflare KV, maks 1 login/jam), cron sync (interval
>= 15-30s, handle 401/403/429), StageTransitionMapper (STAGE_1..STAGE_8 sesuai PRD §3.3), dan
TtsScriptService (Template Kalimat Deterministik). Test normalisasi fixture dan pemetaan 8 Stage.
```

### P3 — Geofencing Radius & Heartbeat Lokasi (`F4`)
```
Fitur: F4 — Geofencing & Heartbeat
Di apps/api: GeofenceService memakai PostGIS ST_DWithin lintas batas kabupaten/provinsi untuk
radius Merapi Level I-IV dan Gempa/Tsunami (PRD §3.4). Implementasikan POST /api/v1/locations/heartbeat
dan GET /api/v1/homescreen + GET /api/v1/disasters/{id}/tts. Test skenario batas kabupaten DIY-Jateng.
```

### P4 — Minimalist Homescreen, Phandu & Web Speech TTS (`F2`, `F3`)
```
Fitur: F2/F3 — Homescreen, Phandu & TTS
Di apps/web: bangun Homescreen zero-clutter sesuai PRD §3.2 & docs/UI_UX.md: header ringkas
(Live/Offline Data Lama, Mute/Unmute, nav Peta & Profil), karakter Phandu (Rive/Lottie + clickable
cycle), Bubble Chat sinkron Web Speech API (id-ID), Baris 8 Stage + ikon arah, dan Kartu Bencana
Aktif (klik -> speechSynthesis.cancel() + ekspresi + TTS). Target sentuh >= 48px, attribution wajib.
```

### P5 — Interactive Satellite Map & Web Push (`F5`)
```
Fitur: F5 — Satellite Map & Push
Di apps/api & apps/web: GET /api/v1/map/satellite-layers + peta Leaflet (Esri World Imagery &
Reference Hybrid + fallback cached tiles) menampilkan user, gunung + radius stage, episentrum gempa,
dan titik kumpul/TES pilot DIY. Tambahkan Web Push notifikasi darurat yang langsung membuka Popup Darurat.
```

### P6 — Popup Darurat 2 Fase & Dead-Man's Switch (`F6`)
```
Fitur: F6 — Emergency Popup & Dead-Man's Switch
Di apps/api: EvacuationTimerService (v_user 0.75 vs 1.00 m/s, d_keluar, T_evak min 10m & plafon
20/35/45m, Grace Period 5m), cron Dead-Man's Switch di apps/worker via RPC Supabase
process_expired_evacuations() (set UNCONFIRMED_NEED_RESCUE), GET /api/v1/evacuation/active,
POST /api/v1/evacuation/{sessionId}/confirm-safe (cek BOLA,
SAFE_EVACUATED vs SAFE_AT_SHELTER), dan GET /api/v1/volunteer/rescue-feed.
Di apps/web: Popup Darurat Fase 1 & Fase 2 + GPS heartbeat 45 detik. Test semua skenario timer & timeout.
```

### P7 — Popup Layar Selamat (`F7`)
```
Fitur: F7 — Safe Confirmation Screen
Di apps/api & apps/web: GET /api/v1/stats/safe-count?regency=... dan Popup Layar Selamat dengan 3
elemen fokus: Phandu (Completed/Relieved) + saran pasca-evakuasi, 1-tap tombol WhatsApp/SMS
ke emergency_contact_phone, dan statistik realtime korban selamat lokal.
```

### P8 — PWA Offline & Mode `[SIMULASI DEMO]` (`F8`, `F9`)
```
Fitur: F8/F9 — PWA & Simulasi Demo
Di apps/web & apps/api: Service Worker + manifest.webmanifest untuk offline cache, serta tombol/endpoint
[SIMULASI DEMO] untuk memicu Merapi Level IV Awas + timer dipercepat (15s + 10s grace period) yang
terisolasi dari data produksi dan berlabel [SIMULASI DEMO].
```

### P9 — Audit Keamanan & Finalisasi
```
Jalankan gitleaks, pnpm audit, ESLint, tsc --noEmit, dan Vitest (`apps/api` + `apps/worker`).
Lengkapi docs/DEPENDENCIES.md, docs/AI_USAGE.md, docs/SECURITY_AUDIT.md, dan README.md.
```

---

## 4. Definition of Done

- [ ] Acceptance criteria fitur di `docs/FEATURES.md` terpenuhi.
- [ ] Test baru/terupdate lulus tanpa melemahkan test yang ada.
- [ ] Lint, typecheck, & test frontend dan backend lulus.
- [ ] Checklist `AGENTS.md` §11 terpenuhi.
- [ ] Dependensi & aset baru tercatat di `docs/DEPENDENCIES.md` / `docs/ASSETS.md`.
