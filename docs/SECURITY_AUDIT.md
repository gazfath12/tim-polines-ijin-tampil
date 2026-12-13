# SECURITY_AUDIT.md — Template Audit Keamanan (PRD v2.0)

Jalankan sebelum submission. Simpan hasil `pnpm audit` dan `gitleaks` di sini.

## 1. Ringkasan

| Item | Hasil | Tanggal | Pelaksana |
|---|---|---|---|
| `pnpm audit` (`apps/web`) | TODO | TODO | TODO |
| `pnpm audit` (`apps/api`, `apps/worker`) | TODO | TODO | TODO |
| `gitleaks detect` | TODO | TODO | TODO |
| Review header keamanan & CORS | TODO | TODO | TODO |
| Review enkripsi PII & BOLA/IDOR | TODO | TODO | TODO |

## 2. Secret & Kredensial

- [ ] Tidak ada `MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, `MAGMA_TOKEN`, `APP_KEY`, atau `NIK_ENCRYPTION_KEY` di kode, fixture, commit, atau log.
- [ ] `.env.example` hanya berisi placeholder; `.env`/`.env.*` ter-ignore di `.gitignore`.
- [ ] URL login MAGMA (yang membawa `secret_key` di query string) tidak pernah tercatat di log maupun dipanggil dari browser.
- [ ] Bearer token MAGMA disimpan di Cloudflare KV `MAGMA_CACHE`/env worker dan dipakai ulang (maks 1 login sukses/jam).

## 3. Perlindungan Data Warga (UU PDP & OWASP)

- [ ] `nik` (16 digit) dienkripsi **AES-256** (`nik_encrypted`) di PostgreSQL + `nik_hash` (SHA-256) untuk indeks keunikan.
- [ ] `password` di-hash dengan **bcrypt** (cost ≥ 12).
- [ ] Registrasi memvalidasi `emergency_contact_phone !== phone_number` dan mencentang persetujuan privasi eksplisit.
- [ ] Endpoint sesi evakuasi (`POST /api/v1/evacuation/{sessionId}/confirm-safe`) memverifikasi kepemilikan user (`user_id === auth()->id()`, anti-BOLA/IDOR).
- [ ] Endpoint relawan (`GET /api/v1/volunteer/rescue-feed`) terlindungi autentikasi/role dan tidak terbuka ke publik tanpa izin.
- [ ] Log server tidak pernah mencetak NIK mentah, password, token sesi, atau koordinat sensitif pengguna tanpa kebutuhan triase resmi.

## 4. Batas Jaringan & Injeksi

- [ ] Hanya `apps/worker` (Cloudflare Worker) yang memanggil `vsi.esdm.go.id` (termasuk Geospatial & CAP).
- [ ] CORS hanya mengizinkan `FRONTEND_URL`; header `CSP`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` aktif.
- [ ] Seluruh query PostgreSQL & PostGIS (`ST_DWithin`) memakai parameterized binding — tanpa interpolasi string SQL.
- [ ] Input divalidasi ketat (`zod` di `apps/api` & `apps/web`); tidak ada `dangerouslySetInnerHTML` tanpa sanitasi pada konten HTML MAGMA.

## 5. Ketahanan MAGMA & Dead-Man's Switch

- [ ] Centralized polling ≥ 15–30 detik (tidak `< 3 detik`), menghormati kuota 60/menit dan 5.000/hari.
- [ ] `401`/`403` → `auth_error` + status `stale`, tanpa retry/login loop; `429` → hormati `Retry-After`.
- [ ] Cron `apps/worker` memanggil RPC Supabase `process_expired_evacuations()` sehingga sesi `PENDING` menjadi `UNCONFIRMED_NEED_RESCUE` tepat setelah `grace_expires_at`, meski tab browser ditutup.
- [ ] Mode simulasi (`[SIMULASI DEMO]`) terisolasi dan tidak menimpa data resmi MAGMA.

## 6. Temuan & Tindakan

| # | Temuan | Tingkat | Tindakan | Status |
|---|---|---|---|---|
| 1 | TODO | TODO | TODO | TODO |
