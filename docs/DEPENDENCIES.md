# DEPENDENCIES.md — Komponen Perangkat Lunak (PRD v2.0)

Wajib diperbarui setiap menambah dependensi. Semua komponen runtime wajib open source (lihat `docs/PANITIA_QA.md`).
Verifikasi lisensi & isi versi persis dari lockfile (`pnpm-lock.yaml` & `composer.lock`) sebelum pengumpulan.

## Frontend (`apps/web`)

| Nama | Versi | Dipakai di | Sumber | Lisensi |
|---|---|---|---|---|
| next | TODO | apps/web | https://github.com/vercel/next.js | MIT |
| react, react-dom | TODO | apps/web | https://github.com/facebook/react | MIT |
| tailwindcss | TODO | apps/web | https://github.com/tailwindlabs/tailwindcss | MIT |
| leaflet | TODO | apps/web | https://github.com/Leaflet/Leaflet | BSD-2-Clause |
| lottie-web / @rive-app/react-canvas | TODO | apps/web | https://github.com/airbnb/lottie-web / https://github.com/rive-app/rive-react | MIT |
| zod | TODO | apps/web | https://github.com/colinhacks/zod | MIT |

## Backend (`apps/api`) & Infrastruktur

| Nama | Versi | Dipakai di | Sumber | Lisensi |
|---|---|---|---|---|
| laravel/framework (v12) | TODO | apps/api | https://github.com/laravel/framework | MIT |
| predis/predis (atau phpredis) | TODO | apps/api | https://github.com/predis/predis | MIT |
| laravel/sanctum (opsional auth token) | TODO | apps/api | https://github.com/laravel/sanctum | MIT |
| minishlink/web-push | TODO | apps/api | https://github.com/web-push-libs/web-push-php | MIT |
| PostgreSQL | 16+ | database | https://www.postgresql.org | PostgreSQL License |
| PostGIS | 3.4+ | database | https://postgis.net | GPL-2.0 |
| Redis / Valkey | 7+ | cache & queue | https://valkey.io / https://redis.io | BSD-3-Clause |
| MAGMA OPEN API v2 | v2 | apps/api | https://vsi.esdm.go.id | Ketentuan PVMBG |

## Development / Tooling

| Nama | Versi | Dipakai di | Sumber | Lisensi |
|---|---|---|---|---|
| typescript | TODO | apps/web | https://github.com/microsoft/TypeScript | Apache-2.0 |
| vitest | TODO | apps/web | https://github.com/vitest-dev/vitest | MIT |
| eslint, prettier | TODO | apps/web | https://eslint.org / https://prettier.io | MIT |
| laravel/pint | TODO | apps/api | https://github.com/laravel/pint | MIT |
| pestphp/pest (atau phpunit) | TODO | apps/api | https://pestphp.com | MIT |
| gitleaks | TODO | CI/lokal | https://github.com/gitleaks/gitleaks | MIT |

## API Browser & Layanan Tile (Tanpa Paket Berbayar)

- Web Speech API (`window.speechSynthesis` `id-ID`) — bawaan browser.
- Geolocation API & Vibration API — bawaan browser.
- Esri World Imagery & Reference Hybrid Tiles (dengan atribusi Esri) + fallback cached tiles lokal.

## Catatan

- Tidak ada layanan runtime proprietary (Firebase/FCM, Google Maps, n8n, API LLM proprietary berbayar).
- Perbarui tabel ini di commit yang sama saat menambah dependensi baru.
