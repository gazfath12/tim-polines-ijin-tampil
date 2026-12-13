# MAGMA_API.md — MAGMA Open API v2 untuk PHANDU (PRD v2.0)

Sumber: `references/MAGMA_API_Summary.md` (ringkasan Postman collection 44 request), `docs/PANITIA_QA.md`,
dan `PRD.md` v2.0. **Agen hanya boleh memanggil endpoint yang tercantum di §4.** Jangan menebak path,
scan, fuzz, atau menguji di luar penggunaan normal.

> Base: `MAGMA_BASE_URL=https://vsi.esdm.go.id/data` (lihat `.env.example`).
> Path di dokumen ini relatif terhadap base tersebut (`/api/v2/...`, `/api/public/...`, `/api/login/...`).

---

## 1. Gambaran

API geohazard PVMBG (Badan Geologi, ESDM): gunung api (level, VAR, VEN, VONA, CCTV, helicorder),
gerakan tanah, gempa bumi & potensi tsunami (analisis geologi), agregat dashboard, area administratif,
Geospatial (WMS + point-in-polygon), dan CAP XML.

| Kelompok | Prefix | Butuh token? |
|---|---|---|
| Geohazard API | `/api/v2/**` | Ya, `Authorization: Bearer` |
| Geospatial API | `/api/public/geohazard/**` | Tidak |
| Common Alerting Protocol (CAP) | `/api/public/cap/**` | Tidak |

Walau Geospatial & CAP tidak butuh token, PHANDU memanggilnya **hanya dari `apps/worker` (Cloudflare Worker)**.
`apps/api` membaca Supabase, dan `apps/web` (Next.js) tidak pernah menghubungi `vsi.esdm.go.id`.

---

## 2. Kredensial & Autentikasi

Kredensial terdiri dari **`MAGMA_APP_ID` + `MAGMA_SECRET_KEY`** yang disimpan hanya di environment
backend (`apps/api/.env`).

```
POST {MAGMA_BASE_URL}/api/login/stakeholder?app_id={APP_ID}&secret_key={SECRET_KEY}
```

Respons 200:
```json
{ "token": "<rahasia>", "type": "Bearer", "days_remaining": 624, "expired_at": "2028-04-09 00:00:00" }
```

- Kirim `Authorization: Bearer {token}` di setiap request `/api/v2/**`.
- Token berlaku selama masa aktif `app_id` (berakhir akhir hari `expired_at` / 07:00 WIB hari berikutnya).
- **Login maks 1 sukses/jam per `app_id`; 10 gagal/jam mengunci login sampai `Retry-After`.**
  Simpan Bearer token di **Cloudflare KV** (`MAGMA_CACHE`, kunci `magma:bearer_token`) dan pakai ulang selama belum kedaluwarsa.
- `secret_key` dikirim di query string: dilarang mencatat URL login di log dan dilarang memanggil login dari browser/Next.js.
- Gunakan `scripts/magma-login.sh` untuk memperoleh token manual (menulis ke `apps/worker/.dev.vars`), atau kunci KV `magma:login_guard` 1 jam bila login dijalankan dari worker.

---

## 3. Batas & Penanganan Error

| Scope | Batas |
|---|---|
| `/api/v2`, per `app_id` | 60 request/menit dan 5.000/hari (reset 00:00 UTC / 07:00 WIB) |
| Login, per `app_id` | 1 sukses dan 10 gagal/jam |
| `my-location`, per IP | 60 request/detik |
| Centralized Polling | Interval **≥ 15–30 detik** (dilarang keras `< 3 detik`) |

| Kode | Arti | Tindakan Backend (`apps/api`) |
|---|---|---|
| 400 | Koordinat hilang/di luar rentang (`my-location`) | Validasi input sebelum kirim; jangan retry |
| 401 | Kredensial salah atau token dicabut | Catat `AUTH_ERROR` di `api_sync_logs`/KV, tandai data `stale`, **tanpa retry loop** |
| 403 | `app_id` nonaktif/kedaluwarsa | Idem; eskalasi ke tim |
| 404 | Data tidak ada / tidak dipublikasikan | Tampilkan "data tidak tersedia", jangan klaim aman |
| 429 | Rate limited | Hormati header `Retry-After`; simpan `magma:retry_after_until` di Cloudflare KV, tunda polling |

---

## 4. Endpoint Resmi (Dipetakan ke Fitur PRD v2.0)

Semua `GET` kecuali login (`POST`).

### 4.1 Status dan Informasi
| Endpoint | Parameter | Mengembalikan | Fitur PHANDU | Fixture |
|---|---|---|---|---|
| `/api/v2/volcano/list` | — | Semua gunung api (kode, nama, koordinat, status) | `F2`, `F3`, `F4`, `F5` | `volcanoes-active.json` |
| `/api/v2/volcano/list/status` | — | Nama gunung per level | `F2`, `F3` | `volcano-levels.json` |
| `/api/v2/volcano/list/status-date` | — | Level + tanggal berlaku (grouped per level, tanpa kode/koordinat) | `F2`, `F3`, `F8` | `volcano-levels-valid.json` |
| `/api/v2/home/esdm` | — | Highlights: level, gerakan tanah & gempa terbaru | `F2`, `F3` | `highlights.json` |
| `/api/v2/press-release` | `search`, `page`, `limit` (maks 100), `volcode`, `start_date`, `end_date` | Daftar laporan khusus | `F4` | `reports.json` |
| `/api/v2/press-release/{route}` | — | Detail laporan khusus & rekomendasi | `F4`, `F6` | `report-detail.json` |

**Level aktivitas:** `1` Normal, `2` Waspada, `3` Siaga, `4` Awas.

**Bentuk live `volcano/list/status-date` & `volcano/list/status` (terverifikasi 13 Des 2026):**
`{ url, latest: [{ level, status, jumlah, daftar_gunungapi: [{ name, date }] }] }`.
Payload live **tidak** membawa `ga_code`, `ga_nama_gapi`, atau koordinat. Worker me-mapping
`daftar_gunungapi[].name` ke tabel `public.volcanoes` (normalisasi trim/lowercase) untuk memperoleh
kode, koordinat, dan wilayah. Jalankan `scripts/inject-volcanoes.sh` sebelum sync live agar tabel
`volcanoes` terisi; jika kosong, worker berhenti dengan error yang jelas.

### 4.2 Gunung Api — VAR / VEN / VONA / Visual / Seismik
| Endpoint | Parameter | Mengembalikan | Fitur PHANDU | Fixture |
|---|---|---|---|---|
| `/api/v2/volcano/var` | — | VAR terbaru semua gunung | `F4`, `F6` | `var-latest.json` |
| `/api/v2/volcano/var/{code}` | `page` | Riwayat VAR satu gunung | `F4` | `var-history.json` |
| `/api/v2/volcano/var/{code}/{noticenumber}` | — | Satu VAR (termasuk teks rekomendasi/radius) | `F4`, `F6` | `var-detail.json` |
| `/api/v2/volcano/var/filter` | `code` (wajib), `start_date`, `end_date`, `page` | Pencarian rentang tanggal | `F4` | — |
| `/api/v2/volcano/ven` | `page` | Daftar erupsi, terbaru dulu | `F3`, `F5` | `ven-list.json` |
| `/api/v2/volcano/ven/{id}` | — | Satu erupsi | `F3` | — |
| `/api/v2/volcano/ven/latest` | — | Erupsi terbaru (semua gunung) | `F3`, `F4`, `F5` | `ven-latest.json` |
| `/api/v2/volcano/ven/filter` | `code` (wajib), `start_date`, `end_date`, `page` | Pencarian | — | — |
| `/api/v2/volcano/vona` | `page` | Daftar VONA terbaru | `F4` | — |
| `/api/v2/volcano/vona/latest` | — | VONA terbaru | `F4` | — |
| `/api/v2/volcano/vona/{uuid}` | — | Satu VONA | — | — |
| `/api/v2/volcano/vona/filter` | `code` (wajib), `start_date`, `end_date`, `page` | Pencarian | — | — |
| `/api/v2/volcano/visual` | `volcano_code`, `page` (mulai 0), `size`, `search` | Kamera CCTV/IRCAM/THERMAL | `F5` (opsional) | `visual.json` |
| `/api/v2/volcano/visual/{id}/detail` | — | Detail satu kamera | — | — |
| `/api/v2/volcano/helicorder` | `volcano_code`, `page` (mulai 0), `size`, `search` | Seismometer + thumbnail | — | — |
| `/api/v2/volcano/helicorder/{scnl}/detail` | — | Gambar drum penuh | — | — |

### 4.3 Gerakan Tanah & Gempa Bumi
| Endpoint | Parameter | Mengembalikan | Fitur PHANDU | Fixture |
|---|---|---|---|---|
| `/api/v2/ground-movement` | `page` | Daftar laporan gerakan tanah | opsional info | `landslides.json` |
| `/api/v2/ground-movement/{id}` | — | Laporan lengkap | opsional info | `landslide-detail.json` |
| `/api/v2/ground-movement/latest` | — | Laporan lengkap terbaru | opsional info | — |
| `/api/v2/ground-movement/filter` | `start_date`, `end_date`, `search`, `province_id`, `city_id`, `page` | Pencarian | — | — |
| `/api/v2/earthquake-tsunami` | `page` | Daftar kajian gempa | `F2`, `F3`, `F4`, `F5` | `earthquakes.json` |
| `/api/v2/earthquake-tsunami/{id}` | — | Satu kajian | `F2`, `F4` | — |
| `/api/v2/earthquake-tsunami/latest` | — | Kajian terbaru (magnitudo, kedalaman, `berpotensi_tsunami`) | `F2`, `F3`, `F4`, `F6` | `earthquake-latest.json` |
| `/api/v2/earthquake-tsunami/filter` | `start_date`, `end_date`, `search` (area), `page` | Pencarian | `F4` | — |

### 4.4 Dashboard, Area, Geospatial & CAP
| Endpoint | Parameter | Mengembalikan | Fitur PHANDU | Fixture |
|---|---|---|---|---|
| `/api/v2/geohazard-dashboard/gunung-api` | — | Jumlah & nama gunung per level | `F3`, `F4` | — |
| `/api/v2/geohazard-dashboard/rektek` | — | Rekomendasi teknis terbaru | `F4`, `F6` | `recommendation.json` |
| `/api/v2/geohazard-dashboard/statistics` | `period` (hari, default 1) | `{ var, ven, vona }` | audit internal | — |
| `/api/v2/area/provinces` | — | Provinsi | `F4`, `F7` | — |
| `/api/v2/area/provinces/{province_id}/cities` | — | Kabupaten/kota | `F4`, `F7` | — |
| `/api/v2/area/cities/{city_id}/districts` | — | Kecamatan | `F4` | — |
| `/api/public/geohazard/my-location` | `lat` (-11.5..6.5), `lng` (94.5..141.5) | Wilayah + zona bahaya KRB di titik | `F4` | `zone-lookup.json` |
| `/api/public/geohazard/map-layer/wms` | parameter WMS (`version=1.1.1`) | Tile/legend/feature info | `F5` | — |
| `/api/public/geohazard/map-layer/layers` | — | Workspace GeoServer yang diizinkan | `F5` | — |
| `/api/public/cap/feed` | — | Atom feed VONA & VEN terbaru (cache 30s) | `F4` (pemicu murah) | — |
| `/api/public/cap/vona/{noticeNumber}` | — | Satu VONA (cache 6h) | — | — |
| `/api/public/cap/vona/latest/{smithsonianId}` | — | VONA terbaru gunung (cache 30s) | — | — |
| `/api/public/cap/ven/{uuid}` | — | Satu erupsi (cache 6h) | — | — |

---

## 5. Strategi Centralized Polling & Anggaran Kuota (Cloudflare Worker Cron)

Batas harian **5.000 request/hari** (±3,4 req/menit rata-rata). Contoh alokasi aman untuk centralized polling backend:

| Prioritas | Endpoint | Interval | Estimasi Req/Hari |
|---|---|---|---|
| 1 | `volcano/list/status-date` | 60 detik (atau 2 menit) | 720–1.440 |
| 1 | `earthquake-tsunami/latest` | 60 detik (atau 2 menit) | 720–1.440 |
| 1 | `volcano/ven/latest` | 2 menit | 720 |
| 2 | `volcano/var` (atau Merapi `var/MER`) | 10–15 menit | 96–144 |
| 2 | `geohazard-dashboard/rektek` | 30 menit | 48 |
| 3 | `volcano/list` | 12–24 jam | 1–2 |
| Pemicu murah | `public/cap/feed` (tanpa token `/api/v2`) | 30 detik | Tidak memotong kuota `/api/v2` |
| **Total** | | | **±2.300–3.800 req/hari (aman < 5.000)** |

- **Aturan Ketat:** Interval polling tidak boleh `< 15–30 detik` (dilarang keras `< 3 detik`).
- Gunakan `public/cap/feed` (tanpa token) sebagai pemicu cepat deteksi VEN/VONA baru.
- Saat hitungan KV `magma:quota:YYYY-MM-DD > 4000`, hentikan polling prioritas 2 & 3 dan pertahankan prioritas 1.

---

## 6. Konvensi Respons & Zona Waktu

- Bentuk respons bervariasi per endpoint (array polos, `{ data, links, meta }`, `{ success, data }`, paginasi datar `volcano/var/filter`, objek polos `status`/`highlights`/`rektek`). Normalizer backend wajib memetakan tiap bentuk secara spesifik.
- **Zona waktu:** Filter tanggal gunung memakai **UTC (`YYYY-MM-DD`)**; filter gempa memakai **WIB**; waktu lokal bisa WIB/WITA/WIT. Utamakan `iso_datetime`/`issued_utc`, lalu konversi tampilan pengguna ke **WIB (+7)**.

---

## 7. Data Caveats (Wajib Ditangani Normalizer `apps/worker`)

| Isu | Bukti | Tindakan Wajib |
|---|---|---|
| Tinggi abu VONA tertukar deskripsi | `vch_asl` = tinggi di atas puncak; `vch_summit` = `elevation - vch_asl` | Di atas puncak = `vch_asl`; di atas laut = `elevation + vch_asl`; abaikan `vch_summit` |
| URL VAR kadang malformed | `/var/KRA/KRA/202612042400` | Bangun URL dari `code` + `noticenumber` |
| Waktu gerakan tanah beda 7 jam | 10:09 di Highlights vs 03:09 di search | Utamakan `iso_datetime` |
| `smithsonian_id` tidak unik | WER/HOB sama; LWK/LWP sama | Gunakan kode gunung PVMBG (`ga_code`) sebagai key |
| Detail gerakan tanah tanpa koordinat/wilayah | `laporan` tanpa lat/lng/provinsi | Simpan lat/lng/region dari item list |
| Gempa = analisis terbit, bukan sensor real-time | — | Tampilkan sebagai analisis resmi PVMBG; bukan peringatan dini real-time |
| Data seismik VAR berupa teks bebas | — | Jangan mengarang angka; kutip teks resmi / ekstrak radius resmi bila tertulis eksplisit |
| Detail press-release/landslide menaikkan view count | — | Jangan polling endpoint detail secara berulang |
| `helicorder/{scnl}/detail` & `visual/{id}/detail` bukan gambar | Respons JSON metadata (`preview.url`/`urls`) | Jangan set `Accept: image/*`; ambil URL dari field JSON |
| CAP feed/content negotiation | `Accept` generik menghasilkan HTTP 500; `Accept: application/atom+xml` menghasilkan 200 | Kirim `Accept: application/atom+xml` (feed) atau `application/xml` (VONA/VEN) |
| WMS GetCapabilities bisa diblokir WAF | HTTP 403 `Request Rejected` (support ID WAF) | Jangan retry/bypass; gunakan `map-layer/layers` + tile Leaflet; laporkan ke panitia bila perlu |
