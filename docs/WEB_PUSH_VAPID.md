# WEB_PUSH_VAPID.md — Spesifikasi Web Push Notification (Open Source VAPID)

Dokumen ini menjadi panduan implementasi notifikasi *push* real-time di PHANDU menggunakan standar terbuka **Web Push API + VAPID** (menggantikan FCM/Firebase yang dilarang oleh `AGENTS.md` §6.1).

---

## 1. Arsitektur Singkat

```
Browser (apps/web + sw.js)
   │ 1. Notification.requestPermission()
   │ 2. pushManager.subscribe({ applicationServerKey: VAPID_PUBLIC_KEY })
   │ 3. POST /api/v1/notifications/subscribe (kirim endpoint + keys)
   ▼
Express.js (apps/api) ──► Supabase (tabel push_subscriptions)
   │ 4. Saat status bencana naik / sesi evakuasi aktif:
   │    webpush.sendNotification(subscription, payload)
   ▼
Push Service Browser (Mozilla/Google/Apple Web Push) ──► Service Worker (sw.js)
```

---

## 2. Kebutuhan Environment Variables

- **Generate VAPID Keys sekali saja:**
  ```bash
  npx web-push generate-vapid-keys
  ```
- **Frontend (`apps/web/.env.local` / Vercel):**
  ```env
  NEXT_PUBLIC_VAPID_PUBLIC_KEY=<public_key>
  ```
- **Backend (`apps/api/.env`):**
  ```env
  VAPID_SUBJECT=mailto:admin@phandu.id
  VAPID_PUBLIC_KEY=<public_key>
  VAPID_PRIVATE_KEY=<private_key>
  ```

---

## 3. Tugas Frontend (`apps/web`)

1. **Service Worker ([`apps/web/public/sw.js`](../apps/web/public/sw.js)):**
   - Event `push` & `notificationclick` sudah tersedia (menampilkan notifikasi dengan atribusi MAGMA/PVMBG dan membuka `/emergency` saat diketuk).
2. **Helper Subscribe (`apps/web/src/lib/push.ts`):**
   - Konversi `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (base64url → `Uint8Array`).
   - Panggil `reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })`.
   - Kirim hasil `.toJSON()` ke `POST /api/v1/notifications/subscribe` dengan header `Authorization: Bearer <jwt>`.
3. **Trigger UI:**
   - Dipanggil saat user menekan **Izinkan Notifikasi** di modal pre-prompt (`/home`) atau di halaman `/profile`.

---

## 4. Tugas Backend (`apps/api` + Supabase)

1. **Dependensi:** `npm install web-push` (lisensi MIT, catat di `docs/DEPENDENCIES.md`).
2. **Tabel Supabase (`push_subscriptions`):**
   - `id` (uuid PK)
   - `user_id` (uuid FK → `users.id`)
   - `endpoint` (text unique)
   - `p256dh` (text)
   - `auth` (text)
   - `created_at` (timestamptz)
3. **Endpoint:**
   - `POST /api/v1/notifications/subscribe` (Auth wajib): simpan/upsert `{ endpoint, keys: { p256dh, auth } }` untuk `req.user.id`.
   - `DELETE /api/v1/notifications/subscribe` (Auth wajib): hapus subscription saat user logout.
4. **Pengiriman Push:**
   - Panggil `webpush.sendNotification(sub, JSON.stringify({ title, body, url: "/emergency" }))` saat `POST /api/v1/locations/heartbeat` atau `POST /api/v1/demo/trigger-disaster` membuka sesi evakuasi baru.
   - Jika status HTTP dari push service adalah `410 Gone` / `404`, hapus subscription tersebut dari database.
