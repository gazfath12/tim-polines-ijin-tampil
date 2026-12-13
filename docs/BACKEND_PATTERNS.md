# BACKEND_PATTERNS.md — Express.js + Cloudflare Worker + Supabase (Pola PHANDU)

Dokumen ini menjadi panduan standar implementasi backend 3-komponen PHANDU (`apps/api`, `apps/worker`,
dan Supabase `phandu-db`) sesuai `PRD.md` v2.0 dan spesifikasi backend v2.1.

---

## 1. Pembagian 3 Komponen Backend

| Komponen | Lokasi | Peran |
|---|---|---|
| **Express.js Core API (`phandu-api`)** | `apps/api` | Auth (7 field, AES-256-GCM NIK, bcrypt, JWT 30 hari), `/homescreen`, `/locations/heartbeat`, `/evacuation/*`, `/stats/safe-count`, `/volunteer/rescue-feed`, `/demo/trigger-disaster`, `/demo/reset`. |
| **Cloudflare Worker (`phandu-worker`)** | `apps/worker` | Cron `* * * * *`: login MAGMA maks 1x/jam (token dipakai ulang sampai mendekati `expired_at`, bukan re-login tiap jam), polling MAGMA terpusat (1.440 req/hari < 5.000/hari), pemetaan 8 Stage, TTS + fallback deterministik, dan sweep Dead-Man's Switch via RPC `process_expired_evacuations()`. |
| **Supabase (`phandu-db`)** | Managed PostgreSQL + PostGIS | Penyimpanan `users`, `user_locations`, `disaster_events`, `evacuation_sessions`, `mitigation_guides`, `evacuation_shelters`, `api_sync_logs`, plus RPC atomik `check_user_hazard_zones()` & `process_expired_evacuations()`. |

---

## 2. Pola Geospasial PostGIS (Supabase RPC)

Gunakan fungsi RPC `check_user_hazard_zones(p_lon, p_lat)` dari Express.js saat `POST /api/v1/locations/heartbeat`
untuk mengevaluasi jarak fisik (`ST_DWithin`) dan irisan poligon KRB/pesisir **tanpa dibatasi batas kabupaten**:

```sql
SELECT * FROM check_user_hazard_zones(:lng, :lat);
```

- Penentu utama zona bahaya adalah `distance_meters` / `in_polygon`.
- `regency_name` hanya dipakai sebagai filter sekunder (*banner* kewaspadaan regional).
- RPC memakai `coalesce(disaster_events.epicentre_or_peak, volcanoes.location)` karena
  payload live `volcano/list/status-date` tidak membawa koordinat; worker juga mengisi
  koordinat dari tabel `volcanoes` saat sync.
- Payload live `volcano/list/status-date` berbentuk grouped per level:
  `{ url, latest: [{ level, status, jumlah, daftar_gunungapi: [{ name, date }] }] }`.
  Worker menormalkan `daftar_gunungapi[].name` lalu mencari `ga_code`/koordinat/wilayah di tabel
  `volcanoes`. Tabel ini wajib terisi (jalankan `scripts/inject-volcanoes.sh`) sebelum sync live;
  bila kosong, sync gagal cepat alih-alih menulis event tanpa koordinat.
- Baris gempa bumi dibatasi `synced_at >= now() - interval '24 hours'` agar analisis lama
  tidak memicu popup; gunung api tetap tampil karena level adalah state persisten.


---

## 3. Enkripsi NIK AES-256-GCM & Validasi Registrasi (`apps/api`)

- `nik` (16 digit):
  - `nik_hash = SHA256(nik + NIK_HASH_PEPPER)` untuk cek keunikan tanpa membuka plaintext.
  - `nik_encrypted = AES-256-GCM(nik, NIK_ENCRYPTION_KEY)`.
  - Hanya didekripsi secara terbatas pada `/api/v1/volunteer/rescue-feed` untuk warga `UNCONFIRMED_NEED_RESCUE`.
- `emergency_contact_phone` wajib berbeda dengan `phone_number`.
- `password` di-hash dengan `bcrypt`; `consent_accepted` wajib `true`.
- **Anti-BOLA/IDOR:** Pada `POST /api/v1/evacuation/:sessionId/confirm-safe`, wajib verifikasi `session.user_id === req.user.id`.

---

## 4. Kepatuhan MAGMA API & Cloudflare Worker (`apps/worker`)

- **Token Cache (Cloudflare KV `MAGMA_CACHE`):** Token MAGMA berlaku selama langganan `app_id` (`expired_at`/`days_remaining`), sedangkan batas **1 login/jam** hanya untuk percobaan login. Simpan token di KV untuk masa berlakunya (dikurangi *safety margin* 24 jam, di-clamp maks 30 hari) dan pakai ulang; `magma:login_guard` (TTL 1 jam) hanya diperiksa saat token tidak ada/kedaluwarsa. Jangan re-login tiap jam.
- **Rate Limit & Error Handling:**
  - Polling 1 menit (1.440 siklus/hari, aman di bawah batas 60 req/menit & 5.000 req/hari).
  - `401`/`403`: catat `ERROR` di `api_sync_logs`, tandai data `stale`, **jangan retry dalam loop**.
  - `429`: hormati `Retry-After` dan catat `RATE_LIMITED` di `api_sync_logs`.
- **Mode Mock (`MAGMA_MODE=mock`):** Baca contoh respons dari fixture agar pengembangan lokal tidak memakai kuota tim.

---

## 5. Timer Evakuasi & Dead-Man's Switch

- **Rumus Fase 1 ($T_{\text{evak}}$) di `apps/api`:**
  - $v_{\text{user}} = 0{,}75\text{ m/s}$ (umur `<12` atau `>=60`), $1{,}00\text{ m/s}$ (dewasa `12..59`).
  - $d_{\text{keluar}} = \max(0, R_{\text{bahaya}} - d_{\text{user}})$.
  - $T_{\text{evak}} = \min(T_{\text{plafon}}, \max(600, \lceil d_{\text{keluar}} / v_{\text{user}} \rceil))$ dengan plafon `1200s` (Tsunami & Awas `<7 km`), `2100s` (Awas `7–20 km`), `2700s` (Siaga KRB III).
  - `grace_expires_at = timer_expires_at + 300s` (5 menit).
- **Dead-Man's Switch Sweep di `apps/worker`:**
  - Berjalan tiap menit di blok `try/catch` terpisah dari sync MAGMA.
  - Memanggil RPC `process_expired_evacuations()` (`FOR UPDATE SKIP LOCKED`) untuk mengubah sesi `PENDING` yang melewati `grace_expires_at` menjadi **`UNCONFIRMED_NEED_RESCUE`** (`volunteer_dispatched = true`).
- **Mode Demo F9:** Event `is_demo=true` ber-ID `DEMO-*` memakai timer `15s` + grace `10s`. `POST /api/v1/demo/trigger-disaster` membuat/mengulang sesi demo pengguna; `POST /api/v1/demo/reset` menghapus event & sesi demo. Heartbeat memakai `findLatestSessionForEvent()` agar sesi demo yang sudah `SAFE_*` tidak dibuka ulang.
