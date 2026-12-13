# MAGMA Open API v2: Summary

Reference for the PRD, compiled from the MAGMA Postman collection (44 requests).
Publisher: PVMBG (Center for Volcanology and Geological Hazard Mitigation), Badan Geologi, ESDM.

## 1. At a glance

| Item | Detail |
|---|---|
| Coverage | Volcanoes, ground movement (landslides), earthquakes and tsunami potential, hazard maps |
| Base URL (`{{url}}`) | `https://vsi.esdm.go.id/data/api` (taken from the examples; the file does not define `{{url}}`) |
| Format | JSON. CAP alerts are XML. Map tiles and camera frames are images |
| Methods | `GET` for everything except login (`POST`) |
| Auth | Bearer token for `/api/v2/**`. None for `/api/public/**` |
| Language | Field names mix Indonesian and English. Report text is mostly Indonesian; VONA text is English |

### What it can do

| Utility | Where |
|---|---|
| Current volcano alert levels (I to IV) | Status, Dashboard |
| Periodic volcano activity reports | VAR |
| Eruption events | VEN |
| Aviation ash warnings | VONA |
| Camera images and seismograph drum images | Visual, Seismik |
| Landslide events and field response | Gerakan Tanah |
| Earthquake and tsunami-potential studies | Gempa Bumi |
| Hazard zones at a coordinate, map layers | Geospatial |
| Machine-readable alerts | CAP |

## 2. Access and authentication

### Getting credentials
Send a formal written request to PVMBG, by email (`pvmbg@esdm.go.id`) or through PPID ESDM (<https://ppid.esdm.go.id/>), including:
1. Full name
2. Active email
3. Phone number
4. Institution or organization
5. Purpose of access

### Login
`POST {{url}}/api/login/stakeholder?app_id={app_id}&secret_key={secret_key}`

```json
{ "token": "issued_token", "type": "Bearer", "days_remaining": 624, "expired_at": "2028-04-09 00:00:00" }
```

Then send `Authorization: Bearer {token}` on every `/api/v2` request.

- The token lasts as long as the `app_id` subscription. It expires at the end of the `expired_at` day (07:00 WIB the next day).
- **Only 1 successful login per hour per `app_id`.** Store and reuse the token.
- 10 failed attempts per hour locks login until `Retry-After` has passed.
- `secret_key` travels in the query string, so keep login URLs out of logs and never call login from a browser or mobile client.

## 3. Limits and errors

| Scope | Limit |
|---|---|
| `/api/v2`, per `app_id` | 60 requests per minute and 5,000 per day (resets 07:00 WIB) |
| Login, per `app_id` | 1 success and 10 failures per hour |
| `my-location`, per IP | 60 requests per second |

| Code | Meaning |
|---|---|
| 400 | Missing or out-of-range coordinates (`my-location`) |
| 401 | Wrong credentials, or token revoked / app disabled |
| 403 | Login with a disabled or expired `app_id` |
| 404 | Record not found or not published. On WMS, also a misaligned bbox |
| 429 | Rate limited. Wait the `Retry-After` seconds |

```json
{ "message": "Rate limit exceeded: 60 requests per minute" }
```

## 4. Response conventions

Response shapes differ between endpoints, so the client needs to handle each one.

| Shape | Used by |
|---|---|
| Plain array | `volcano/list`, `volcano/var` |
| `{ data, links, meta }` | Most paginated lists |
| `{ success, data }` | Many detail and latest endpoints, area lists |
| Flat pagination (`data`, `current_page`, `next_page_url`, ...) | `volcano/var/filter` only |
| `{ success, data: { total, offset, limit, data[] } }` | Visual and Helicorder lists |
| Plain object | Status, highlights, `rektek`, `statistics`, VAR detail |

**Standard pagination**
```json
{
  "data": [],
  "links": { "first": "…", "last": "…", "prev": null, "next": "…" },
  "meta": { "current_page": 1, "from": 1, "last_page": 51, "path": "…", "per_page": 15, "to": 15, "total": 754 }
}
```

- Pages start at **1**, except Visual and Helicorder, which start at **0**.
- Default page size is usually 15.
- Volcano date filters accept `YYYY-MM-DD` from `2015-05-01` up to today.

### Time zones
- The documentation's general rule says date filters are bounded in **UTC**.
- The earthquake filter says its dates are in **WIB**.
- Local times may be WIB (+7), WITA (+8) or WIT (+9). Prefer `iso_datetime` or `issued_utc` where available.

## 5. Endpoints

All paths below are relative to `{{url}}`.

### 5.1 Status and information

| Endpoint | Parameters | Returns |
|---|---|---|
| `/api/v2/press-release` | `search`, `page`, `limit` (max 100), `volcode`, `start_date`, `end_date` | Special report list (metadata only) |
| `/api/v2/press-release/{route}` | | Full report: HTML `content`, `categories`, `tags`, `documents`, `maps`, `images` |
| `/api/v2/volcano/list` | | All volcanoes |
| `/api/v2/volcano/list/status` | | Volcano names grouped by alert level |
| `/api/v2/volcano/list/status-date` | | Same, plus the date each level took effect |
| `/api/v2/home/esdm` | | Highlights: alert levels, latest landslide, latest earthquake |

**Volcano list item**
```json
{
  "ga_code": "AGU", "smithsonian_id": 264020, "ga_nama_gapi": "Agung",
  "ga_kab_gapi": "Karangasem", "ga_prov_gapi": "Bali", "ga_koter_gapi": "Karangasem",
  "ga_elev_gapi": 3142, "ga_lat_gapi": -8.342, "ga_lon_gapi": 115.508,
  "ga_status": 1, "has_vona": false,
  "url": "…/api/v2/volcano/var/AGU",
  "since": { "date": "2026-07-14", "timezone_type": 8, "timezone": "Asia/Makassar" }
}
```

**Alert levels:** 1 Normal, 2 Waspada, 3 Siaga, 4 Awas.

**Status response**
```json
{ "url": "…", "latest": [ { "level": 1, "status": "Level I (Normal)", "jumlah": 43, "daftar_gunungapi": ["Agung"] } ] }
```

In Highlights, the levels sit under `gunung_api.original[]` and dates are `DD-MM-YYYY`.

### 5.2 VAR (Volcano Activity Report)

Issued every 24 hours at Levels I and II, and every 6 hours at Levels III and IV.

| Endpoint | Parameters | Returns |
|---|---|---|
| `/api/v2/volcano/var` | | Latest report for every volcano |
| `/api/v2/volcano/var/{code}` | `page` | One volcano's report history |
| `/api/v2/volcano/var/{code}/{noticenumber}` | | One report |
| `/api/v2/volcano/var/filter` | `code` (required), `start_date`, `end_date`, `page` | Date-range search |

```json
{
  "gunung_api": {
    "code": "LEW", "nama": "Ili Lewotolok", "deskripsi": "…", "status": 2,
    "koordinat": { "latitude": -8.272, "longitude": 123.505 }, "elevation": 1423.0
  },
  "laporan_terakhir": {
    "noticenumber": "202612042400", "tanggal": "2026-12-04", "dibuat_oleh": "…",
    "visual": { "deskripsi": "…", "lainnya": "Nihil", "foto": "https://…png" },
    "klimatologi": { "deskripsi": "…" },
    "gempa": { "deskripsi": ["21 kali gempa Hembusan dengan amplitudo 7.8-29.0 mm …"], "grafik": "" },
    "rekomendasi": "…"
  },
  "url": "…",
  "share": { "url": "…", "description": "…", "photo": "…" }
}
```

Seismic data is **free text**, not numbers. `gempa.grafik` is currently always empty.

### 5.3 VEN (Volcano Eruption Notice)

| Endpoint | Parameters | Returns |
|---|---|---|
| `/api/v2/volcano/ven` | `page` | Eruption list, newest first |
| `/api/v2/volcano/ven/{id}` | | One eruption |
| `/api/v2/volcano/ven/latest` | | Latest eruption, any volcano |
| `/api/v2/volcano/ven/filter` | `code` (required), `start_date`, `end_date`, `page` | Date-range search |

| Field | Meaning |
|---|---|
| `id`, `code_ga`, `nama_gunung_api` | Event and volcano identifiers |
| `latitude`, `longitude`, `elevation` | Location |
| `local_date`, `local_time`, `local_datetime`, `time_zone` | Local event time |
| `iso_datetime` | Event time in UTC |
| `tingkat_aktivitas` | Alert level at the time, e.g. `Level III (Siaga)` |
| `deskripsi.visual`, `deskripsi.instrumental` | Observation text |
| `rekomendasi`, `pelapor` | Recommendation, reporter |
| `foto` | Photo URL or `null` |
| `share` | `url`, `description`, `photo` |

### 5.4 VONA (Volcano Observatory Notice for Aviation)

| Endpoint | Parameters | Returns |
|---|---|---|
| `/api/v2/volcano/vona` | `page` | VONA list, newest first |
| `/api/v2/volcano/vona/{uuid}` | | One VONA |
| `/api/v2/volcano/vona/latest` | | Latest VONA |
| `/api/v2/volcano/vona/filter` | `code` (required), `start_date`, `end_date`, `page` | Date-range search |

| Field | Meaning |
|---|---|
| `uuid`, `noticenumber` | Identifiers |
| `issued`, `issued_utc` | Issue time, local and UTC |
| `code_id`, `smithsonian_id`, `volcano` | Volcano identifiers |
| `cu_code`, `prev_code` | Current and previous aviation color code |
| `location` | Coordinates in DMS |
| `vas` | Activity summary |
| `vch_asl`, `vch_summit`, `vch_other` | Ash height. **See the warning in section 6** |
| `type`, `sent` | e.g. `REAL`; whether it was sent to aviation |
| `volcano_information` | `code`, `name`, `latitude`, `longitude`, `elevation` |
| `description`, `remarks`, `share` | Readable summary, notes, sharing links |

### 5.5 Visual and seismic

| Endpoint | Parameters | Returns |
|---|---|---|
| `/api/v2/volcano/visual` | `volcano_code`, `page` (from 0), `size`, `search` | Cameras (CCTV, IRCAM, THERMAL) |
| `/api/v2/volcano/visual/{id}/detail` | | One camera; `id` looks like `KRA:LV93:CCTV:0` |
| `/api/v2/volcano/helicorder` | `volcano_code`, `page` (from 0), `size`, `search` | Seismometers with thumbnail |
| `/api/v2/volcano/helicorder/{scnl}/detail` | | Full-size drum image |

- **Camera fields:** `id`, `volcano_code`, `volcano_name`, `station`, `sensor`, `hit`, `captured_at` (UTC, may be old or `null`), `urls[]`. Each frame URL always returns the same image.
- **Seismometer fields:** `id`, `volcano_code`, `volcano_name`, `scnl`, `station`, `channel`, `network`, `location`, `hit`, `preview.url`.
- Helicorder images refresh every few minutes. A station with no data returns a placeholder image with status 200.

### 5.6 Ground movement (Gerakan Tanah)

| Endpoint | Parameters | Returns |
|---|---|---|
| `/api/v2/ground-movement` | `page` | Response list |
| `/api/v2/ground-movement/{id}` | | Full report |
| `/api/v2/ground-movement/latest` | | Latest full report |
| `/api/v2/ground-movement/filter` | `start_date`, `end_date`, `search`, `province_id`, `city_id`, `page` | Search |

**List fields:** `id`, `judul`, `pelapor`, `local_datetime`, `updated_at`, `time_zone`, `iso_datetime`, `latitude`, `longitude`, `provinsi`, `kabupaten_kota`, `kecamatan`, `kelurahan`, `deskripsi`, `kerentanan`, `rekomendasi`, `url`, `thumbnail`, `share`.

- List text is cut at 300 characters. Fetch by ID for the full text.
- `rekomendasi: null` means the field team is still evaluating.

**Detail shape**
```json
{
  "success": true,
  "data": {
    "laporan": {
      "id": "…", "judul": "…", "pelapor": "…", "peta": null,
      "local_date": "2026-11-25", "local_time": "12-21-00", "local_datetime": "2026-11-25 12:21:00",
      "time_zone": "WIB", "iso_datetime": "2026-11-25T12:21:00+07:00", "updated_at": "Diperbarui pada tanggal …",
      "tingkat_kerentanan": [], "deskripsi": "<p>…</p>",
      "foto_sosialisasi": "https://…", "foto_kejadian": ["https://…"]
    },
    "rekomendasi": ["<p>…</p>"],
    "share": { "url": "…", "description": "…" }
  }
}
```

The detail view has **no latitude, longitude or region fields**, so keep them from the list. `peta` and `tingkat_kerentanan` are not implemented yet.

### 5.7 Earthquake and tsunami (Gempa Bumi)

Covers felt earthquakes and those above magnitude 5.0.

| Endpoint | Parameters | Returns |
|---|---|---|
| `/api/v2/earthquake-tsunami` | `page` | Study list |
| `/api/v2/earthquake-tsunami/{id}` | | One study |
| `/api/v2/earthquake-tsunami/latest` | | Latest study |
| `/api/v2/earthquake-tsunami/filter` | `start_date`, `end_date`, `search` (area), `page` | Search |

| Field | Meaning |
|---|---|
| `id`, `judul` | Identifier, title |
| `local_datetime`, `date` | Event time in WIB (same value) |
| `magnitude`, `kedalaman` | Magnitude, depth in km |
| `latitude`, `longitude`, `lokasi`, `kota_terdekat` | Epicenter and nearest city |
| `intensitas` | MMI intensity or `null` |
| `berpotensi_tsunami` | Boolean |
| `deskripsi`, `rekomendasi` | HTML text |
| `url`, `thumbnail`, `share` | Links; `thumbnail` may be `null` |

These are **published analyses**, not a real-time sensor feed. Do not present them as early warning.

### 5.8 Dashboard aggregates

| Endpoint | Parameters | Returns |
|---|---|---|
| `/api/v2/geohazard-dashboard/gunung-api` | | Volcano count and names per level |
| `/api/v2/geohazard-dashboard/rektek` | | Latest `lapsus`, `gerakan-tanah`, `analisis-geologi`, each with `date`, `context`, `url` |
| `/api/v2/geohazard-dashboard/statistics` | `period` (days, default 1) | `{ "var": 127, "ven": 15, "vona": 11 }` |

### 5.9 Administrative areas

| Endpoint | Returns |
|---|---|
| `/api/v2/area/provinces` | Provinces |
| `/api/v2/area/provinces/{province_id}/cities` | Cities and regencies |
| `/api/v2/area/cities/{city_id}/districts` | Districts |

All return `{ "success": true, "data": [ { "id": "11", "name": "ACEH" } ] }`. IDs are strings.

### 5.10 Geospatial (no token)

| Endpoint | Parameters | Returns |
|---|---|---|
| `/api/public/geohazard/my-location` | `lat` (-11.5 to 6.5), `lng` (94.5 to 141.5) | Region and hazard zones at the point |
| `/api/public/geohazard/map-layer/wms` | WMS parameters | Map tiles, legend or feature info |
| `/api/public/geohazard/map-layer/layers` | | Allowed GeoServer workspaces |

**Location lookup**
```json
{
  "success": true,
  "data": {
    "provinsi": "JAWA TENGAH", "kab_kota": "MAGELANG",
    "volcano": { "namobj": "MERAPI", "indga": 3, "remark": "…" },
    "volcano_advisory": null,
    "ground_movement": { "unsur": "Tinggi", "keterangan": "…" },
    "earthquake": { "kelas": "Kawasan Rawan Bencana Gempabumi Rendah" },
    "tsunami": null
  }
}
```

- A `null` hazard means the point is outside that mapped zone.
- `volcano.indga` is the hazard zone level 1 to 3 (3 is most dangerous). This differs from the alert level 1 to 4.
- `volcano_advisory` is a provisional model. Show its `remark` and never label it as an official hazard zone.

**WMS requirements:** `version=1.1.1`, `srs`, `tiled=true`, tile-aligned `bbox`, `layers=workspace:layer_name`. Use a map library such as Leaflet. Full layer names must be requested from PVMBG.

### 5.11 CAP alerts (XML, no token)

| Endpoint | Returns | Cache |
|---|---|---|
| `/api/public/cap/feed` | Atom feed of latest VONA and VEN | 30 s |
| `/api/public/cap/vona/{noticeNumber}` | One VONA | 6 h |
| `/api/public/cap/vona/latest/{smithsonianId}` | Latest VONA of a volcano | 30 s |
| `/api/public/cap/ven/{uuid}` | One eruption | 6 h |

Main CAP 1.2 fields: `identifier`, `sent`, `status`, `severity`, `urgency`, `certainty`, `effective`, `expires`, `headline`, `description`, `area` (circle and Smithsonian geocode). Eruption alerts also carry `instruction`.

Useful `parameter` values: `aviation_color_code`, `alert_level`, `ash_height_m`, `amplitude_mm`, `duration_s`.

## 6. Data caveats found in the examples

| Issue | Evidence | What to do |
|---|---|---|
| **VONA ash height fields don't match their descriptions** | `vch_asl` holds height **above the summit**. `vch_summit` equals `elevation - vch_asl` (e.g. -243 for Anak Krakatau) | Above summit = `vch_asl`. Above sea level = `elevation + vch_asl`. Ignore `vch_summit` and confirm with PVMBG |
| VAR `url` looks malformed in some examples | Paths such as `/var/KRA/KRA/202612042400` | Build the URL from `code` and `noticenumber` |
| Landslide time differs by 7 hours | The Talaga report shows 10:09 in Highlights and 03:09 in search | Verify before using Highlights times |
| `smithsonian_id` is not unique | WER and HOB share 264250; LWK and LWP share 264180 | Use the PVMBG volcano code as the key |

## 7. Notes for the PRD

These are suggestions, not part of the API documentation.

- **No webhook or push endpoint is documented**, so the system has to poll.
- **Budget:** 5,000 requests a day is about 3.4 per minute on average. One example plan: VEN latest, VONA latest and earthquake latest every 2 minutes (2,160 a day), VAR list and landslide latest every 15 minutes (192 a day).
- **One backend poller:** cache the token and data centrally; dashboards read from your database, not from MAGMA.
- **Cheap triggers:** the public CAP feed needs no token and can signal new eruptions or VONAs.
- **No numeric seismic data or waveforms are provided.** Anomaly detection would need to parse VAR text, count events over time, or analyze helicorder images.
- **Human approval:** keep official levels and recommendations as quoted from PVMBG, and label anything AI-generated as an estimate.
- **Dependency:** access requires a formal request, so apply early or plan a mock data mode.
- **Logging:** detail calls for press releases and landslides increase public view counts, so avoid polling them repeatedly.
