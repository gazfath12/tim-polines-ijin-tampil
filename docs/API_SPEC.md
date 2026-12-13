# API_SPEC.md — Kontrak REST API PHANDU (`/api/v1/*`)

Dokumen ini menjabarkan kontrak **Request & Response JSON** antara Frontend (`apps/web` — Next.js PWA) dan Backend (`apps/api` — Express.js + Supabase PostGIS) berdasarkan `PRD.md` §6, `docs/BACKEND_PATTERNS.md`, dan `docs/fitur-tambahan.md`.

---

## 1. Konvensi Umum

- **Base URL:**
  - Lokal: `http://localhost:4000/api/v1`
  - Production: `https://<api-domain>/api/v1`
- **Headers Wajib (Endpoint Terproteksi):**
  ```http
  Authorization: Bearer <jwt_token_30_hari>
  Content-Type: application/json
  ```
- **Format Error Standar:**
  ```json
  {
    "error": "Pesan kesalahan yang aman ditampilkan ke pengguna",
    "code": "VALIDATION_ERROR",
    "details": []
  }
  ```
  Kode HTTP utama: `400` (validasi), `401` (token tidak valid/kedaluwarsa), `403` (BOLA/akses ditolak), `404` (tidak ditemukan), `429` (rate limit), `503` (upstream MAGMA bermasalah / data `is_stale: true`).

---

## 2. Autentikasi (`/api/v1/auth/*`)

### `POST /api/v1/auth/register`
Registrasi warga baru (7 field utama + persetujuan privasi). Backend wajib mengenkripsi `nik` (`AES-256-GCM`), menyimpan `nik_hash` (`SHA-256`), meng-hash `password` (`bcrypt` cost >= 12), dan menolak jika `emergency_contact_phone === phone_number`.

**Request Body:**
```json
{
  "full_name": "Budi Santoso",
  "nik": "3404123456789012",
  "gender": "L",
  "birth_date": "1995-05-12",
  "phone_number": "081234567890",
  "emergency_contact_phone": "081398765432",
  "password": "Minimal8Karakter!",
  "privacy_consent": true
}
```

**Response `201 Created`:**
```json
{
  "token": "<jwt_30_days>",
  "user": {
    "id": "uuid",
    "full_name": "Budi Santoso",
    "phone_number": "081234567890",
    "gender": "L",
    "emergency_contact_phone": "081398765432"
  }
}
```

### `POST /api/v1/auth/login`
**Request Body:**
```json
{
  "phone_number": "081234567890",
  "password": "Minimal8Karakter!"
}
```

**Response `200 OK`:**
```json
{
  "token": "<jwt_30_days>",
  "user": {
    "id": "uuid",
    "full_name": "Budi Santoso",
    "phone_number": "081234567890",
    "emergency_contact_phone": "081398765432"
  }
}
```

### `POST /api/v1/auth/forgot-password`
**Request Body:**
```json
{
  "phone_number": "081234567890",
  "otp_code": "123456",
  "new_password": "PasswordBaru123!"
}
```
*(Catatan: kirim `phone_number` saja untuk meminta kode pemulihan; sertakan `otp_code` & `new_password` untuk reset).*

**Response `200 OK`:**
```json
{
  "message": "Instruksi pemulihan / pembaruan kata sandi diproses."
}
```

---

## 3. Beranda Siaga & TTS

### `GET /api/v1/homescreen`
*(Auth: Opsional / Bearer Token untuk penandaan daerah pengguna)*  
Mengembalikan state karakter Phandu, status kesegaran data (`is_stale`), daftar bencana gunung api & gempa terbaru lengkap dengan koordinat (`docs/fitur-tambahan.md`).

**Response `200 OK`:**
```json
{
  "is_stale": false,
  "last_synced_at": "2026-12-13T07:30:00.000Z",
  "attribution": "Sumber: MAGMA Indonesia, PVMBG. PHANDU bukan kanal peringatan resmi PVMBG.",
  "phandu": {
    "expression": "informing",
    "stage_code": "STAGE_6",
    "bubble_text": "Halo! Di daerahmu, Gunung Contoh C, status gunung api SIAGA ↑ naik dari Waspada. Ikuti arahan petugas."
  },
  "volcanoes": [
    {
      "id": "uuid",
      "title": "Gunung Contoh C",
      "region": "DI Yogyakarta - Sleman",
      "stage_code": "STAGE_6",
      "status_label": "Gunung api Siaga, naik dari Waspada",
      "hazard_radius_km": 5.0,
      "coordinates": {
        "latitude": -7.5407,
        "longitude": 110.4457
      },
      "official_published_at": "2026-12-13T10:30:00.000Z",
      "simplified_tts_script": "Gunung Contoh C berstatus Siaga, naik dari Waspada. Ikuti arahan petugas."
    }
  ],
  "earthquakes": [
    {
      "id": "uuid",
      "title": "Pesisir Contoh A",
      "region": "DI Yogyakarta - Bantul",
      "stage_code": "STAGE_2",
      "status_label": "Gempa bumi berpotensi tsunami",
      "magnitude": 6.8,
      "depth_km": 10,
      "hazard_radius_km": 50.0,
      "coordinates": {
        "latitude": -8.03,
        "longitude": 110.61
      },
      "official_published_at": "2026-12-13T05:41:00.000Z",
      "simplified_tts_script": "Gempa bumi berpotensi tsunami di Pesisir Contoh A. Segera menjauh dari pantai menuju tempat tinggi."
    }
  ]
}
```

### `GET /api/v1/disasters/:id/tts`
Mengambil skrip TTS Bahasa Indonesia (`id-ID`) untuk event tertentu saat kartu bencana diklik.

**Response `200 OK`:**
```json
{
  "id": "uuid",
  "stage_code": "STAGE_6",
  "tts_script": "Gunung Contoh C berstatus Siaga, naik dari Waspada. Ikuti arahan petugas.",
  "source": "MAGMA Indonesia, PVMBG"
}
```

---

## 4. Lokasi GPS Heartbeat & Peta Satelit

### `POST /api/v1/locations/heartbeat`
*(Auth: Wajib Bearer Token)*  
Dipanggil frontend setiap **45 detik** (atau saat izin lokasi diberikan). Backend menjalankan RPC PostGIS `check_user_hazard_zones(p_lon, p_lat)`.

**Request Body:**
```json
{
  "latitude": -7.5912,
  "longitude": 110.4321,
  "accuracy_meters": 18
}
```

**Response `200 OK`:**
```json
{
  "recorded_at": "2026-12-13T08:00:00.000Z",
  "in_hazard_zone": true,
  "active_session": {
    "session_id": "uuid",
    "phase": "PHASE_1_EVAC",
    "safety_status": "PENDING",
    "stage_code": "STAGE_8",
    "timer_expires_at": "2026-12-13T08:20:00.000Z",
    "grace_expires_at": "2026-12-13T08:25:00.000Z"
  }
}
```
*(Jika pengguna berada di luar zona bahaya: `"in_hazard_zone": false, "active_session": null`).*

### `GET /api/v1/map/satellite-layers`
Query opsional: `?event_id=<uuid>&lat=<number>&lng=<number>`

**Response `200 OK`:**
```json
{
  "attribution": "MAGMA Indonesia, PVMBG · Esri World Imagery",
  "events": [
    {
      "id": "uuid",
      "title": "Gunung Merapi",
      "stage_code": "STAGE_6",
      "hazard_radius_km": 7.0,
      "coordinates": {
        "latitude": -7.5407,
        "longitude": 110.4457
      }
    }
  ],
  "shelters": [
    {
      "id": "uuid",
      "name": "Barak Pengungsian Pakem",
      "type": "BARAK",
      "coordinates": {
        "latitude": -7.665,
        "longitude": 110.418
      },
      "distance_km": 2.3
    }
  ]
}
```

---

## 5. Popup Darurat, Layar Selamat, Statistik & Demo

### `GET /api/v1/evacuation/active`
*(Auth: Wajib Bearer Token)*

**Response `200 OK`:**
```json
{
  "session": {
    "id": "uuid",
    "disaster_title": "Gunung Merapi AWAS (Level IV) ↑!",
    "stage_code": "STAGE_8",
    "phase": "PHASE_1_EVAC",
    "safety_status": "PENDING",
    "assigned_timer_seconds": 1200,
    "timer_expires_at": "2026-12-13T08:20:00.000Z",
    "grace_expires_at": "2026-12-13T08:25:00.000Z",
    "nearest_shelter": {
      "name": "Barak Pengungsian Pakem",
      "distance_km": 2.3
    },
    "guide_steps": [
      "Kenakan masker dan pelindung mata untuk menghindari abu vulkanik.",
      "Jauhi lembah sungai yang berhulu di puncak gunung api.",
      "Menuju Barak Pengungsian / Titik Kumpul Aman terdekat."
    ]
  }
}
```

### `POST /api/v1/evacuation/:sessionId/confirm-safe`
*(Auth: Wajib Bearer Token; backend wajib cek `session.user_id === req.user.id` untuk cegah BOLA/IDOR)*

**Request Body:**
```json
{
  "at_shelter": true,
  "latitude": -7.665,
  "longitude": 110.418
}
```

**Response `200 OK`:**
```json
{
  "session_id": "uuid",
  "safety_status": "SAFE_AT_SHELTER",
  "confirmed_safe_at": "2026-12-13T08:12:00.000Z",
  "regency": "Kabupaten Sleman",
  "safe_count_in_regency": 1248,
  "emergency_contact_phone": "6281398765432",
  "share_message": "[PHANDU — KONFIRMASI SELAMAT] Halo, saya mengonfirmasi saat ini dalam kondisi AMAN."
}
```

### `GET /api/v1/stats/safe-count?regency=Kabupaten%20Sleman`
**Response `200 OK`:**
```json
{
  "regency": "Kabupaten Sleman",
  "safe_count": 1248,
  "updated_at": "2026-12-13T08:12:00.000Z"
}
```

### `GET /api/v1/volunteer/rescue-feed`
*(Protected Role/Demo Endpoint — hanya otoritas/relawan)*  
Mengembalikan daftar warga dengan status `UNCONFIRMED_NEED_RESCUE` (ditampilkan ke warga sebagai **"Perlu Diselamatkan"**) dan `SAFE_AT_SHELTER` beserta lokasi terakhir.

### `POST /api/v1/demo/trigger-disaster`
*(Auth: Wajib Bearer Token — terisolasi dari data produksi MAGMA)*  
Memicu sesi `[SIMULASI DEMO]` (Merapi Level IV Awas dengan timer dipercepat: `15s` Fase 1 + `10s` Grace Period).
