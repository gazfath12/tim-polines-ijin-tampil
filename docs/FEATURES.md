# FEATURES.md — Registry Fitur PHANDU (PRD v2.0)

Sumber: `PRD.md` (v2.0 — 11 Des 2026). **Jangan menambah fitur/status di luar registry ini tanpa
memperbarui dokumen ini dan `PRD.md`.** Sebut ID fitur di rencana, branch, commit, dan PR.

Legenda prioritas: **P0** wajib demo MVP · **P1** pengembangan pasca-hackathon.
Status awal fitur implementasi: `TODO` (ubah ke `DONE` setelah acceptance criteria + test lulus).

---

## P0 — Wajib Berfungsi Penuh (Core MVP)

### F1 — Welcome Screen & Sistem Autentikasi Lengkap
- **Rujukan:** `PRD.md` §3.1, §5 (`USERS`), §6 (`/api/v1/auth/*`).
- **Endpoint:** `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/forgot-password`.
- **Acceptance:**
  - Welcome Screen memuat tombol Masuk, Daftar, dan tautan Lupa Kata Sandi.
  - Registrasi memvalidasi 7 field wajib: `full_name` (3–100), `nik` (16 digit valid), `gender` (`L`/`P`), `birth_date` (menghitung umur dinamis untuk klasifikasi `<12` atau `>=60`), `phone_number`, `emergency_contact_phone` (`!== phone_number`), `password` (min 8 karakter), serta checkbox persetujuan privasi eksplisit.
  - `nik` disimpan terenkripsi AES-256 (`nik_encrypted`) + `nik_hash` (SHA-256); `password` di-hash bcrypt.
  - Persistent session berumur 30 hari + *encrypted local profile cache* di PWA.
  - Forgot Password berfungsi via verifikasi Nomor Telepon + OTP atau Nomor Telepon + 4 digit akhir NIK + Tanggal Lahir (mode demo MVP).
- **Test:** validasi 7 field, tolak `emergency_contact_phone === phone_number`, enkripsi/hash NIK, persistent login, reset password.

### F2 — Minimalist Homescreen, Karakter Interaktif "Phandu" & TTS
- **Rujukan:** `PRD.md` §3.2, §6 (`GET /api/v1/homescreen`, `GET /api/v1/disasters/{id}/tts`).
- **Acceptance:**
  - Prinsip **zero-clutter**: hanya Header ringkas (status koneksi `Live`/`Offline Data Lama`, Mute/Unmute, nav Peta Satelit & Profil), Karakter Phandu + Bubble Chat, Baris 8 Stage, dan Kartu Info Singkat Bencana Aktif.
  - Bubble Chat tampil sinkron di atas Phandu bersama suara Web Speech API (`id-ID`).
  - Klik karakter Phandu memutar siklus state (sprite/animasi + ekspresi + dialog/TTS: sapaan → ringkasan kondisi → tips kesiapsiagaan singkat).
  - Kartu Bencana Aktif menampilkan ringkasan Gunung Api (Nama, Provinsi, Kab/Kota, Status + arah naik/turun) dan Gempa Bumi (Lokasi Episentrum + kedalaman ringkas, Magnitudo, Potensi Tsunami).
  - Klik kartu/ikon bencana memanggil `speechSynthesis.cancel()`, mengubah ekspresi Phandu, menampilkan teks di Bubble Chat, dan membacakan TTS.
  - Ketukan pertama di Welcome/Homescreen membuka kunci `AudioContext` / Speech API; jika audio diblokir/mute, Bubble Chat tetap tampil penuh.
- **Test:** state cycle Phandu, `speechSynthesis.cancel()` saat pindah klik bencana, sinkronisasi teks & TTS, zero-clutter layout.

### F3 — Matriks 8 Stage Perubahan Kondisi Bencana
- **Rujukan:** `PRD.md` §3.3.
- **Acceptance:**
  - Memetakan setiap pembaruan MAGMA ke `STAGE_1` .. `STAGE_8` dengan warna hex resmi dan simbol badge pembeda arah:
    - `STAGE_1` Gempa Non-Tsunami (`#8B5A2B`, `≈`)
    - `STAGE_2` Gempa Potensi Tsunami (`#1D4ED8`, `🌊 !`)
    - `STAGE_3` Gunung Normal I Stabil/Turun (`#16A34A`, `•` / `↓`)
    - `STAGE_4` Gunung Waspada II Naik (`#EAB308`, `↑`)
    - `STAGE_5` Gunung Waspada II Turun (`#CA8A04`, `↓`)
    - `STAGE_6` Gunung Siaga III Naik (`#F97316`, `↑`)
    - `STAGE_7` Gunung Siaga III Turun (`#EA580C`, `↓`)
    - `STAGE_8` Gunung Awas IV Naik/Stabil (`#DC2626`, `↑ !`)
  - Ekspresi Phandu otomatis mengikuti tabel pemetaan Stage (`Idle/Calm`, `Informing`, `Alert`, `Critical Alert`).
- **Test:** unit test pemetaan transisi level sebelumnya vs terbaru ke `STAGE_1`..`STAGE_8` dan warna/badge/ekspresi.

### F4 — Integrasi Terpusat MAGMA API v2 & Deteksi Zona Bahaya Geospasial
- **Rujukan:** `PRD.md` §3.4, §4.2, §6 (`POST /api/v1/locations/heartbeat`).
- **Acceptance:**
  - Seluruh kredensial (`MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, Bearer token) hanya di backend; tidak pernah terekspos ke `apps/web`.
  - Token login MAGMA disimpan di Cloudflare KV `MAGMA_CACHE` (maks 1 login sukses/jam); polling terpusat ≥ 15–30 detik (tidak pernah < 3 detik); mematuhi kuota 60 req/menit dan 5.000 req/hari; menangani 401/403/429 dengan aman. Mode `MAGMA_MODE=mock` berjalan penuh dengan fixture di `apps/worker/fixtures/`.
  - Penentu utama zona bahaya memakai jarak geospasial (`PostGIS ST_DWithin` / Haversine) dari sumber bencana/KRB lintas batas administratif kabupaten/provinsi; kesamaan kabupaten hanya filter sekunder banner kewaspadaan wilayah.
  - Radius Merapi: Level I (`0–1 km`), II (`≤ 3 km`), III (`≤ 5–7 km` KRB III), IV (`≤ 15–20 km`), atau nilai radius resmi terbaru dari payload MAGMA bila tersedia.
  - Radius Gempa/Tsunami: Non-Tsunami (`≤ 50 km` M 5.0–5.9 / `≤ 150 km` M ≥ 6.0 — panduan penyelamatan tanpa timer relawan); Tsunami (`≤ 3 km` garis pantai / elevasi `< 20 mdpl` di kabupaten pesisir terdampak — Popup Darurat Kritis).
- **Test:** geofencing `ST_DWithin` lintas batas Sleman-Magelang-Boyolali-Klaten, radius Merapi I–IV, radius gempa/tsunami, mock poller & rate-limit guard.

### F5 — Interactive Satellite Map & Notifikasi Keamanan
- **Rujukan:** `PRD.md` §3.4, §3.5, §6 (`GET /api/v1/map/satellite-layers`).
- **Acceptance:**
  - Peta Leaflet menggunakan Satellite Hybrid Map (*Esri World Imagery + Reference/Labels*) dengan fallback cached tiles ringan saat koneksi lambat/offline.
  - Menampilkan 4 layer geospasial: marker lokasi realtime user, marker gunung api + radius zona bahaya berwarna sesuai Stage, titik episentrum gempa terkini, dan titik kumpul/barak pengungsian/TES terdekat di pilot DIY.
  - Pengguna di dalam zona bahaya menerima notifikasi keamanan prioritas tinggi (bunyi + getar + push notification); klik notifikasi langsung membuka **Popup Darurat**.
- **Test:** endpoint `/api/v1/map/satellite-layers`, render layer Leaflet, fallback offline tiles, klik push notification → rute Popup Darurat.

### F6 — Popup Darurat 2 Fase, Timer Evakuasi Nasional & Dead-Man's Switch
- **Rujukan:** `PRD.md` §3.6, §6 (`GET /api/v1/evacuation/active`, `POST /api/v1/evacuation/{sessionId}/confirm-safe`, `GET /api/v1/volunteer/rescue-feed`).
- **Acceptance:**
  - Aktif untuk `STAGE_8` (Awas), `STAGE_6` (Siaga KRB III/rentan), atau `STAGE_2` (Potensi Tsunami) saat user di dalam radius.
  - **Fase 1:** Menampilkan status bencana, jarak ke batas aman, langkah evakuasi resmi, tombol **"Saya Sudah Aman"**, dan timer $T_{\text{evak}}$:
    - $v_{\text{user}} = 0{,}75\text{ m/s}$ (umur `<12` atau `>=60`), $1{,}00\text{ m/s}$ (dewasa `12..59`).
    - $d_{\text{keluar}} = \max(0, R_{\text{bahaya}} - d_{\text{user}})$.
    - $T_{\text{evak}} = \min(T_{\text{plafon}}, \max(10\text{ menit}, \lceil d_{\text{keluar}} / v_{\text{user}} \rceil))$ dengan plafon `20m` (Tsunami & Awas `<7 km`), `35m` (Awas `7–20 km`), `45m` (Siaga KRB III).
  - **Fase 2 (Grace Period 5 Menit):** Saat $T_{\text{evak}} = 00:00$, masuk masa tenggang 5 menit dengan audio/getar intensif.
  - Klik **"Saya Aman"** (Fase 1/2): mencatat `SAFE_EVACUATED` (jika GPS di luar radius) atau `SAFE_AT_SHELTER` (jika GPS masih di dalam radius), menghentikan job dispatch, dan membuka Popup Layar Selamat. Wajib cek kepemilikan sesi (anti-BOLA).
  - **Server-Side Dead-Man's Switch:** Aplikasi mengirim GPS heartbeat tiap 45 detik; bila `T_evak + 5 menit` habis tanpa konfirmasi (meski HP mati/offline), cron `apps/worker` memanggil RPC Supabase `process_expired_evacuations()` untuk mengubah status menjadi **`UNCONFIRMED_NEED_RESCUE`** (dilarang melabeli "Meninggal/Tidak Selamat") dan meneruskan paket data darurat ke `/api/v1/volunteer/rescue-feed`.
- **Test:** kalkulasi timer semua skenario umur & jarak, konfirmasi aman di dalam vs luar radius, BOLA check, dan eksekusi RPC `process_expired_evacuations()` saat timeout.

### F7 — Popup Layar Selamat (Post-Confirmation Screen)
- **Rujukan:** `PRD.md` §3.7, §6 (`GET /api/v1/stats/safe-count?regency={nama}`).
- **Acceptance:**
  - Hanya memuat 3 elemen fokus:
    1. Karakter Phandu (`Completed / Relieved`) + *bubble chat* & TTS saran pasca-evakuasi resmi.
    2. Satu tombol aksi tunggal **"Kirim Situasi ke Kontak Tepercaya"** yang mengambil `emergency_contact_phone` dan membuka WhatsApp Deep Link (`wa.me`) dengan fallback `sms:` URI + log server berisi pesan terformat standar (`Nama`, `Nama Bencana`, `Tautan Koordinat`, `Waktu WIB`).
    3. Statistik realtime lokal: **"Jumlah Pengguna Terkonfirmasi Selamat di [Kabupaten/Kota]: [X] Orang"** + stempel waktu pembaruan terakhir.
- **Test:** format link `wa.me`/`sms:`, tampilan 3 elemen fokus, update realtime `/api/v1/stats/safe-count`.

### F8 — PWA, Offline Resilience & Atribusi Global
- **Rujukan:** `PRD.md` §1, §3.2, §3.5, §7, §9.
- **Acceptance:**
  - PWA installable (`manifest.webmanifest`, ikon, Service Worker untuk shell + panduan + cache data terakhir + Web Push).
  - Offline/gangguan jaringan menampilkan status `Offline Data Lama` tanpa mengklaim data sebagai realtime.
  - Setiap informasi bencana mencantumkan sumber `MAGMA Indonesia, PVMBG`, waktu pembaruan, dan disclaimer non-kanal-resmi; tanpa logo PVMBG/ESDM/Badan Geologi.
- **Test:** build SW, manifest valid, rendering atribusi & disclaimer.

### F9 — Mode Simulasi Demo (`[SIMULASI DEMO]`)
- **Rujukan:** `PRD.md` §8, §9.
- **Acceptance:**
  - Tombol pemicu khusus juri/penguji untuk mensimulasikan perubahan status Gunung Merapi ke Level IV (`STAGE_8` Awas) atau Gempa Tsunami (`STAGE_2`) beserta percepatan timer (`15 detik` Fase 1 + `10 detik` Grace Period).
  - `POST /api/v1/demo/trigger-disaster` membuat event demo ber-ID `DEMO-*` dengan `is_demo=true` dan sesi evakuasi pengguna secara langsung; `POST /api/v1/demo/reset` membersihkan event & sesi demo.
  - Terisolasi dari data produksi MAGMA (worker hanya menulis ID resmi) dan selalu menampilkan badge/penanda visual **`[SIMULASI DEMO]`**; payload menyertakan `is_demo`/`isDemo` di Homescreen, Peta, TTS, Heartbeat, Popup, dan Rescue Feed.
- **Test:** trigger simulasi tidak menimpa record resmi MAGMA, timer demo `15s`/`10s`, heartbeat tidak membuka ulang sesi demo yang sudah aman, badge `[SIMULASI DEMO]` tampil di Homescreen/Popup/Map.

---

## P1 — Pengembangan Pasca-Hackathon

| ID | Fitur | Deskripsi Ringkas |
|---|---|---|
| `F10` | Dashboard Komando Relawan / BPBD | Peta *heatmap* titik `UNCONFIRMED_NEED_RESCUE` dan manajemen triase lapangan |
| `F11` | WhatsApp Business / SMS Gateway Server | Pengiriman pesan otomatis ke kontak darurat dari sisi server tanpa klik manual |
| `F12` | Educational Corner & Conversational Q&A | Modul literasi bencana mandiri dan tanya-jawab terpandu |
