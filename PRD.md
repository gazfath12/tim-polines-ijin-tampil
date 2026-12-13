# PHANDU — Product Requirements Document (PRD) & Technical Specification (v2.0)

**Tagline:** Teman Siaga, Panduan Saat Bencana.

| Parameter | Spesifikasi |
| :--- | :--- |
| **Nama Produk** | PHANDU |
| **Jenis Produk** | Progressive Web App (PWA) — Mobile-First, Installable |
| **Kategori** | Geological Disaster Resilience & Emergency Evacuation Companion |
| **Sumber Data Utama** | MAGMA Indonesia Open API v2 (`https://vsi.esdm.go.id/data/api`) — PVMBG Badan Geologi |
| **Cakupan Data** | Monitoring Nasional (Indonesia) & Geofencing Evakuasi Presisi Pilot DI Yogyakarta (Gunung Merapi & Gempa/Tsunami) |
| **Versi Dokumen** | 2.0 (Core Flow Revision — AI Implementation Blueprint) |
| **Status Dokumen** | Approved — Ready for Development |
| **Tanggal Pembaruan** | 11 Desember 2026 |

> **Dokumen Terkait:** Aturan wajib agen AI ada di [`AGENTS.md`](AGENTS.md). Detail registry fitur ada di [`docs/FEATURES.md`](docs/FEATURES.md), arsitektur di [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), endpoint MAGMA di [`docs/MAGMA_API.md`](docs/MAGMA_API.md), dan pola backend di [`docs/BACKEND_PATTERNS.md`](docs/BACKEND_PATTERNS.md).

---

## 1. Ringkasan Produk & Tujuan Utama

**PHANDU** adalah aplikasi **Progressive Web App (PWA)** kesiapsiagaan dan pendamping evakuasi bencana geologi (gunung api dan gempa bumi/tsunami) berbasis data resmi **MAGMA Indonesia Open API v2**.

PHANDU menerjemahkan data vulkanologi dan seismologi yang teknis menjadi antarmuka visual yang **minimalis (*on-point*)**, dipandu oleh **karakter interaktif ("Phandu")** dengan *bubble chat* dan suara **Text-to-Speech (TTS)**, serta dilengkapi **sistem deteksi zona bahaya otomatis**, **timer evakuasi berbasis standar nasional**, dan **pelaporan status keselamatan terintegrasi untuk relawan serta kontak darurat**.

> **Batasan Sistem (Non-Goals):**
> 1. PHANDU **bukan** alat prediksi gempa bumi dan **bukan** pengganti sirene/arahan resmi BNPB, BPBD, BMKG, atau PVMBG.
> 2. Sistem **dilarang** mengubah angka magnitudo, titik koordinat, atau tingkat status resmi dari MAGMA Indonesia.
> 3. Sistem **dilarang** melabeli pengguna sebagai "Meninggal/Tidak Selamat" secara medis; pengguna yang melewati batas waktu konfirmasi dilabeli **`UNCONFIRMED_NEED_RESCUE`** (Belum Terkonfirmasi — Prioritas Pengecekan Relawan).

---

## 2. Arsitektur Informasi & Struktur Layar (UI Flow)

Aplikasi dirancang dengan prinsip **zero-clutter** (bebas informasi berlebih) dan terdiri dari **5 tampilan inti**:

```mermaid
flowchart TD
    A["1. Welcome & Auth Screen"] -->|"Login / Register Berhasil"| B["2. Minimalist Homescreen"]
    A -->|"Lupa Sandi"| A1["Reset Password Flow"]
    B -->|"Navigasi Peta"| C["3. Interactive Satellite Map"]
    B -->|"Klik Ikon Bencana / Karakter"| B1["Bubble Chat + Audio TTS"]
    D["Trigger Update MAGMA + User di Zona Bahaya"] -->|"Push Notif Diklik / Auto-Trigger"| E["4. Popup Darurat (2 Fase)"]
    E -->|"Fase 1 & 2: Klik 'Saya Aman'"| F["5. Popup Layar Selamat"]
    E -->|"Timer + Grace Period 5m Habis"| G["Auto-Dispatch Data Lokasi Terakhir ke Relawan"]
    F -->|"1-Tap Action"| H["Kirim Situasi ke Kontak Darurat + Statistik Selamat Lokal"]
```

---

## 3. Spesifikasi Fungsional & Core User Flow

### 3.1 Welcome Screen & Sistem Autentikasi (P0)
Seluruh akses masuk aplikasi berpusat pada **Welcome Screen** yang memuat tombol **Masuk (Login)**, **Daftar (Register)**, dan tautan **Lupa Kata Sandi**. Data akun merupakan identitas utama pengguna untuk keperluan triase/rekapitulasi evakuasi relawan saat pengguna berada di zona bahaya.

#### Field Registrasi Wajib:
| Field | Tipe Input / Format | Kegunaan Sistem |
| :--- | :--- | :--- |
| `full_name` | String (3–100 karakter) | Identitas pengguna pada rekap evakuasi & pesan kontak darurat. |
| `nik` | Numerik (16 digit valid) | Identifikasi unik warga terdampak bagi relawan/BPBD (wajib dienkripsi AES-256 di database). |
| `gender` | Enum (`L`, `P`) | Data demografi triase korban/pengungsi. |
| `birth_date` / `age` | Date (`YYYY-MM-DD`) / Integer | Menghitung **Umur** secara dinamis untuk klasifikasi kelompok rentan (anak <12 thn / lansia ≥60 thn) dan kalibrasi kecepatan timer evakuasi. |
| `phone_number` | String (`+62...` / `08...`) | Nomor kontak aktif pengguna & kredensial login. |
| `emergency_contact_phone` | String (`+62...` / `08...`) | Nomor kontak tepercaya/keluarga (tidak boleh sama dengan `phone_number`). |
| `password` | String (Min. 8 karakter, hash bcrypt) | Keamanan autentikasi akun. |

#### Ketentuan Teknis Auth & Sesi:
* **Persistent Session:** Token autentikasi disimpan berumur panjang (30 hari) disertai *encrypted local profile cache* di PWA agar pengguna tidak ter-logout saat darurat bencana.
* **Lupa Kata Sandi (Forgot Password):** Mendukung pemulihan kata sandi menggunakan verifikasi Nomor Telepon + OTP (atau kombinasi Nomor Telepon + 4 digit akhir NIK + Tanggal Lahir pada lingkungan demo MVP tanpa SMS gateway berbayar).
* **Persetujuan Privasi (Explicit Consent):** Saat registrasi, terdapat kotak centang persetujuan bahwa data profil dan lokasi terakhir akan diteruskan secara otomatis kepada relawan resmi apabila pengguna terdeteksi berada di zona bahaya dan tidak merespons hingga batas waktu evakuasi habis.

---

### 3.2 Minimalist Homescreen & Karakter Interaktif "Phandu" (P0)
Homescreen wajib bersifat **on-point** dan **hanya** menampilkan komponen esensial berikut (tanpa artikel panjang, berita luar, atau widget dekoratif yang mengganggu):
1. **Header Ringkas:** Indikator status koneksi (*Live / Offline Data Lama*), tombol *Mute/Unmute Audio*, dan navigasi menuju **Peta Satelit** serta **Profil**.
2. **Area Karakter Interaktif "Phandu" + Bubble Chat:**
   * Karakter animasi berada di pusat perhatian visual.
   * Saat menyampaikan sambutan atau pembaruan bencana geologi (perubahan status gunung api di Indonesia dan gempa bumi terkini beserta potensi tsunami), **Bubble Chat** muncul tepat di atas karakter secara sinkron dengan pemutaran suara **Text-to-Speech (TTS)**.
   * **Interaksi Klik Karakter:** Ketika pengguna mengklik karakter Phandu, *state* karakter berubah secara terstruktur meliputi **sprite/animasi**, **ekspresi wajah**, dan **teks dialog/suara** (siklus sapaan → ringkasan kondisi → tips kesiapsiagaan singkat).
3. **Baris Indikator 8 Stage Kondisi Bencana Terkini (Realtime):** Menampilkan status bencana aktif dengan kode warna dan ikon arah transisi.
4. **Kartu Informasi Singkat Bencana Aktif (Di Bawah Indikator Stage):**
   * **Jika Gunung Api:** Nama Gunung, Provinsi, Kabupaten/Kota terdampak, dan Status Terkini (beserta arah kenaikan/penurunan).
   * **Jika Gempa Bumi:** Lokasi Episentrum (koordinat/wilayah & kedalaman ringkas), Kekuatan Gempa (Magnitudo), dan Status Potensi Tsunami (`Berpotensi Tsunami` / `Tidak Berpotensi Tsunami`).
   * **Interaksi Klik Ikon/Item Bencana:** Saat pengguna mengklik salah satu ikon/kartu bencana (misal: kejadian gempa di Gunungkidul), sistem menghentikan audio yang sedang berjalan (`speechSynthesis.cancel()`), mengubah ekspresi Phandu, menampilkan penjelasan singkat pada *bubble chat*, dan membacakannya melalui **Text-to-Speech**.

> **Penanganan Kebijakan Autoplay Browser:** Browser modern memblokir suara otomatis tanpa interaksi awal. Ketukan tombol pada *Welcome Screen* atau ketukan pertama di *Homescreen* digunakan untuk menginisialisasi `AudioContext` / `Web Speech API`. Jika audio terblokir atau perangkat dalam mode senyap, *Bubble Chat* tetap tampil penuh sebagai jaminan aksesibilitas.

---

### 3.3 Matriks 8 Stage Perubahan Kondisi Bencana (P0)
Setiap pembaruan data dari MAGMA dipetakan secara *realtime* ke dalam **8 Stage Kondisi Bencana** dengan warna khusus dan **ikon pembeda arah transisi** (`↑` Eskalasi/Naik, `↓` De-eskalasi/Turun, `•` Stabil) agar pengguna—termasuk penyandang buta warna parsial—dapat langsung mengenali apakah kondisi memburuk atau membaik:

| Kode Stage | Kategori | Kondisi & Transisi Status | Warna Indikator | Hex Reference | Simbol Badge | Ekspresi Phandu |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`STAGE_1`** | Gempa Bumi | Gempa Bumi — **Tidak Berpotensi Tsunami** | **Cokelat** | `#8B5A2B` | `≈` | `Informing` / `Alert` |
| **`STAGE_2`** | Gempa Bumi | Gempa Bumi — **Berpotensi Tsunami** | **Biru** | `#1D4ED8` | `🌊 !` | `Critical Alert` |
| **`STAGE_3`** | Gunung Api | Status **Normal (Level I)** — Stabil atau **Turun dari Waspada** | **Hijau** | `#16A34A` | `•` / `↓` | `Idle` / `Calm` |
| **`STAGE_4`** | Gunung Api | Status **Waspada (Level II)** — **Naik dari Normal** | **Kuning** | `#EAB308` | `↑` | `Informing` |
| **`STAGE_5`** | Gunung Api | Status **Waspada (Level II)** — **Turun dari Siaga** | **Kuning** | `#CA8A04` | `↓` | `Informing` |
| **`STAGE_6`** | Gunung Api | Status **Siaga (Level III)** — **Naik dari Waspada** | **Oranye** | `#F97316` | `↑` | `Alert` |
| **`STAGE_7`** | Gunung Api | Status **Siaga (Level III)** — **Turun dari Awas** | **Oranye** | `#EA580C` | `↓` | `Alert` |
| **`STAGE_8`** | Gunung Api | Status **Awas (Level IV)** — **Naik dari Siaga** (atau Stabil Awas) | **Merah** | `#DC2626` | `↑ !` | `Critical Alert` |

---

### 3.4 Logika Deteksi Zona Bahaya & Standar Radius Bencana (P0)

Ketika status bencana diperbarui oleh backend dari MAGMA API, sistem mengevaluasi posisi pengguna terhadap bencana menjadi **2 kondisi**:
1. **Kondisi Di Luar Zona Bahaya:** Pengguna hanya menerima pembaruan visual warna stage dan ringkasan di *Homescreen* tanpa memicu popup evakuasi darurat.
2. **Kondisi Di Dalam Zona Bahaya:** Sistem memicu **Notifikasi Keamanan Prioritas Tinggi** (bunyi + getar + push notification) dan langsung menampilkan **Popup Darurat**. Jika notifikasi diklik dari luar aplikasi, pengguna langsung diarahkan ke **Popup Darurat**.

> **Koreksi Logika Geospasial (Radius Fisik vs Batas Administratif):**
> Bencana geologi melintasi batas kabupaten/provinsi (contoh: puncak Gunung Merapi berbatasan langsung dengan Sleman-DIY, Magelang, Boyolali, dan Klaten-Jateng; episentrum gempa juga sering berada di lepas pantai/laut). Oleh karena itu:
> * **Penentu Utama Zona Bahaya (Primary Trigger):** Jarak radius geospasial (`PostGIS ST_DWithin` / Haversine) dari titik sumber bencana atau irisan poligon Kawasan Rawan Bencana (KRB), **tanpa dibatasi harus satu kabupaten yang sama**.
> * **Penentu Kewaspadaan Regional (Secondary Filter):** Kesamaan Kabupaten/Provinsi digunakan untuk menampilkan *banner* informasi kewaspadaan wilayah apabila pengguna berada di kabupaten terdampak namun di luar radius evakuasi wajib.

#### A. Parameter Radius Zona Bahaya Gunung Merapi (Standar PVMBG / BPPTKG & Permen ESDM No. 15/2011)
Sistem menggunakan nilai radius rekomendasi resmi dari teks laporan MAGMA/BPPTKG jika tersedia pada payload API; jika payload hanya memuat level status, sistem menggunakan **tabel radius standar Merapi** berikut:

| Status Gunung | Stage Terkait | Radius Zona Bahaya dari Puncak | Aksi Sistem pada Pengguna di Dalam Radius |
| :--- | :--- | :--- | :--- |
| **Level I (Normal)** | `STAGE_3` | **0 – 1 km** (Area kawah puncak) | Tidak ada popup evakuasi permukiman (hanya peringatan larangan mendekati kawah). |
| **Level II (Waspada)** | `STAGE_4`, `STAGE_5` | **≤ 3 km** | Popup Peringatan Waspada: Larangan aktivitas/pendakian dalam radius 3 km & panduan kesiapsiagaan. |
| **Level III (Siaga)** | `STAGE_6`, `STAGE_7` | **≤ 5 km** (Umum/Tenggara) hingga **≤ 7 km** (Sektor Selatan–Barat Daya: Boyong, Bedog, Krasak, Bebeng / KRB III) | **Popup Darurat Aktif:** Panduan evakuasi kelompok rentan (lansia/anak) & persiapan pengungsian warga KRB III. |
| **Level IV (Awas)** | `STAGE_8` | **≤ 15 km** (Radius umum) hingga **≤ 20 km** (Sektor bukaan kawah utama/KRB III–II mengacu parameter historis erupsi besar PVMBG 2010) | **Popup Darurat Kritis (Timer Evakuasi Wajib):** Evakuasi penuh seluruh pengguna di dalam radius menuju titik kumpul/barak aman. |

#### B. Parameter Zona Bahaya Gempa Bumi & Tsunami
* **Gempa Bumi Non-Tsunami (`STAGE_1`):** Memicu Popup Panduan Penyelamatan Diri (*Drop, Cover, Hold On* & jauhi bangunan retak) bagi pengguna dalam radius **≤ 50 km** (untuk M 5.0–5.9) atau **≤ 150 km** (untuk M ≥ 6.0), tanpa timer relawan kecuali terdapat status tanggap darurat wilayah.
* **Gempa Bumi Berpotensi Tsunami (`STAGE_2`):** Memicu **Popup Darurat Kritis (Timer Evakuasi Wajib)** bagi pengguna yang berada di kabupaten pesisir terdampak peringatan dengan jarak **≤ 3 km dari garis pantai** (atau elevasi < 20 mdpl menuju Tempat Evakuasi Sementara/dataran tinggi).

---

### 3.5 Interactive Satellite Map (P0)
Menu Peta menampilkan persebaran bencana dan posisi pengguna secara visual:
* **Jenis Peta Utama:** **Satellite Hybrid Map** (Citra Satelit resolusi jelas dengan *overlay* nama jalan, batas desa, dan jalur evakuasi menggunakan *Esri World Imagery + Labels* atau setara pada Leaflet).
* **Layer Geospasial:**
  1. Marker lokasi *realtime* pengguna.
  2. Marker gunung api & lingkaran/poligon **Radius Zona Bahaya aktif** sesuai warna Stage.
  3. Titik episentrum gempa bumi terkini.
  4. Titik kumpul / Barak Pengungsian / Tempat Evakuasi Sementara (TES) terdekat di wilayah pilot DIY.
* **Fallback Koneksi Buruk:** Jika kecepatan jaringan sangat rendah atau perangkat *offline*, peta otomatis menyediakan fallback ke *cached base map tiles* ringan agar kontur jalur evakuasi tetap terlihat.

---

### 3.6 Popup Darurat 2 Fase & Timer Evakuasi Standar Nasional (P0)

Saat pengguna terdeteksi berada di Zona Bahaya Evakuasi Wajib (`STAGE_8` Awas, `STAGE_6` Siaga untuk KRB III/kelompok rentan, atau `STAGE_2` Potensi Tsunami), sistem membuka **Popup Darurat** yang bekerja dalam **2 Fase**:

```mermaid
stateDiagram-v2
    [*] --> FASE_1_EVAKUASI: User Terdeteksi di Zona Bahaya
    FASE_1_EVAKUASI --> LAYAR_SELAMAT: User Klik "Saya Aman"
    FASE_1_EVAKUASI --> FASE_2_GRACE_PERIOD: Timer Evakuasi (T_evak) Habis
    FASE_2_GRACE_PERIOD --> LAYAR_SELAMAT: User Klik "Saya Aman" (<= 5 Menit)
    FASE_2_GRACE_PERIOD --> DISPATCH_RELAWAN: Grace Period 5 Menit Habis Tanpa Respons
    DISPATCH_RELAWAN --> LAYAR_SELAMAT: User Terlambat Konfirmasi (Update Status ke Relawan)
```

#### Fase 1 — Panduan Evakuasi Dinamis & Countdown Timer
* Menampilkan status bencana terkini, jarak pengguna ke pusat/batas aman bencana, tombol/langkah evakuasi resmi (PVMBG/BNPB) yang menyesuaikan stage bencana, serta tombol utama **"Saya Sudah Aman"**.
* **Rumus Perhitungan Timer Evakuasi ($T_{\text{evak}}$):**
  Mengacu standar kecepatan berjalan evakuasi darurat nasional (kajian spasial BNPB & SNI 7766:2012) serta *Golden Time* bencana:
  1. **Kecepatan Evakuasi Pengguna ($v_{\text{user}}$):**
     * Kelompok Rentan (`umur < 12` atau `umur >= 60`): $v_{\text{user}} = 0{,}75 \text{ m/detik}$ ($45 \text{ m/menit}$).
     * Dewasa Normal (`12 <= umur < 60`): $v_{\text{user}} = 1{,}00 \text{ m/detik}$ ($60 \text{ m/menit}$).
  2. **Jarak Keluar Zona Bahaya ($d_{\text{keluar}}$):**
     $$d_{\text{keluar}} = \max\left(0,\; R_{\text{bahaya}} - d_{\text{user}}\right)$$
     *(Untuk tsunami: jarak menuju titik elevasi aman / batas 3 km garis pantai).*
  3. **Durasi Timer Fase 1 ($T_{\text{evak}}$):**
     $$T_{\text{evak}} = \min\left(T_{\text{plafon}},\; \max\left(T_{\text{min}},\; \left\lceil\frac{d_{\text{keluar}}}{v_{\text{user}}}\right\rceil\right)\right)$$
     Dengan parameter standar:
     * $T_{\text{min}} = 10 \text{ menit}$ (waktu reaksi minimum).
     * $T_{\text{plafon}}$ (*Golden Time* maksimum): **20 menit** untuk Gempa Potensi Tsunami (Konsep 20-20-20 BNPB) & Erupsi Awas jarak dekat (< 7 km); **35 menit** untuk Erupsi Awas jarak menengah (7–20 km); **45 menit** untuk Siaga KRB III.

#### Fase 2 — Masa Tenggang Konfirmasi (*Grace Period* 5 Menit) & Dispatch Otomatis
* Ketika $T_{\text{evak}}$ mencapai `00:00`, popup masuk ke **Fase 2 (Grace Period 5 Menit)** dengan peringatan audio/getar intensif yang meminta pengguna segera menekan **"Saya Aman"**.
* **Jika Pengguna Mengklik "Saya Aman":**
  * Apabila koordinat GPS sudah di luar zona bahaya: tercatat sebagai **`SAFE_EVACUATED`** (Data Rekap Korban Selamat — Berhasil Keluar Zona Bahaya).
  * Apabila koordinat GPS masih di dalam radius (misal sudah berada di dalam gedung *shelter* vertikal/barak aman atau sinyal GPS bias): tetap tercatat sebagai **`SAFE_AT_SHELTER`** (Rekap Korban Evakuasi dengan penanda koordinat terakhir) dan menghentikan hitung mundur darurat.
* **Jika Grace Period 5 Menit Habis Tanpa Konfirmasi:**
  * Status sesi evakuasi berubah menjadi **`UNCONFIRMED_NEED_RESCUE`** (Belum Terkonfirmasi / Prioritas Pengecekan SAR & Relawan).
  * **Server-Side Dead-Man's Switch:** Sejak Fase 1 dimulai, *backend* yang memegang waktu kadaluarsa sesi dan aplikasi mengirimkan *GPS heartbeat* setiap 45 detik. Meskipun baterai HP pengguna mati atau sinyal terputus sebelum timer habis, **server secara otomatis meneruskan paket data darurat** (Nama Lengkap, NIK terdekripsi terbatas untuk otoritas, Umur, Jenis Kelamin, Nomor Telepon, Nomor Kontak Darurat, dan Koordinat Lokasi Terakhir beserta *timestamp*) ke endpoint/dashboard data relawan tepat saat `T_evak + 5 menit` berakhir.

---

### 3.7 Popup Layar Selamat (Post-Confirmation Screen) (P0)
Segera setelah pengguna mengklik tombol **"Saya Aman"**, pengguna diarahkan ke **Popup Layar Selamat** yang hanya memuat 3 elemen fokus:
1. **Karakter Phandu (State: `Completed / Relieved`):** Memberikan apresiasi singkat dan menyarankan langkah pasca-evakuasi resmi berikutnya via *bubble chat* + TTS (misal: tetap di titik kumpul, pantau arahan petugas BPBD, waspada banjir lahar/gempa susulan).
2. **Satu Tombol Aksi Tunggal — "Kirim Situasi ke Kontak Tepercaya":**
   * Mengambil `emergency_contact_phone` dari profil pengguna.
   * Membuka *one-tap message dispatch* (WhatsApp Deep Link `wa.me` dengan fallback `sms:` URI serta pencatatan log di server) berisi pesan terformat otomatis:
     > *"[PHANDU — KONFIRMASI SELAMAT] Halo, saya [Nama Lengkap] mengonfirmasi bahwa saat ini saya dalam kondisi AMAN pasca peringatan [Nama Bencana]. Lokasi terakhir saya: [Tautan Koordinat Peta] pada pukul [Waktu WIB]."*
3. **Section Realtime Statistik Selamat Lokal:**
   * Menampilkan angka *realtime* (diperbarui via polling/WebSocket): **"Jumlah Pengguna Terkonfirmasi Selamat di [Nama Kabupaten/Kota Pengguna]: [X] Orang"** beserta stempel waktu pembaruan terakhir.

---

## 4. Arsitektur Teknis & Integrasi Data

### 4.1 Diagram Arsitektur Sistem

```mermaid
flowchart TD
    USER["Pengguna (Mobile/Web Browser)"] --> PWA["PHANDU PWA (Next.js + Service Worker + Web Speech TTS)"]
    PWA <-->|"HTTPS REST / WebSocket"| API["Express.js Core API (apps/api)"]
    API <--> DB[("Supabase: PostgreSQL + PostGIS + RPC")]
    WORKER["Cloudflare Worker (apps/worker, Cron 1m + KV)"] <-->|"Centralized Polling & Auth (KV token)"| MAGMA["MAGMA Indonesia Open API v2 (PVMBG)"]
    WORKER <--> DB
    WORKER -->|"process_expired_evacuations()"| DISPATCH["Volunteer Rescue Queue / Endpoint"]
    API <-->|"Text Simplification (Fallback Template)"| AI["LLM Service (Optional Simplifier)"]
```

### 4.2 Aturan Integrasi MAGMA Indonesia Open API v2
Seluruh kredensial (`MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, dan `Bearer Token`) hanya disimpan di environment backend dan dilarang terekspos ke frontend:
* **Kepatuhan Rate Limit Wajib:**
  * **Login Token:** Maksimal **1 kali per jam** per aplikasi (simpan Bearer Token di Cloudflare KV `MAGMA_CACHE` dan gunakan ulang selama belum kedaluwarsa).
  * **Frekuensi Request:** Maksimal **60 request/menit** dan **5.000 request/hari**.
  * **Centralized Polling:** Cloudflare Worker (`apps/worker`) melakukan sinkronisasi terjadwal dengan interval **≥ 15–30 detik** (dilarang keras polling < 3 detik), membandingkan perubahan status gunung api sebelumnya vs terbaru untuk menentukan **Stage 3 s.d. Stage 8** (naik/turun/stabil), lalu menyimpannya ke Supabase (PostgreSQL + PostGIS) & KV untuk dibagikan ke seluruh pengguna.
* **Peran AI & Fallback:** AI hanya merangkum laporan teknis MAGMA menjadi kalimat lisan pendek (2–3 kalimat) untuk *bubble chat* dan TTS Phandu. Jika layanan AI lambat/gagal (atau dinonaktifkan demi kepatuhan runtime open source), sistem wajib langsung memakai **Template Kalimat Deterministik** berbasis parameter resmi tanpa menunda pengiriman peringatan.

---

## 5. Rancangan Database (PostgreSQL + PostGIS)

```mermaid
erDiagram
    USERS ||--o{ USER_LOCATIONS : "updates"
    USERS ||--o{ EVACUATION_SESSIONS : "has"
    DISASTER_EVENTS ||--o{ EVACUATION_SESSIONS : "triggers"
    DISASTER_EVENTS ||--o{ MITIGATION_STEPS : "maps_to"

    USERS {
        uuid id PK
        string full_name
        text nik_encrypted "AES-256 Encrypted (16 digits)"
        string nik_hash "SHA-256 for uniqueness check"
        char gender "L / P"
        date birth_date
        string phone_number UK
        string emergency_contact_phone
        string password_hash
        jsonb push_subscription
        timestamp created_at
    }

    USER_LOCATIONS {
        uuid id PK
        uuid user_id FK
        geography coordinates "PostGIS Point(lon, lat)"
        string province_name
        string regency_name
        timestamp recorded_at
    }

    DISASTER_EVENTS {
        uuid id PK
        string magma_external_id UK
        string category "VOLCANO / EARTHQUAKE"
        string title "e.g. Gunung Merapi / Gempa Gunungkidul"
        string previous_level "NORMAL / WASPADA / SIAGA / AWAS"
        string current_level "NORMAL / WASPADA / SIAGA / AWAS"
        string stage_code "STAGE_1 .. STAGE_8"
        decimal magnitude "Nullable for volcano"
        boolean tsunami_potential
        decimal hazard_radius_km
        geography epicentre_or_peak "PostGIS Point(lon, lat)"
        string province_name
        string regency_name
        text simplified_tts_script
        timestamp official_published_at
        timestamp synced_at
    }

    EVACUATION_SESSIONS {
        uuid id PK
        uuid user_id FK
        uuid disaster_event_id FK
        string phase "PHASE_1_EVAC / PHASE_2_GRACE / RESOLVED / DISPATCHED"
        string safety_status "PENDING / SAFE_EVACUATED / SAFE_AT_SHELTER / UNCONFIRMED_NEED_RESCUE"
        integer assigned_timer_seconds
        timestamp timer_expires_at
        timestamp grace_expires_at
        geography last_known_location "PostGIS Point(lon, lat)"
        string regency_snapshot
        boolean volunteer_dispatched
        timestamp confirmed_safe_at
    }
```

*(Ditambah tabel referensi `mitigation_guides` / `guide_steps` bersumber resmi PVMBG/BNPB dan `api_sync_logs` untuk audit sinkronisasi MAGMA).*

---

## 6. Spesifikasi Endpoint Internal Backend API

| Method | Endpoint | Deskripsi Fungsional |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Registrasi pengguna baru (validasi 16 digit NIK, enkripsi NIK, hash password). |
| `POST` | `/api/v1/auth/login` | Login menggunakan `phone_number` & `password`, mengembalikan token sesi. |
| `POST` | `/api/v1/auth/forgot-password` | Request & reset password pengguna. |
| `GET` | `/api/v1/homescreen` | Mengambil payload ringkas Homescreen: state karakter Phandu, daftar `STAGE_1..8` aktif, dan kartu info singkat gunung/gempa terbaru. |
| `GET` | `/api/v1/disasters/{id}/tts` | Mengambil skrip penjelasan singkat & metadata TTS saat ikon bencana diklik. |
| `POST` | `/api/v1/locations/heartbeat` | Mengirim koordinat GPS pengguna; mengecek irisan radius zona bahaya & mengembalikan state Popup Darurat jika terdampak. |
| `GET` | `/api/v1/map/satellite-layers` | Mengambil koordinat sumber bencana, radius bahaya aktif, dan titik pengungsian terdekat untuk Peta Satelit. |
| `GET` | `/api/v1/evacuation/active` | Mengambil sesi Popup Darurat aktif (sisa `timer_expires_at`, `grace_expires_at`, langkah evakuasi sesuai stage). |
| `POST` | `/api/v1/evacuation/{sessionId}/confirm-safe` | Mencatat status **"Saya Aman"**, membatalkan *auto-dispatch* tidak selamat, dan mengembalikan data untuk **Popup Layar Selamat** (termasuk link pesan kontak darurat). |
| `GET` | `/api/v1/stats/safe-count?regency={nama}` | Mengambil jumlah *realtime* pengguna terkonfirmasi selamat di kabupaten/daerah pengguna. |
| `GET` | `/api/v1/volunteer/rescue-feed` | *(Protected Role/Demo Endpoint)* Daftar rekap warga `UNCONFIRMED_NEED_RESCUE` & `SAFE_AT_SHELTER` beserta lokasi terakhir untuk relawan. |

---

## 7. Rekomendasi Technology Stack

| Layer | Teknologi | Peran Spesifik |
| :--- | :--- | :--- |
| **Frontend & PWA** | Next.js (App Router) + Tailwind CSS + Service Worker | UI mobile-first minimalis, offline cache panduan & state terakhir, Web Push Notification. |
| **Animasi & Suara** | Rive / Lottie + Web Speech API (`window.speechSynthesis` `id-ID`) | State-machine sprite karakter Phandu + suara Bahasa Indonesia ringan tanpa unduhan audio berat. |
| **Peta Geospasial** | Leaflet.js + Esri World Imagery & Reference Hybrid Tiles | Visualisasi peta satelit + jalan/desa + lingkaran radius bahaya. |
| **Backend Core** | Express.js (Node.js 22 + TypeScript) | REST `/api/v1/*`, autentikasi JWT, enkripsi NIK AES-256-GCM, kalkulasi timer evakuasi. |
| **Edge Cron** | Cloudflare Worker + KV | Orkestrasi polling MAGMA terpusat, pemetaan 8 Stage, dan *server-side dead-man's switch* via RPC. |
| **Database & Cache** | Supabase (PostgreSQL + PostGIS + RPC) + Cloudflare KV | Query jarak radius akurat (`ST_DWithin`), caching token MAGMA di KV, dan proses *grace period* 5 menit. |

---

## 8. Lingkup Prioritas MVP Hackathon & Mode Simulasi Demo

Mengingat waktu pengembangan hackathon yang singkat, fitur dikunci secara ketat menjadi:

### P0 — Wajib Berfungsi Penuh (Core MVP)
1. **Welcome Screen & Auth Lengkap:** Login, Register (7 field utama termasuk enkripsi NIK & Kontak Darurat), dan Lupa Sandi.
2. **Minimalist Homescreen:** Karakter Phandu (*clickable state change*), Bubble Chat + TTS Bahasa Indonesia, Indikator **8 Stage Warna & Transisi**, serta kartu ringkas Gunung Api & Gempa (*clickable TTS*).
3. **Integrasi MAGMA API v2:** Centralized polling backend mematuhi rate limit + deteksi perubahan level status.
4. **Geofencing & Popup Darurat 2 Fase:** Kalkulasi radius Merapi/Tsunami, Timer Evakuasi adaptif berdasarkan jarak & umur, *Grace Period* 5 menit, dan *auto-dispatch* ke data relawan saat waktu habis.
5. **Popup Layar Selamat:** Tombol tunggal kirim situasi ke Kontak Tepercaya (WhatsApp/SMS deep-link), saran lanjutan Phandu, dan angka *realtime* korban selamat per daerah.
6. **Peta Satelit Interaktif & Notifikasi Keamanan:** Layer satelit hybrid + lingkaran radius bahaya + notifikasi klik-langsung ke Popup Darurat.
7. **Mode Simulasi Demo (Berlabel `[SIMULASI DEMO]`):** Tombol pemicu khusus juri/penguji untuk mensimulasikan perubahan status Merapi ke Level IV (Awas) dan percepatan timer (misal: skala 15 detik + 10 detik *grace period*) tanpa memalsukan data produksi MAGMA.

### P1 — Pengembangan Pasca-Hackathon
* Dashboard khusus komando relawan/BPBD dengan peta *heatmap* titik `UNCONFIRMED_NEED_RESCUE`.
* Integrasi WhatsApp Business API / SMS Gateway otomatis dari sisi server untuk pengiriman pesan kontak darurat tanpa klik manual.
* Modul edukasi mandiri (*Educational Corner*) & asisten tanya-jawab AI bebas (*Conversational Q&A*).

---

## 9. Acceptance Criteria & Guardrails Kualitas

1. **On-Point Homescreen:** Homescreen tidak memuat elemen di luar Karakter Phandu (+ bubble chat), 8 indikator stage bencana, info ringkas lokasi/status gunung & gempa, serta navigasi esensial.
2. **Akurasi Audio & Aksesibilitas:** Setiap pemutaran TTS wajib disertai *bubble chat* teks yang identik; mengklik ikon bencana baru langsung menghentikan TTS sebelumnya tanpa suara bertumpuk; warna 8 stage selalu didampingi simbol arah (`↑`, `↓`, `•`).
3. **Ketahanan Timer Darurat:** Waktu habis Fase 1 dan *Grace Period* 5 menit tetap memicu pengiriman lokasi terakhir ke data relawan dari sisi *server* meskipun tab browser pengguna tertutup di tengah evakuasi.
4. **Keamanan & Privasi Data Warga:** NIK tersimpan terenkripsi di database, password di-hash, kredensial MAGMA tidak pernah muncul di jaringan browser, dan fitur simulasi selalu memiliki penanda visual `[SIMULASI]` yang jelas.
