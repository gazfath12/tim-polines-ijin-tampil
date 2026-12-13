# DEPENDENCIES.md — Komponen Perangkat Lunak (PRD v2.0)

Wajib diperbarui setiap menambah dependensi. Semua komponen runtime wajib open source (lihat `docs/PANITIA_QA.md`).
Verifikasi lisensi & isi versi persis dari lockfile (`pnpm-lock.yaml`) sebelum pengumpulan.

## Frontend (`apps/web`)

| Nama | Versi | Dipakai di | Sumber | Lisensi |
|---|---|---|---|---|
| next | 16.5.1 | apps/web | https://github.com/vercel/next.js | MIT |
| react, react-dom | 19.3.1 | apps/web | https://github.com/facebook/react | MIT |
| tailwindcss / @tailwindcss/turbopack | 4.3.3 | apps/web | https://github.com/tailwindlabs/tailwindcss | MIT |
| zod | 4.6.7 | apps/web | https://github.com/colinhacks/zod | MIT |
| leaflet | TODO (belum ditambahkan) | apps/web | https://github.com/Leaflet/Leaflet | BSD-2-Clause |
| lottie-web / @rive-app/react-canvas | TODO (belum ditambahkan) | apps/web | https://github.com/airbnb/lottie-web / https://github.com/rive-app/rive-react | MIT |

## Backend (`apps/api`) — Express.js Core API

| Nama | Versi | Sumber | Lisensi |
|---|---|---|---|
| express | 5.3.0 | https://github.com/expressjs/express | MIT |
| zod | 4.6.7 | https://github.com/colinhacks/zod | MIT |
| bcryptjs (implementasi bcrypt murni JS, cost ≥ 12) | 3.0.3 | https://github.com/dcodeIO/bcrypt.js | MIT |
| jsonwebtoken | 9.0.3 | https://github.com/auth0/node-jsonwebtoken | MIT |
| @supabase/supabase-js | 2.120.0 | https://github.com/supabase/supabase-js | Apache-2.0 |
| helmet | 9.0.0 | https://github.com/helmetjs/helmet | MIT |
| express-rate-limit | 8.7.6 | https://github.com/express-rate-limit/express-rate-limit | MIT |
| cors | 2.8.6 | https://github.com/expressjs/cors | MIT |
| dotenv | 18.0.10 | https://github.com/motdotla/dotenv | BSD-2-Clause |
| pino / pino-http | 10.4.0 / 11.0.0 | https://github.com/pinojs/pino | MIT |
| web-push | 4.0.0 | https://github.com/web-push-libs/web-push | MIT |

## Edge (`apps/worker`) — Cloudflare Worker

| Nama | Versi | Sumber | Lisensi |
|---|---|---|---|
| @supabase/supabase-js | 2.120.0 | https://github.com/supabase/supabase-js | Apache-2.0 |
| wrangler (dev) | 4.173.1 | https://github.com/cloudflare/workers-sdk | MIT |
| @cloudflare/workers-types (dev) | 5.20261210.1 | https://github.com/cloudflare/workers-types | MIT |

## Infrastruktur

| Nama | Versi | Dipakai di | Sumber | Lisensi |
|---|---|---|---|---|
| PostgreSQL | 16+ | database | https://www.postgresql.org | PostgreSQL License |
| PostGIS | 3.4+ | database | https://postgis.net | GPL-2.0 |
| Supabase (Postgres + PostGIS + RPC + Supavisor) | cloud / CLI | database & API | https://github.com/supabase/supabase | Apache-2.0 |
| MAGMA OPEN API v2 | v2 | apps/worker | https://vsi.esdm.go.id | Ketentuan PVMBG |

> **Redis/Valkey tidak dipakai pada runtime saat ini.** Dead-Man's Switch dijalankan oleh cron
> `apps/worker` yang memanggil RPC Supabase `process_expired_evacuations()` (ADR-011).

## Development / Tooling

| Nama | Versi | Dipakai di | Sumber | Lisensi |
|---|---|---|---|---|
| typescript | 5.9.3 | apps/api, apps/worker | https://github.com/microsoft/TypeScript | Apache-2.0 |
| tsx | 4.23.16 | apps/api | https://github.com/privatenumber/tsx | MIT |
| vitest | 5.1.2 | apps/api, apps/worker | https://github.com/vitest-dev/vitest | MIT |
| supertest | 7.3.2 | apps/api | https://github.com/ladjs/supertest | MIT |
| eslint / @eslint/js / typescript-eslint | 9.39.5 / 9.39.5 / 8.75.0 | apps/api | https://eslint.org / https://typescript-eslint.io | MIT |
| supabase (CLI) | 3.6.0 | migrasi & verifikasi DB | https://github.com/supabase/cli | MIT |
| gitleaks | TODO | CI/lokal | https://github.com/gitleaks/gitleaks | MIT |

## API Browser & Layanan Tile (Tanpa Paket Berbayar)

- Web Speech API (`window.speechSynthesis` `id-ID`) — bawaan browser.
- Geolocation API & Vibration API — bawaan browser.
- Esri World Imagery & Reference Hybrid Tiles (dengan atribusi Esri) + fallback cached tiles lokal.

## Catatan

- Tidak ada layanan runtime proprietary (Firebase/FCM, Google Maps, n8n, API LLM proprietary berbayar).
- Perbarui tabel ini di commit yang sama saat menambah dependensi baru.
