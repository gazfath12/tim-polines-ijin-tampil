# Fitur Tambahan — Integrasi Peta & Koordinat di Beranda Siaga

**Status:** Approved Change Request (Tambahan di luar `PRD.md` v2.0 awal)  
**Tanggal:** 13 Desember 2026  
**Tujuan:** Dokumen komunikasi perubahan untuk **AI Agent**, **Backend (`apps/api`)**, dan **Frontend (`apps/web`)** agar memahami penyesuaian alur Peta Satelit & Koordinat Bencana pada Beranda (`/home`).

---

## 1. Latar Belakang Perubahan

Pada `PRD.md` v2.0 awal:
- Peta Satelit hanya berada di layar terpisah (`/map`) dan belum ditampilkan/terhubung langsung dari kartu bencana di Beranda (`/home`).
- Payload `GET /api/v1/homescreen` sebelumnya hanya dirancang membawa teks ringkas (nama, wilayah, status, magnitudo) tanpa **koordinat sumber bencana (`latitude`, `longitude`)**.

Pada implementasi UI terbaru:
- Peta (atau *mini-map preview* / kartu bencana interaktif) **ditampilkan dan dapat diklik langsung dari Beranda (`/home`)** untuk membuka Peta Satelit (`/map`) yang langsung terfokus pada titik koordinat bencana tersebut.

---

## 2. Kontrak Perubahan Backend (`apps/api` — Express.js + Supabase)

### A. Penambahan Koordinat pada `GET /api/v1/homescreen`
Backend wajib mengekstrak koordinat dari kolom PostGIS `disaster_events.epicentre_or_peak` (`ST_Y(epicentre_or_peak::geometry) AS latitude`, `ST_X(epicentre_or_peak::geometry) AS longitude`) dan menyertakannya pada setiap objek bencana di `/api/v1/homescreen`:

```json
{
  "volcanoes": [
    {
      "id": "uuid",
      "title": "Gunung Merapi",
      "region": "DI Yogyakarta - Sleman",
      "stage_code": "STAGE_4",
      "hazard_radius_km": 3.0,
      "coordinates": {
        "latitude": -7.5407,
        "longitude": 110.4457
      },
      "simplified_tts_script": "..."
    }
  ],
  "earthquakes": [
    {
      "id": "uuid",
      "title": "Gempa M 5.2, Gunungkidul, kedalaman 10 km",
      "stage_code": "STAGE_1",
      "hazard_radius_km": 50.0,
      "coordinates": {
        "latitude": -8.0300,
        "longitude": 110.6100
      },
      "simplified_tts_script": "..."
    }
  ]
}
```

### B. Fokus Event pada `GET /api/v1/map/satellite-layers`
- Mendukung query opsional `?event_id=<uuid>` (atau frontend membaca `lat`, `lng`, `eventId` dari URL `/map?lat=...&lng=...&eventId=...`).
- Tetap mengembalikan koordinat sumber bencana, `hazard_radius_km`, warna Stage (`STAGE_1`..`STAGE_8`), dan daftar `evacuation_shelters` terdekat.

> **Guardrail MAGMA:** Koordinat yang dikirim wajib sama persis dengan data resmi MAGMA Open API v2 (dilarang mengubah atau membulatkan angka koordinat bencana resmi).

---

## 3. Kontrak Perubahan Frontend (`apps/web` — Next.js)

1. **Beranda (`/home`):**
   - Menampilkan kartu bencana / *map preview* yang dapat diklik sesuai UI.
   - Saat kartu/item bencana diklik:
     - Tetap memanggil `window.speechSynthesis.cancel()` dan membacakan TTS (`id-ID`) jika pengguna memilih aksi dengar, **dan**
     - Menyediakan navigasi langsung ke `/map?lat=<lat>&lng=<lng>&eventId=<id>` agar peta langsung *pan & zoom* ke lokasi bencana yang dipilih.
2. **Peta Satelit (`/map`):**
   - Membaca parameter `lat`, `lng`, dan `eventId` dari URL untuk memusatkan viewport Leaflet ke titik koordinat bencana terkait.
   - Tetap merender `<Attribution />` (`MAGMA Indonesia, PVMBG`).
