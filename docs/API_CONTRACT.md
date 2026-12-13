# API_CONTRACT.md — Kontrak Backend PHANDU (`apps/api`)

Dokumen ini adalah **kontrak aktual** untuk REST API PHANDU, diturunkan langsung dari implementasi
`apps/api` (Express 5 + TypeScript). Jika dokumen ini berbeda dengan `PRD.md`, **implementasi dan
dokumen ini adalah acuan integrasi frontend saat ini**; perbedaan dicatat di §9.

- **Base URL lokal:** `http://localhost:4000`
- **Base path:** `/api/v1`
- **Health:** `GET /health` (tanpa prefix `/api/v1`)
- **Auth:** JWT Bearer, masa berlaku default 30 hari
- **Format:** JSON (`Content-Type: application/json`)
- **Sumber kebenaran aturan:** `AGENTS.md` → `PRD.md` → `docs/*`

---

## 1. Konvensi Umum

### 1.1 Header

```
Authorization: Bearer <jwt>
Content-Type: application/json
```

- Endpoint bertanda **Auth** wajib Bearer token.
- Endpoint bertanda **Role: volunteer** wajib token dengan `role=volunteer`.

### 1.2 Penamaan field

| Area | Konvensi | Contoh |
|---|---|---|
| Request body | `camelCase` | `phoneNumber`, `emergencyContactPhone` |
| Response auth | `camelCase` | `fullName`, `expiresIn` |
| Response bencana / homescreen / map / TTS | `snake_case` | `stage_code`, `hazard_radius_km`, `is_demo` |
| Response evakuasi / heartbeat / rescue feed | `camelCase` | `sessionId`, `assignedTimerSeconds`, `isDemo` |
| Response statistik | `snake_case` | `safe_count`, `updated_at` |

Catatan: campuran ini adalah kondisi aktual, bukan ideal. Frontend harus mengikuti tabel di atas.

### 1.3 Format error

Semua error memakai bentuk:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Pesan manusiawi"
  }
}
```

Validasi (`zod`) menambahkan `issues`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request payload",
    "issues": [{ "path": "nik", "message": "NIK wajib 16 digit angka" }]
  }
}
```

Kode error umum:

| HTTP | Code | Arti |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Body/query/param tidak valid |
| 400 | `VERIFICATION_FAILED` | Data verifikasi reset password tidak cocok |
| 400 | `EMERGENCY_CONTACT_SAME_AS_PHONE` | Kontak darurat sama dengan nomor telepon |
| 401 | `UNAUTHORIZED` | Token hilang/tidak valid/kedaluwarsa |
| 401 | `INVALID_CREDENTIALS` | Nomor telepon atau password salah |
| 403 | `FORBIDDEN` | Role tidak sesuai |
| 404 | `NOT_FOUND` | Route tidak ada |
| 404 | `USER_NOT_FOUND` | User tidak ditemukan |
| 404 | `EVENT_NOT_FOUND` | Bencana tidak ditemukan |
| 404 | `TTS_NOT_AVAILABLE` | Skrip TTS belum tersedia |
| 404 | `SESSION_NOT_FOUND` | Sesi evakuasi tidak ditemukan / bukan milik user |
| 409 | `PHONE_TAKEN` | Nomor telepon sudah terdaftar |
| 409 | `NIK_TAKEN` | NIK sudah terdaftar |
| 409 | `SESSION_ALREADY_RESOLVED` | Sesi sudah diselesaikan |
| 429 | `RATE_LIMITED` | Melebihi batas request |
| 500 | `INTERNAL_ERROR` | Kesalahan server |
| 500 | `DEMO_SESSION_FAILED` | Sesi demo gagal dibuat |
| 503 | `GEOFENCE_UNAVAILABLE` | RPC zona bahaya gagal |

### 1.4 Rate limit

| Scope | Limit |
|---|---|
| `/api/v1/*` | 120 request/menit per IP |
| `/api/v1/auth/*` | 10 request/menit per IP |

Header respons: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.

### 1.5 CORS

Hanya origin `FRONTEND_URL` yang diizinkan. Method: `GET`, `POST`, `PATCH`, `OPTIONS`.
Header: `Content-Type`, `Authorization`.

---

## 2. Auth

### 2.1 `POST /api/v1/auth/register`

**Auth:** tidak perlu · **Status sukses:** `201`

Request:

```json
{
  "fullName": "Siti Aminah",
  "nik": "3201234567890001",
  "gender": "P",
  "birthDate": "1990-01-01",
  "phoneNumber": "+6281234567890",
  "emergencyContactPhone": "+6281234567891",
  "password": "rahasia123",
  "privacyConsent": true
}
```

Validasi:

| Field | Aturan |
|---|---|
| `fullName` | 3–100 karakter |
| `nik` | tepat 16 digit angka |
| `gender` | `"L"` atau `"P"` |
| `birthDate` | `YYYY-MM-DD`, tidak di masa depan |
| `phoneNumber` | `+62...`, `62...`, atau `08...`; 9–16 digit |
| `emergencyContactPhone` | format sama, **tidak boleh sama** dengan `phoneNumber` |
| `password` | minimal 8 karakter |
| `privacyConsent` | wajib `true` |

Response `201`:

```json
{
  "token": "<jwt>",
  "expiresIn": "30d",
  "user": {
    "id": "uuid",
    "fullName": "Siti Aminah",
    "gender": "P",
    "birthDate": "1990-01-01",
    "phoneNumber": "+6281234567890",
    "emergencyContactPhone": "+6281234567891"
  }
}
```

NIK tidak pernah dikembalikan. `nik` dienkripsi AES-256-GCM + `nik_hash` SHA-256.

### 2.2 `POST /api/v1/auth/login`

**Auth:** tidak perlu · **Status sukses:** `200`

Request:

```json
{ "phoneNumber": "+6281234567890", "password": "rahasia123" }
```

Response `200`: sama dengan register (`token`, `expiresIn`, `user`).

Error: `401 INVALID_CREDENTIALS` untuk nomor tidak dikenal maupun password salah.

### 2.3 `POST /api/v1/auth/forgot-password`

**Auth:** tidak perlu · **Status sukses:** `200`

Mode demo MVP: verifikasi Nomor Telepon + 4 digit akhir NIK + Tanggal Lahir.

Request:

```json
{
  "phoneNumber": "+6281234567890",
  "nikLast4": "0001",
  "birthDate": "1990-01-01",
  "newPassword": "baru12345"
}
```

Response `200`:

```json
{ "message": "Kata sandi berhasil diatur ulang. Silakan masuk dengan kata sandi baru." }
```

Error: `400 VERIFICATION_FAILED` (tidak membocorkan keberadaan akun).

---

## 3. Homescreen & Bencana

### 3.1 `GET /api/v1/homescreen`

**Auth:** wajib · **Status sukses:** `200`

Response:

```json
{
  "volcanoes": [
    {
      "id": "uuid",
      "title": "Gunung Merapi",
      "region": "Sleman - DI Yogyakarta",
      "stage_code": "STAGE_4",
      "status_label": "Waspada (Level II) — Naik dari Normal",
      "hazard_radius_km": 3,
      "coordinates": { "latitude": -7.54, "longitude": 110.446 },
      "simplified_tts_script": "Gunung Merapi ...",
      "is_demo": false
    }
  ],
  "earthquakes": [
    {
      "id": "uuid",
      "title": "Gempa Bumi M 5.2, Pesisir Gunungkidul",
      "region": "Wonosari",
      "stage_code": "STAGE_1",
      "status_label": "Gempa Bumi — Tidak Berpotensi Tsunami",
      "hazard_radius_km": 50,
      "coordinates": { "latitude": -8.01, "longitude": 110.33 },
      "simplified_tts_script": "Gempa magnitudo 5,2 ...",
      "is_demo": false
    }
  ]
}
```

Aturan aktual:

- `volcanoes`: kategori `VOLCANO`, **mengecualikan `STAGE_3`**, urut `stage_code` desc, maks 5.
- `earthquakes`: kategori `EARTHQUAKE`, hanya `synced_at` ≤ 24 jam, urut terbaru, maks 5.
- `coordinates` bisa `null` bila data tidak tersedia.
- `is_demo=true` menandai event `[SIMULASI DEMO]`.

> **Catatan kontrak:** `PRD.md` §6 menyebut homescreen juga memuat state karakter Phandu dan daftar
> 8 Stage. Implementasi saat ini **tidak** mengirim keduanya; frontend menghitung stage dari data
> statis. Lihat §9.

### 3.2 `GET /api/v1/disasters/{id}/tts`

**Auth:** wajib · **Status sukses:** `200`

`id` harus UUID.

Response:

```json
{
  "id": "uuid",
  "title": "Gunung Merapi",
  "category": "VOLCANO",
  "stage_code": "STAGE_4",
  "tts_script": "Gunung Merapi di Sleman ...",
  "official_published_at": "2026-12-01T00:00:00.000Z",
  "synced_at": "2026-12-13T08:50:15.092Z",
  "is_demo": false
}
```

Error: `404 EVENT_NOT_FOUND`, `404 TTS_NOT_AVAILABLE`.

---

## 4. Lokasi & Geofencing

### 4.1 `POST /api/v1/locations/heartbeat`

**Auth:** wajib · **Status sukses:** `200`

Request:

```json
{ "latitude": -7.55, "longitude": 110.45 }
```

Response:

```json
{
  "location": { "latitude": -7.55, "longitude": 110.45 },
  "hazards": [
    {
      "eventId": "uuid",
      "title": "Gunung Merapi",
      "category": "VOLCANO",
      "stageCode": "STAGE_8",
      "distanceMeters": 5000,
      "hazardRadiusKm": 15,
      "inRadius": true,
      "regencyName": "Sleman",
      "provinceName": "DI Yogyakarta",
      "tsunamiPotential": false,
      "isDemo": false,
      "action": "MANDATORY_EVACUATION",
      "scenario": "ERUPTION_AWAS_NEAR"
    }
  ],
  "evacuation": {
    "active": true,
    "sessionId": "uuid",
    "disasterEventId": "uuid",
    "title": "Gunung Merapi",
    "stageCode": "STAGE_8",
    "phase": "PHASE_1_EVAC",
    "scenario": "ERUPTION_AWAS_NEAR",
    "assignedTimerSeconds": 1200,
    "timerExpiresAt": "2026-12-13T00:20:00.000Z",
    "graceExpiresAt": "2026-12-13T00:25:00.000Z",
    "distanceMeters": 5000,
    "hazardRadiusKm": 15,
    "regencyName": "Sleman",
    "isDemo": false
  }
}
```

Jika tidak ada zona bahaya wajib:

```json
{ "location": { ... }, "hazards": [...], "evacuation": { "active": false } }
```

Nilai `action`:

| Action | Arti |
|---|---|
| `MANDATORY_EVACUATION` | Popup darurat + timer |
| `CRITICAL_TSUNAMI_ADVISORY` | Peringatan tsunami tanpa timer relawan |
| `WARNING` | Waspada / Siaga turun |
| `SELF_PROTECTION` | Gempa non-tsunami (drop-cover-hold) |
| `INFO` | Di luar radius / normal |

Nilai `scenario`:

| Scenario | Kapan |
|---|---|
| `ERUPTION_AWAS_NEAR` | `STAGE_8`, jarak < 7 km |
| `ERUPTION_AWAS_MID` | `STAGE_8`, jarak 7–20 km |
| `SIAGA_KRB3` | `STAGE_6` |
| `TSUNAMI` | Demo tsunami (`is_demo=true`, `STAGE_2`, dalam radius) |

Catatan aktual:

- `STAGE_2` nyata (bukan demo) hanya menghasilkan advisory, **tidak** membuka sesi timer.
- Demo tsunami (`is_demo=true`) menghasilkan `MANDATORY_EVACUATION` + timer `15s`.
- Demo Awas memakai timer `15s` + grace `10s`.

---

## 5. Peta

### 5.1 `GET /api/v1/map/satellite-layers`

**Auth:** wajib · **Status sukses:** `200`

Query opsional:

| Param | Tipe | Aturan |
|---|---|---|
| `event_id` | UUID | Fokus ke event |
| `lat` | number | -90..90, harus bersama `lng` |
| `lng` | number | -180..180, harus bersama `lat` |

Response:

```json
{
  "focus_event_id": "uuid|null",
  "focus": { "latitude": -7.54, "longitude": 110.446 },
  "events": [
    {
      "id": "uuid",
      "title": "Gunung Merapi",
      "region": "Sleman - DI Yogyakarta",
      "stage_code": "STAGE_4",
      "status_label": "Waspada (Level II) — Naik dari Normal",
      "hazard_radius_km": 3,
      "coordinates": { "latitude": -7.54, "longitude": 110.446 },
      "simplified_tts_script": "...",
      "is_demo": false,
      "category": "VOLCANO",
      "stage_color_hex": "#EAB308",
      "stage_symbol": "↑",
      "magnitude": null,
      "tsunami_potential": false,
      "official_published_at": "2026-12-01T00:00:00.000Z",
      "synced_at": "2026-12-13T08:50:15.092Z"
    }
  ],
  "evacuation_shelters": [
    {
      "id": "uuid",
      "name": "Barak Pengungsian",
      "province_name": "DI Yogyakarta",
      "regency_name": "Sleman",
      "latitude": -7.55,
      "longitude": 110.45,
      "capacity": 100,
      "distance_km": 0.42
    }
  ]
}
```

Aturan aktual:

- `events` = semua gunung api + gempa ≤ 24 jam.
- `evacuation_shelters` diurutkan berdasarkan jarak ke `focus`, maks 20.
- `focus` = query `lat/lng` → event `event_id` → `null`.

Error: `404 EVENT_NOT_FOUND` bila `event_id` tidak ada.

---

## 6. Evakuasi

### 6.1 `GET /api/v1/evacuation/active`

**Auth:** wajib · **Status sukses:** `200`

Response aktif:

```json
{
  "active": true,
  "sessionId": "uuid",
  "disasterEventId": "uuid",
  "title": "Gunung Merapi",
  "category": "VOLCANO",
  "stageCode": "STAGE_8",
  "phase": "PHASE_1_EVAC",
  "safetyStatus": "PENDING",
  "scenario": "ERUPTION_AWAS_NEAR",
  "assignedTimerSeconds": 1200,
  "timerExpiresAt": "2026-12-13T00:20:00.000Z",
  "graceExpiresAt": "2026-12-13T00:25:00.000Z",
  "remainingSeconds": 600,
  "graceRemainingSeconds": 900,
  "distanceMeters": 5000,
  "hazardRadiusKm": 15,
  "regencyName": "Sleman",
  "steps": ["Segera evakuasi.", "Ikuti jalur resmi."],
  "stepsSource": "PVMBG/BNPB",
  "officialPublishedAt": "2026-12-01T00:00:00.000Z",
  "syncedAt": "2026-12-13T08:50:15.092Z",
  "isDemo": false
}
```

Response tidak aktif:

```json
{ "active": false }
```

Nilai `phase`:

| Phase | Arti |
|---|---|
| `PHASE_1_EVAC` | Timer evakuasi berjalan |
| `PHASE_2_GRACE` | Grace period 5 menit |
| `DISPATCHED` | Sudah `UNCONFIRMED_NEED_RESCUE` |
| `RESOLVED` | Sudah dikonfirmasi aman (tidak muncul di `/active`) |

### 6.2 `POST /api/v1/evacuation/{sessionId}/confirm-safe`

**Auth:** wajib · **Status sukses:** `200`

`sessionId` harus UUID. Hanya pemilik sesi yang boleh mengakses (anti-BOLA; selain pemilik → `404`).

Request (koordinat opsional, harus berpasangan):

```json
{ "latitude": -7.7, "longitude": 110.6 }
```

Response:

```json
{
  "sessionId": "uuid",
  "disasterEventId": "uuid",
  "title": "Gunung Merapi",
  "category": "VOLCANO",
  "stageCode": "STAGE_8",
  "safetyStatus": "SAFE_EVACUATED",
  "phase": "RESOLVED",
  "confirmedSafeAt": "2026-12-13T10:00:00.000Z",
  "alreadyResolved": false,
  "lateConfirmation": false,
  "coordinates": { "latitude": -7.7, "longitude": 110.6 },
  "regencyName": "Sleman",
  "emergencyContactPhone": "+6281234567891",
  "mapUrl": "https://www.openstreetmap.org/?mlat=-7.7&mlon=110.6#map=16/-7.7/110.6",
  "message": "[PHANDU — KONFIRMASI SELAMAT] ...",
  "whatsappUrl": "https://wa.me/6281234567891?text=...",
  "smsUrl": "sms:6281234567891?body=...",
  "isDemo": false
}
```

Aturan aktual:

- `SAFE_EVACUATED` bila jarak ke sumber > `hazard_radius_km`.
- `SAFE_AT_SHELTER` bila masih di dalam radius / data radius tidak tersedia.
- Sesi `UNCONFIRMED_NEED_RESCUE` masih boleh dikonfirmasi (`lateConfirmation: true`).
- Sesi yang sudah aman bersifat idempoten (`alreadyResolved: true`).

---

## 7. Statistik & Relawan

### 7.1 `GET /api/v1/stats/safe-count?regency={nama}`

**Auth:** wajib · **Status sukses:** `200`

Query:

| Param | Aturan |
|---|---|
| `regency` | 1–100 karakter, wajib |

Response:

```json
{ "regency": "Sleman", "safe_count": 12, "updated_at": "2026-12-13T10:00:00.000Z" }
```

`updated_at` bisa `null` bila belum ada konfirmasi.

### 7.2 `GET /api/v1/volunteer/rescue-feed`

**Auth:** wajib · **Role:** `volunteer` · **Status sukses:** `200`

Response:

```json
{
  "generatedAt": "2026-12-13T10:00:00.000Z",
  "items": [
    {
      "sessionId": "uuid",
      "safetyStatus": "UNCONFIRMED_NEED_RESCUE",
      "fullName": "Siti Aminah",
      "age": 10,
      "vulnerable": true,
      "gender": "P",
      "phoneNumber": "+6281234567890",
      "emergencyContactPhone": "+6281234567891",
      "nik": "3201234567890001",
      "lastKnownLocation": { "latitude": -7.55, "longitude": 110.45 },
      "regencyName": "Sleman",
      "disasterEventId": "uuid",
      "disasterTitle": "Gunung Merapi",
      "disasterCategory": "VOLCANO",
      "stageCode": "STAGE_8",
      "isDemo": false,
      "timerExpiresAt": "2026-12-13T09:55:00.000Z",
      "graceExpiresAt": "2026-12-13T10:00:00.000Z",
      "confirmedSafeAt": null,
      "createdAt": "2026-12-13T09:45:00.000Z"
    }
  ]
}
```

Aturan aktual:

- Hanya status `UNCONFIRMED_NEED_RESCUE` dan `SAFE_AT_SHELTER`.
- `UNCONFIRMED_NEED_RESCUE` diurutkan lebih dulu.
- `nik` hanya didekripsi untuk `UNCONFIRMED_NEED_RESCUE`; `SAFE_AT_SHELTER` → `nik: null`.
- Maks 200 item.
- **Belum ada endpoint penerbitan token `volunteer`.** Token role ini harus dibuat terpisah
  (mis. via `signAuthToken(userId, "volunteer")` untuk demo).

---

## 8. Notifikasi Web Push (VAPID)

Rujukan: `docs/WEB_PUSH_VAPID.md`.

### 8.1 `POST /api/v1/notifications/subscribe`

**Auth:** wajib · **Status sukses:** `201`

Request:

```json
{
  "endpoint": "https://fcm.googleapis.com/fcm/send/...",
  "keys": { "p256dh": "<base64url>", "auth": "<base64url>" }
}
```

Response `201`:

```json
{ "subscribed": true }
```

`endpoint` unik; subscribe ulang meng-upsert subscription yang sama.

### 8.2 `DELETE /api/v1/notifications/subscribe`

**Auth:** wajib · **Status sukses:** `200`

Request:

```json
{ "endpoint": "https://fcm.googleapis.com/fcm/send/..." }
```

Response `200`:

```json
{ "subscribed": false }
```

### 8.3 Perilaku pengiriman push

Push dikirim saat **sesi evakuasi baru** dibuka oleh:

- `POST /api/v1/locations/heartbeat`
- `POST /api/v1/demo/trigger-disaster`

Payload:

```json
{
  "title": "[SIMULASI DEMO] Peringatan Zona Bahaya",
  "body": "<judul bencana>. Sumber: MAGMA Indonesia, PVMBG. PHANDU bukan kanal peringatan resmi PVMBG.",
  "url": "/emergency"
}
```

Aturan aktual:

- Push hanya dikirim bila `VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` dikonfigurasi; jika tidak, push dilewati tanpa error.
- Subscription yang mengembalikan `404`/`410` dihapus otomatis.
- Heartbeat tidak mengirim push berulang untuk sesi yang sudah aktif.

---

## 9. Mode Demo F9 (`[SIMULASI DEMO]`)

### 9.1 `POST /api/v1/demo/trigger-disaster`

**Auth:** wajib · **Status sukses:** `200`

Request:

```json
{ "scenario": "MERAPI_AWAS", "latitude": -7.55, "longitude": 110.45 }
```

- `scenario`: `"MERAPI_AWAS"` (default) atau `"TSUNAMI"`.
- `latitude`/`longitude` opsional, harus berpasangan.
- Default koordinat: Merapi `-7.55, 110.45`; Tsunami `-8.0, 110.3`.

Response:

```json
{
  "simulation": true,
  "scenario": "MERAPI_AWAS",
  "event": {
    "id": "uuid",
    "title": "[SIMULASI DEMO] Gunung Merapi AWAS (Level IV)",
    "category": "VOLCANO",
    "stage_code": "STAGE_8",
    "hazard_radius_km": 15,
    "coordinates": { "latitude": -7.542, "longitude": 110.442 },
    "is_demo": true,
    "tts_script": "[SIMULASI DEMO] Gunung Merapi berstatus Awas. ..."
  },
  "evacuation": {
    "active": true,
    "sessionId": "uuid",
    "phase": "PHASE_1_EVAC",
    "assignedTimerSeconds": 15,
    "remainingSeconds": 14,
    "graceRemainingSeconds": 24,
    "isDemo": true,
    "steps": ["..."]
  }
}
```

Aturan aktual:

- Event demo memakai ID `DEMO-MERAPI-AWAS` / `DEMO-TSUNAMI` dengan `is_demo=true`.
- Timer demo: `15s` Fase 1 + `10s` grace.
- Re-trigger me-reset sesi demo `PENDING`/`UNCONFIRMED_NEED_RESCUE` yang ada, bukan membuat duplikat.
- Sesi demo yang sudah `SAFE_*` tidak dibuka ulang oleh heartbeat.
- Event resmi MAGMA (`MER`, `SMR`, `AGU`, `EQ-*`) tidak disentuh.

### 9.2 `POST /api/v1/demo/reset`

**Auth:** wajib · **Status sukses:** `200`

Response:

```json
{ "deleted_events": 1, "deleted_sessions": 1 }
```

Aturan aktual: menghapus **semua** event `is_demo=true` dan sesi terkait (global, bukan per user).

---

## 10. Perbedaan dengan `PRD.md` & Catatan Implementasi

| # | `PRD.md` / dokumen | Implementasi aktual |
|---|---|---|
| 1 | §6 tidak mencantumkan endpoint demo | `POST /api/v1/demo/trigger-disaster`, `POST /api/v1/demo/reset` ada |
| 2 | §6 homescreen memuat state Phandu + 8 Stage | Hanya `volcanoes` + `earthquakes` |
| 3 | §6 tidak menyebut auth untuk stats/map | `GET /stats/safe-count` dan `GET /map/satellite-layers` wajib auth |
| 4 | §6 tidak menyebut role rescue-feed | Wajib `role=volunteer`; belum ada endpoint penerbitan token |
| 5 | §6 `GET /disasters/{id}/tts` | Wajib auth + `id` UUID |
| 6 | §3.4 tsunami `STAGE_2` memicu popup kritis | Tsunami **nyata** hanya advisory; timer hanya untuk demo tsunami |
| 7 | F5 Web Push | Backend VAPID tersedia (`/notifications/subscribe`, tabel `push_subscriptions`); frontend subscribe masih perlu disambungkan |
| 8 | Penamaan field | Campuran `snake_case` (bencana) dan `camelCase` (evakuasi) |

---

## 11. Ringkasan Endpoint

| Method | Path | Auth | Role |
|---|---|---|---|
| GET | `/health` | – | – |
| POST | `/api/v1/auth/register` | – | – |
| POST | `/api/v1/auth/login` | – | – |
| POST | `/api/v1/auth/forgot-password` | – | – |
| GET | `/api/v1/homescreen` | ✔ | user |
| GET | `/api/v1/disasters/{id}/tts` | ✔ | user |
| POST | `/api/v1/locations/heartbeat` | ✔ | user |
| GET | `/api/v1/map/satellite-layers` | ✔ | user |
| GET | `/api/v1/evacuation/active` | ✔ | user |
| POST | `/api/v1/evacuation/{sessionId}/confirm-safe` | ✔ | user |
| GET | `/api/v1/stats/safe-count` | ✔ | user |
| GET | `/api/v1/volunteer/rescue-feed` | ✔ | volunteer |
| POST | `/api/v1/notifications/subscribe` | ✔ | user |
| DELETE | `/api/v1/notifications/subscribe` | ✔ | user |
| POST | `/api/v1/demo/trigger-disaster` | ✔ | user |
| POST | `/api/v1/demo/reset` | ✔ | user |

---

## 12. Catatan untuk Frontend

1. Simpan token JWT dan kirim sebagai `Authorization: Bearer <token>`.
2. Kirim heartbeat GPS tiap 45 detik saat berada di zona bahaya.
3. Saat memanggil `/demo/trigger-disaster`, tampilkan badge `[SIMULASI DEMO]` dari `isDemo`/`is_demo`.
4. Gunakan `evacuation.active` dari heartbeat/`/active` untuk membuka Popup Darurat.
5. Panggil `speechSynthesis.cancel()` sebelum memutar TTS bencana baru.
6. Jangan menganggap `STAGE_2` nyata membuka timer; hanya demo tsunami yang membuka timer.
