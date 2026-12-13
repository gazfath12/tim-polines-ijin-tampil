# ARCHITECTURE.md — Struktur & Batas Modul PHANDU (3-Component Backend)

Rujukan: `PRD.md` v2.0, `AGENTS.md` §2, dan `docs/BACKEND_PATTERNS.md`.

---

## 1. Topologi Sistem

```
PWA (apps/web: Next.js App Router + Tailwind + Leaflet + TTS + SW)
   │  HTTPS REST (/api/v1/*, JWT 30 hari) + 45s GPS Heartbeat
   ▼
Express.js Core API (apps/api: phandu-api) ──► Supabase (phandu-db: PostgreSQL + PostGIS + RPC)
                                                       ▲
Cloudflare Worker (apps/worker: phandu-worker, Cron 1m) ┘
   ├──► MAGMA Open API v2 (vsi.esdm.go.id) + KV Token Cache (maks 1 login/jam)
   └──► Optional AI Simplifier (fallback Template Kalimat Deterministik)
```

- **Hanya `apps/worker` (Cloudflare Worker)** yang menghubungi `vsi.esdm.go.id` (termasuk Geospatial & CAP).
- `apps/web` hanya memanggil `apps/api` (`/api/v1/*`).

---

## 2. Struktur Folder Target

```
tim-polines-ijin-tampil/
├── AGENTS.md                       # Aturan wajib agen AI (sumber kebenaran)
├── PRD.md                          # PRD & Spesifikasi Teknis v2.0
├── .env.example                    # Template env (web, api, worker)
├── apps/
│   ├── web/                        # Next.js (App Router) + TypeScript strict + Tailwind
│   ├── api/                        # Express.js Core API (Node.js + TypeScript)
│   │   └── src/
│   │       ├── config/             # env.ts (zod), supabase.ts
│   │       ├── middlewares/        # auth, rateLimit, errorHandler
│   │       ├── modules/            # auth, homescreen, disasters, locations, evacuation, map, volunteer
│   │       └── utils/              # crypto.ts (AES-256-GCM), evacuationMath.ts
│   └── worker/                     # Cloudflare Worker (Cron */1 * * * * + KV MAGMA_CACHE)
│       ├── src/                    # scheduled(), magmaClient, stageMapper, ttsScript, deadManSweep
│       └── wrangler.toml
├── docs/                           # Dokumentasi arsitektur, backend, UI/UX, audit
├── scripts/                        # magma-login.sh
└── references/                     # MAGMA_API_Summary.md & arsip PRD v1.0
```

---

## 3. Batas Modul

| Modul | Boleh | Dilarang |
|---|---|---|
| `apps/web` | Render 5 layar inti, TTS `id-ID`, Leaflet satelit, 45s GPS heartbeat ke `/api/v1/*` | Menghubungi `vsi.esdm.go.id`, menyimpan `MAGMA_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` |
| `apps/api` | Auth, AES-256-GCM NIK, `ST_DWithin` via Supabase RPC, hitung $T_{\text{evak}}$, anti-BOLA | Memanggil MAGMA langsung, melabeli user "Meninggal/Tidak Selamat", logging PII/token |
| `apps/worker` | Cron 1m: token cache KV (1x/jam), sync MAGMA, 8-Stage mapper, RPC `process_expired_evacuations()` | Mengubah angka magnitudo/koordinat/level resmi MAGMA |
| `Supabase` | PostgreSQL + PostGIS, Supavisor pooler, RPC atomik (`FOR UPDATE SKIP LOCKED`), RLS | Mengekspos Service Role Key ke `apps/web` |
