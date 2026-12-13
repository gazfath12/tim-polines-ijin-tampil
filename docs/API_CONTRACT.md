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

---

## 2. Auth

- `POST /api/v1/auth/register` → `201` `{ token, expiresIn, user: { id, fullName, gender, birthDate, phoneNumber, emergencyContactPhone } }`
- `POST /api/v1/auth/login` → `200` `{ token, expiresIn, user }`
- `POST /api/v1/auth/forgot-password` (`{ phoneNumber, nikLast4, birthDate, newPassword }`) → `200` `{ message }`

---

## 3. Homescreen & Bencana

- `GET /api/v1/homescreen` (Auth) → `{ volcanoes: [...], earthquakes: [...] }` (`snake_case`: `id`, `title`, `region`, `stage_code`, `status_label`, `hazard_radius_km`, `coordinates`, `simplified_tts_script`, `is_demo`)
- `GET /api/v1/disasters/{id}/tts` (Auth, UUID) → `{ id, title, category, stage_code, tts_script, official_published_at, synced_at, is_demo }`

---

## 4. Lokasi & Geofencing

- `POST /api/v1/locations/heartbeat` (Auth, `{ latitude, longitude }`) → `{ location, hazards, evacuation }` (`camelCase`)

---

## 5. Peta

- `GET /api/v1/map/satellite-layers` (Auth, query opsional `event_id`, `lat`, `lng`) → `{ focus_event_id, focus, events, evacuation_shelters }` (`snake_case`)

---

## 6. Evakuasi

- `GET /api/v1/evacuation/active` (Auth) → `{ active: false }` atau `{ active: true, sessionId, disasterEventId, title, category, stageCode, phase, safetyStatus, scenario, assignedTimerSeconds, timerExpiresAt, graceExpiresAt, remainingSeconds, graceRemainingSeconds, distanceMeters, hazardRadiusKm, regencyName, steps, stepsSource, officialPublishedAt, syncedAt, isDemo }`
- `POST /api/v1/evacuation/{sessionId}/confirm-safe` (Auth, `{ latitude?, longitude? }` berpasangan) → `{ sessionId, disasterEventId, title, category, stageCode, safetyStatus, phase, confirmedSafeAt, alreadyResolved, lateConfirmation, coordinates, regencyName, emergencyContactPhone, mapUrl, message, whatsappUrl, smsUrl, isDemo }`

---

## 7. Statistik & Relawan

- `GET /api/v1/stats/safe-count?regency={nama}` (Auth) → `{ regency, safe_count, updated_at }`
- `GET /api/v1/volunteer/rescue-feed` (Auth, `role=volunteer`) → `{ generatedAt, items }`

---

## 8. Mode Demo F9 (`[SIMULASI DEMO]`)

- `POST /api/v1/demo/trigger-disaster` (Auth, `{ scenario?: "MERAPI_AWAS" | "TSUNAMI", latitude?, longitude? }`) → `{ simulation: true, scenario, event, evacuation }`
- `POST /api/v1/demo/reset` (Auth) → `{ deleted_events, deleted_sessions }`
