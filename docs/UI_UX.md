# UI_UX.md — Sistem Desain, 8 Stage, Karakter Phandu & Aksesibilitas (PRD v2.0)

Rujukan: `PRD.md` §2–§3, §9. Dokumen ini mengatur tampilan 5 layar inti, matriks 8 Stage,
sinkronisasi karakter Phandu + TTS, dan standar aksesibilitas WCAG 2.1 AA.

---

## 1. Prinsip Desain & 5 Layar Inti

- **Zero-Clutter & On-Point:** Bebas artikel berita panjang, iklan, atau widget dekoratif yang tidak mendukung keputusan evakuasi.
- **5 Tampilan Inti:**
  1. **Welcome & Auth Screen:** Masuk (Login), Daftar (Register 7 field + persetujuan privasi), Lupa Kata Sandi.
  2. **Minimalist Homescreen:** Header ringkas, Karakter Phandu + Bubble Chat + TTS, Baris 8 Stage, dan Kartu Info Singkat Bencana Aktif.
  3. **Interactive Satellite Map:** Leaflet Satellite Hybrid Map + layer posisi user, gunung/radius stage, episentrum gempa, dan titik kumpul/TES terdekat.
  4. **Popup Darurat (2 Fase):** Fase 1 (Timer Evakuasi Nasional + Panduan + Tombol "Saya Sudah Aman") → Fase 2 (Masa Tenggang 5 Menit dengan audio/getar intensif).
  5. **Popup Layar Selamat:** Karakter Phandu (`Completed / Relieved`), Tombol Tunggal "Kirim Situasi ke Kontak Tepercaya" (`wa.me` / `sms:`), dan Statistik Realtime Selamat Lokal per Kabupaten/Kota.

---

## 2. Matriks 8 Stage Perubahan Kondisi Bencana (`PRD.md` §3.3)

Setiap indikator Stage **wajib** menampilkan warna resmi **bersamaan** dengan simbol arah (`↑`, `↓`, `•`, `≈`, `🌊 !`) agar penyandang buta warna tetap mengenali eskalasi atau de-eskalasi:

| Kode Stage | Kategori | Kondisi & Transisi | Warna | Hex | Simbol Badge | Ekspresi Phandu |
|---|---|---|---|---|---|---|
| `STAGE_1` | Gempa Bumi | Tidak Berpotensi Tsunami | Cokelat | `#8B5A2B` | `≈` | `Informing` / `Alert` |
| `STAGE_2` | Gempa Bumi | **Berpotensi Tsunami** | Biru | `#1D4ED8` | `🌊 !` | `Critical Alert` |
| `STAGE_3` | Gunung Api | Normal (Level I) — Stabil / Turun dari Waspada | Hijau | `#16A34A` | `•` / `↓` | `Idle` / `Calm` |
| `STAGE_4` | Gunung Api | Waspada (Level II) — Naik dari Normal | Kuning | `#EAB308` | `↑` | `Informing` |
| `STAGE_5` | Gunung Api | Waspada (Level II) — Turun dari Siaga | Kuning Tua | `#CA8A04` | `↓` | `Informing` |
| `STAGE_6` | Gunung Api | Siaga (Level III) — Naik dari Waspada | Oranye | `#F97316` | `↑` | `Alert` |
| `STAGE_7` | Gunung Api | Siaga (Level III) — Turun dari Awas | Oranye Tua | `#EA580C` | `↓` | `Alert` |
| `STAGE_8` | Gunung Api | **Awas (Level IV)** — Naik dari Siaga / Stabil Awas | Merah | `#DC2626` | `↑ !` | `Critical Alert` |

> Pastikan kontras teks pada latar kuning (`#EAB308`, `#CA8A04`) memakai teks gelap (`#111827`) agar memenuhi kontras ≥ 4.5:1 (WCAG AA).

---

## 3. State Karakter Phandu & Audio TTS

### State Karakter
- `Idle / Calm`: menyapa, kondisi tenang / Normal Level I.
- `Informing`: menyampaikan pembaruan status (Waspada II / gempa non-tsunami) atau tips kesiapsiagaan.
- `Alert`: serius (Siaga III / gempa terasa), mengarahkan kesiapan evakuasi.
- `Critical Alert`: darurat kritis (Awas IV / Gempa Berpotensi Tsunami / Grace Period 5 menit).
- `Guiding`: memandu langkah evakuasi di Popup Darurat Fase 1.
- `Completed / Relieved`: mengapresiasi konfirmasi selamat di Popup Layar Selamat + saran pasca-evakuasi resmi.
- `Uncertain / Stale`: data kedaluwarsa (`Offline Data Lama`), meminta pengguna cek sumber resmi PVMBG/BMKG/BPBD.

### Aturan Interaksi & Web Speech API (`id-ID`)
1. **Bubble Chat Sinkron:** Setiap kalimat TTS wajib tampil utuh di dalam *Bubble Chat* tepat di atas karakter Phandu.
2. **Klik Karakter Phandu:** Mengklik karakter menjalankan siklus state (sprite/animasi + ekspresi + dialog/TTS): sapaan → ringkasan kondisi → tips kesiapsiagaan singkat.
3. **Klik Kartu/Ikon Bencana:** Wajib memanggil `window.speechSynthesis.cancel()` terlebih dahulu sebelum membacakan penjelasan bencana baru agar audio tidak bertumpuk.
4. **Autoplay Browser:** Gunakan tap tombol di Welcome Screen atau ketukan pertama di Homescreen untuk menginisialisasi `AudioContext` / `speechSynthesis`. Bila perangkat dalam mode senyap atau TTS diblokir, *Bubble Chat* tetap tampil penuh.

---

## 4. Komponen Wajib & Penanda Visual

- **`<Attribution />`:** Selalu tampil pada informasi bencana — memuat `"Sumber: MAGMA Indonesia, PVMBG"`, waktu terbit/pembaruan WIB, dan `"PHANDU bukan kanal peringatan resmi PVMBG."`
- **`<ConnectionBadge />`:** Menampilkan `Live` atau `Offline Data Lama` (+ waktu sinkronisasi terakhir bila stale/offline).
- **`<SimulationBanner />`:** Penanda visual **`[SIMULASI DEMO]`** yang kontras di atas layar saat mode demo juri aktif.
- **`<EmergencyPopup />`:** Menampilkan jarak ke batas aman, countdown Fase 1 (`MM:SS`) / Grace Period Fase 2 (`05:00`), langkah evakuasi resmi, dan tombol besar **"Saya Sudah Aman"**.

---

## 5. Checklist Aksesibilitas (Per Layar)

- [ ] Target sentuh tombol dan kartu interaktif **≥ 48×48px** dengan jarak antar tombol ≥ 8px.
- [ ] Kontras teks ≥ 4.5:1 (AA), elemen non-teks & badge stage ≥ 3:1.
- [ ] Semua 8 Stage disertai simbol arah (`↑`, `↓`, `•`, `≈`, `🌊 !`) dan `aria-label`.
- [ ] Setiap audio TTS memiliki *Bubble Chat* teks yang identik dan tombol Mute/Unmute.
- [ ] `prefers-reduced-motion: reduce` menghentikan animasi dekoratif tanpa menyembunyikan perubahan status.
- [ ] Teruji di viewport mobile sempit (`360px`) maupun desktop tanpa elemen yang saling menutupi.

---

## 6. Design System Tokens (Referensi Tailwind `apps/web`)

Token berikut diambil langsung dari prototipe UI/UX PHANDU (mobile `max-w-[390px]` & desktop responsive):

- **Font:** `Plus Jakarta Sans` (`display`, `headline`, `title`, `body`, `label`), `Spline Sans Mono` (`mono` / `mono-timer` dengan `tabular-nums`), dan `Material Symbols Outlined` untuk ikon.
- **Brand & Surface:**
  - `brand-navy`: `#0F2A4A` (`on-brand-navy`: `#FFFFFF`), `accent-teal`: `#14B8A6` (`on-accent-teal`: `#042F2E`)
  - `light-background`: `#F8FAFC`, `light-surface`: `#FFFFFF`, `light-surface-container-low`: `#F1F5F9`, `light-surface-container`: `#E2E8F0`
  - `light-on-surface`: `#0F172A`, `light-on-surface-variant`: `#475569`, `light-outline-variant`: `#CBD5E1`
  - `emergency-dark`: `#7F1D1D`, `emergency-void`: `#0F0A0A`
- **Token 8 Stage + Container:**
  - `stage-1`: `#8B5A2B` (`stage-1-container`: `#F5EBE0`, `on-stage-1-container`: `#5C3A1B`)
  - `stage-2`: `#1D4ED8` (`stage-2-container`: `#DBEAFE`, `on-stage-2-container`: `#1E3A8A`)
  - `stage-3`: `#16A34A` (`stage-3-container`: `#DCFCE7`, `on-stage-3-container`: `#14532D`)
  - `stage-4`: `#EAB308` (`stage-4-container`: `#FEF9C3`, `on-stage-4-container`: `#713F12`)
  - `stage-5`: `#CA8A04` (`stage-5-container`: `#FEF08A`, `on-stage-5-container`: `#713F12`)
  - `stage-6`: `#F97316` (`stage-6-container`: `#FFEDD5`, `on-stage-6-container`: `#7C2D12`)
  - `stage-7`: `#EA580C` (`stage-7-container`: `#FED7AA`, `on-stage-7-container`: `#7C2D12`)
  - `stage-8`: `#DC2626` (`stage-8-container`: `#FEE2E2`, `on-stage-8-container`: `#7F1D1D`)
- **Radius & Spacing:** `card: 20px`, `pill: 999px`, `md: 14px`, `lg: 16px`; `page-margin: 20px`, `section: 32px`, `gutter-xs/sm/md/lg/xl: 4/8/12/16/24px`.
- **Catatan Aksesibilitas & Kepatuhan:**
  - Pastikan kontras teks pada tombol hijau `bg-stage-3` (`#16A34A`) menggunakan `#FFFFFF` (atau `#0F172A` / `#272727` sesuai uji kontras ≥ 4.5:1).
  - Pada Homescreen & Peta, pastikan `<Attribution />` (`MAGMA Indonesia, PVMBG` + waktu pembaruan + `"PHANDU bukan kanal peringatan resmi PVMBG."`) tetap tampil sesuai `AGENTS.md` §5.3.
