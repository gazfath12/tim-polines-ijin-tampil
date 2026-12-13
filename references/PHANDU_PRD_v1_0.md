**PHANDU — Product Requirements Document (PRD) & Product Specification**

**Tagline:** Teman Siaga, Panduan Saat Bencana.

| **Informasi**               | **Detail**                           |
|-----------------------------|--------------------------------------|
| **Nama produk**             | PHANDU                               |
| **Jenis produk**            | Progressive Web App (PWA)            |
| **Kategori**                | Geological Disaster Resilience       |
| **Penyelenggara hackathon** | PVMBG – Badan Geologi                |
| **Versi dokumen**           | 1.1 (revisi stack)                   |
| **Tanggal**                 | 10 Desember 2026                     |
| **Status**                  | Development                          |
| **Wilayah pilot**           | Daerah Istimewa Yogyakarta           |
| **Sumber data utama**       | MAGMA Indonesia Open API v2          |
| **Target platform**         | Web, mobile browser, installable PWA |

> **Catatan arsip historis:** Dokumen ini adalah arsip PRD v1.0/v1.1. Seluruh alur produk, layar inti,
> 8 Stage, geofencing, skema database, dan stack teknis telah diperbarui dan digantikan oleh
> `PRD.md` (v2.0 — 11 Desember 2026), `AGENTS.md`, dan `docs/FEATURES.md`.

## Daftar Isi

- Bagian I — Product Overview

- Bagian II — Product Strategy

- Bagian III — Product Features

- Bagian IV — User Experience

- Bagian V — Technical Requirements

- Bagian VI — Non-Functional Requirements

- Bagian VII — User Interface & Design System

- Bagian VIII — PWA Requirements

- Bagian IX — Database Design

- Bagian X — Acceptance Criteria

- Bagian XI — MVP Development

- Bagian XII — Technology Stack

- Bagian XIII — Project Management

- Bagian XIV — Testing

- Bagian XV — Risks & Mitigation

- Bagian XVI — Success Metrics

- Bagian XVII — Future Development

- Bagian XVIII — Product Differentiation

- Bagian XIX — Definisi Produk Final

- Bagian XX — Glossary

- Bagian XXI — Final Product Principles

# Bagian I — Product Overview

## 1. Executive Summary

### 1.1 Apa itu PHANDU?

PHANDU adalah aplikasi Progressive Web App (PWA) yang membantu masyarakat memahami informasi dan peringatan bencana geologi melalui karakter animasi interaktif yang berfungsi sebagai pemandu siaga bencana.

Selama ini, informasi kebencanaan yang dipublikasikan oleh instansi resmi sering disajikan dalam bentuk data teknis, laporan, angka, peta, dan istilah yang tidak selalu mudah dipahami masyarakat umum. PHANDU hadir untuk menjembatani kesenjangan tersebut dengan menerjemahkan informasi kebencanaan menjadi pengalaman visual dan audio yang lebih sederhana.

Pengguna tidak perlu memahami istilah teknis vulkanologi atau geologi untuk mengetahui kondisi di sekitarnya. Mereka cukup membuka PHANDU dan berinteraksi dengan karakter pemandu yang akan:

1.  Memberikan informasi kondisi kebencanaan terkini.

2.  Menjelaskan tingkat aktivitas atau peringatan dengan bahasa sederhana.

3.  Menunjukkan apakah informasi tersebut relevan dengan lokasi pengguna.

4.  Memberikan panduan tindakan berdasarkan pedoman resmi.

5.  Membantu pengguna menginformasikan status keselamatannya kepada kontak tepercaya.

### 1.2 Visi Produk

Menjadi platform pendamping kesiapsiagaan bencana geologi yang membuat setiap orang mampu memahami informasi kebencanaan dan mengetahui tindakan yang perlu dilakukan.

### 1.3 Misi Produk

- Menyederhanakan informasi kebencanaan yang bersifat teknis.

- Meningkatkan literasi kebencanaan masyarakat.

- Menghadirkan pengalaman informasi yang inklusif untuk berbagai kelompok usia.

- Memanfaatkan data resmi MAGMA Indonesia secara bertanggung jawab.

- Membantu masyarakat mempersiapkan diri sebelum, saat, dan setelah kejadian bencana.

- Mengembangkan sistem informasi kebencanaan yang ringan dan mudah diakses.

### 1.4 Permasalahan Utama

PHANDU berangkat dari satu permasalahan: **informasi bencana tersedia, tetapi belum tentu dipahami oleh masyarakat yang membutuhkannya.**

| **Permasalahan**                      | **Dampak kepada masyarakat**                                                              |
|---------------------------------------|-------------------------------------------------------------------------------------------|
| Informasi terlalu teknis              | Masyarakat kesulitan memahami kondisi sebenarnya.                                         |
| Informasi berbentuk teks panjang      | Tidak semua orang mampu membaca dan memahami dengan cepat.                                |
| Tidak ada penjelasan kontekstual      | Masyarakat kesulitan mengetahui relevansi informasi dengan lokasi mereka.                 |
| Informasi tersebar di berbagai sumber | Pengguna kesulitan menemukan informasi yang dibutuhkan.                                   |
| Kurangnya panduan tindakan            | Masyarakat mengetahui adanya bahaya, tetapi belum tentu memahami tindakan yang tepat.     |
| Aksesibilitas terbatas                | Anak-anak, lansia, dan pengguna dengan literasi digital rendah dapat mengalami kesulitan. |

### 1.5 Solusi yang Ditawarkan

PHANDU menawarkan pendekatan baru melalui tiga komponen utama:

6.  **Official Disaster Information** — Mengambil informasi kebencanaan dari MAGMA Indonesia sebagai sumber data resmi.

7.  **Intelligent Information Translation** — Mengubah informasi teknis menjadi bahasa yang lebih sederhana dan mudah dipahami.

8.  **Interactive Character Guide** — Karakter animasi interaktif yang menjadi pusat komunikasi antara aplikasi dan pengguna, menggunakan ekspresi, animasi, suara, dan gerakan untuk menyampaikan kondisi serta panduan yang relevan.

# Bagian II — Product Strategy

## 2. Target Pengguna

PHANDU dirancang untuk masyarakat umum, bukan hanya pengguna yang memiliki pengetahuan tentang kebencanaan.

### 2.1 Primary Users

#### A. Masyarakat di wilayah rawan bencana

- Warga yang tinggal di sekitar gunung api.

- Masyarakat yang tinggal di wilayah rawan gempa bumi.

- Warga yang tinggal di wilayah dengan potensi gerakan tanah.

- Masyarakat yang membutuhkan informasi kondisi lingkungan.

**Kebutuhan:**

- Mengetahui kondisi kebencanaan.

- Mendapatkan informasi yang relevan dengan lokasi.

- Mengetahui tindakan yang direkomendasikan.

#### B. Keluarga dan masyarakat umum

- Orang tua.

- Anak-anak dengan pendamping.

- Keluarga yang ingin mempersiapkan diri.

- Masyarakat yang ingin mengetahui informasi bencana di Indonesia.

**Kebutuhan:**

- Informasi sederhana.

- Panduan yang mudah dimengerti.

- Kemudahan menghubungi keluarga.

#### C. Kelompok dengan kebutuhan aksesibilitas

- Lansia.

- Pengguna dengan literasi digital rendah.

- Pengguna yang lebih mudah memahami informasi melalui audio dan visual.

**Kebutuhan:**

- Informasi tidak bergantung pada teks panjang.

- Tombol dan navigasi sederhana.

- Suara dan visual yang jelas.

### 2.2 Secondary Users

| **Pengguna**          | **Kebutuhan**                                     |
|-----------------------|---------------------------------------------------|
| Relawan kebencanaan   | Memahami kondisi dan menyebarkan informasi.       |
| Komunitas lokal       | Mendapatkan informasi wilayah.                    |
| Mahasiswa dan pelajar | Mempelajari mitigasi bencana.                     |
| Institusi pendidikan  | Media edukasi kebencanaan.                        |
| Pemerintah daerah     | Mendukung penyebaran informasi kepada masyarakat. |

## 3. Value Proposition

| **Produk biasa**                         | **PHANDU**                                            |
|------------------------------------------|-------------------------------------------------------|
| Menampilkan informasi teknis             | Menjelaskan informasi dengan bahasa sederhana.        |
| Bergantung pada teks                     | Menggunakan karakter, audio, dan visual.              |
| Pengguna harus mencari sendiri informasi | Karakter membantu mengarahkan pengguna.               |
| Informasi umum                           | Informasi dapat disesuaikan dengan lokasi pengguna.   |
| Menampilkan peringatan                   | Memberikan panduan tindakan berdasarkan sumber resmi. |

### Unique Selling Proposition (USP)

**PHANDU bukan sekadar aplikasi yang memberi tahu bahwa bencana sedang terjadi. PHANDU membantu masyarakat memahami informasi tersebut dan mengetahui apa yang harus dilakukan.**

## 4. Ruang Lingkup Produk

### 4.1 Cakupan Geografis

Untuk tahap awal, implementasi difokuskan pada **Daerah Istimewa Yogyakarta**.

Fokus utama:

- Aktivitas Gunung Merapi.

- Informasi gempa bumi.

- Potensi gerakan tanah.

- Informasi kebencanaan geologi lainnya yang tersedia dari MAGMA.

Meskipun pilot berfokus pada Yogyakarta, arsitektur aplikasi dirancang agar dapat diperluas ke wilayah lain di Indonesia.

### 4.2 Cakupan Waktu Informasi

| **Konteks**         | **Fungsi**                                               |
|---------------------|----------------------------------------------------------|
| Sebelum kejadian    | Edukasi, pemantauan kondisi, dan kesiapsiagaan.          |
| Saat ada peringatan | Penyampaian informasi dan panduan tindakan.              |
| Setelah kejadian    | Informasi perkembangan dan fitur konfirmasi keselamatan. |

### 4.3 Batasan Produk

PHANDU **bukan**:

- Sistem prediksi gempa bumi.

- Pengganti sistem peringatan resmi pemerintah.

- Pengganti arahan petugas kebencanaan.

- Sistem yang menjamin pengguna selalu menerima notifikasi.

- Sistem penentu keselamatan seseorang berdasarkan GPS.

PHANDU merupakan platform pendamping informasi dan kesiapsiagaan yang menggunakan sumber data resmi.

# Bagian III — Product Features

## 5. Fitur Utama

Keterangan prioritas:

- **P0** = Wajib tersedia untuk MVP/hackathon.

- **P1** = Pengembangan berikutnya.

- **P2** = Pengembangan jangka panjang.

### 5.1 Interactive Character Guide

**Prioritas:** P0

Karakter animasi adalah identitas utama PHANDU. Karakter berfungsi sebagai pemandu yang menjelaskan informasi kebencanaan melalui ekspresi, animasi, dan suara. Karakter bukan sekadar dekorasi, melainkan antarmuka utama untuk berkomunikasi dengan pengguna.

#### Perilaku karakter

| **Kondisi**                    | **Respons karakter**                                      |
|--------------------------------|-----------------------------------------------------------|
| Kondisi normal                 | Ekspresi tenang dan ramah.                                |
| Ada informasi aktivitas        | Menampilkan ekspresi perhatian.                           |
| Ada peningkatan aktivitas      | Menampilkan ekspresi waspada.                             |
| Ada peringatan resmi           | Menampilkan ekspresi serius dan memberikan arahan.        |
| Pengguna membuka panduan       | Menjelaskan langkah secara bertahap.                      |
| Pengguna menyelesaikan panduan | Memberikan konfirmasi bahwa panduan telah selesai dibaca. |

#### Interaksi karakter

Karakter harus dapat:

- Menampilkan animasi.

- Menyampaikan informasi melalui suara.

- Menampilkan teks pendukung.

- Memberikan respons berdasarkan kondisi data.

- Menampilkan tombol interaksi.

- Menjelaskan istilah kebencanaan dengan bahasa sederhana.

#### Catatan implementasi

Karakter sebaiknya menggunakan sistem animasi berbasis state (idle, informing, alert, guiding, completed). Animasi dan ekspresi harus ditentukan berdasarkan kondisi aplikasi, bukan dihasilkan secara bebas oleh AI.

### 5.2 Dashboard Kondisi Kebencanaan

**Prioritas:** P0

Dashboard merupakan halaman utama yang menampilkan ringkasan kondisi kebencanaan.

**Informasi yang ditampilkan:**

9.  Kondisi kebencanaan terkini.

10. Status aktivitas gunung api.

11. Informasi gempa bumi terbaru.

12. Informasi gerakan tanah yang tersedia.

13. Ringkasan kondisi wilayah pengguna.

14. Waktu pembaruan informasi.

**Komponen dashboard:**

- Karakter PHANDU.

- Sapaan dan ringkasan kondisi.

- Kartu informasi kebencanaan.

- Peta informasi.

- Tombol lihat detail.

- Tombol panduan mitigasi.

- Status koneksi dan pembaruan data.

**Contoh tampilan informasi:**

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><p>Halo! Saya PHANDU.</p>
<p>Saat ini saya memiliki informasi terbaru mengenai aktivitas Gunung Merapi.</p>
<p>Yuk, kenali kondisi wilayah dan pelajari langkah kesiapsiagaan yang sesuai.</p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><p><strong>CATATAN</strong></p>
<p>Konten aktual harus dihasilkan dari data yang tersedia, bukan teks statis yang menyatakan kondisi aman tanpa verifikasi.</p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

### 5.3 Smart Location Awareness

**Prioritas:** P0

Fitur ini memungkinkan PHANDU menampilkan informasi yang relevan dengan lokasi pengguna.

**Cara kerja:**

15. Pengguna membuka aplikasi.

16. Aplikasi meminta izin lokasi secara jelas.

17. Jika disetujui, sistem memperoleh koordinat pengguna.

18. Backend mencocokkan lokasi dengan informasi kebencanaan.

19. Aplikasi menampilkan informasi wilayah yang relevan.

Jika pengguna menolak izin lokasi, mereka tetap dapat memilih lokasi secara manual.

**Informasi lokasi:**

- Nama wilayah.

- Koordinat jika diperlukan.

- Informasi kebencanaan di wilayah terkait.

- Jarak terhadap sumber kejadian jika tersedia dan relevan.

- Status informasi dan waktu pembaruan.

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><p><strong>PENTING</strong></p>
<p>Jarak tidak boleh langsung dianggap sebagai tingkat risiko. Penilaian relevansi harus mempertimbangkan informasi resmi, peta kawasan rawan bencana, jenis kejadian, dan parameter yang dapat dipertanggungjawabkan. PHANDU tidak boleh memberikan klaim bahwa seseorang aman hanya karena berada jauh dari sumber kejadian.</p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

### 5.4 Disaster Alert Center

**Prioritas:** P0

Pusat informasi yang mengumpulkan berbagai informasi kebencanaan dari MAGMA Indonesia.

| **Jenis**     | **Informasi**                                                       |
|---------------|---------------------------------------------------------------------|
| Gunung api    | Status aktivitas dan laporan terkait.                               |
| Gempa bumi    | Informasi kejadian dan analisis yang dipublikasikan.                |
| Gerakan tanah | Informasi kejadian dan potensi gerakan tanah yang tersedia.         |
| Tsunami       | Informasi terkait potensi tsunami yang tersedia dalam sumber MAGMA. |

**Fitur:**

- Daftar informasi terbaru.

- Filter berdasarkan jenis bencana.

- Filter berdasarkan wilayah.

- Detail informasi.

- Waktu publikasi.

- Sumber informasi.

- Status pembaruan.

**Prinsip penyajian:** Informasi asli dari MAGMA harus tetap dapat ditelusuri. PHANDU boleh menyederhanakan penjelasan, tetapi tidak boleh mengubah fakta, tingkat status, atau kesimpulan resmi.

### 5.5 Interactive Disaster Map

**Prioritas:** P0

Peta interaktif untuk membantu pengguna memahami persebaran informasi kebencanaan.

**Komponen:**

- Lokasi pengguna.

- Lokasi gunung api.

- Titik kejadian gempa bumi.

- Informasi gerakan tanah.

- Kawasan rawan bencana jika tersedia.

- Informasi detail ketika marker dipilih.

**Interaksi:**

- Memperbesar dan memperkecil peta.

- Memilih kategori informasi.

- Memilih titik kejadian.

- Membuka detail informasi.

- Melihat lokasi relatif terhadap wilayahnya.

Peta harus membedakan lokasi kejadian, lokasi sumber bahaya, dan kawasan rawan bencana karena ketiganya bukan hal yang sama.

### 5.6 Step-by-Step Mitigation Guide

**Prioritas:** P0

Fitur yang memberikan panduan tindakan berdasarkan jenis kejadian dan informasi resmi.

**Contoh alur:**

20. Sistem mendeteksi informasi peringatan yang relevan.

21. PHANDU menampilkan karakter dalam mode siaga.

22. Karakter menjelaskan situasi dengan bahasa sederhana.

23. Pengguna membuka panduan yang sesuai.

24. Setiap langkah ditampilkan satu per satu.

25. Pengguna dapat mendengarkan penjelasan.

26. Pengguna dapat menyelesaikan panduan dan kembali ke dashboard.

**Kategori panduan:**

- Kesiapsiagaan gunung api.

- Kesiapsiagaan gempa bumi.

- Kesiapsiagaan gerakan tanah.

- Kesiapsiagaan tsunami jika relevan.

- Persiapan keluarga.

- Informasi pascakejadian.

**Sumber panduan:** Konten panduan harus bersumber dari pedoman resmi lembaga kebencanaan yang relevan, misalnya PVMBG dan BNPB. Setiap panduan perlu menyimpan nama panduan, jenis bencana, sumber resmi, tanggal pembaruan, versi konten, dan kondisi penggunaan. AI tidak boleh menciptakan prosedur evakuasi sendiri.

### 5.7 Multi-Channel Notification

**Prioritas:** P0

| **Saluran**       | **Fungsi**                                                                                             |
|-------------------|--------------------------------------------------------------------------------------------------------|
| Visual            | Karakter, banner, dan perubahan tampilan.                                                              |
| Audio             | Suara karakter menyampaikan informasi.                                                                 |
| Getar             | Memberikan perhatian tambahan jika perangkat mendukung.                                                |
| Push notification | Memberikan pemberitahuan ketika aplikasi tidak sedang dibuka, jika didukung browser dan izin tersedia. |

Notifikasi harus memiliki jenis informasi, wilayah terkait, waktu publikasi, tingkat urgensi sesuai sumber, dan sumber resmi. Pengguna dapat mengatur preferensi notifikasi.

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><p><strong>CATATAN</strong></p>
<p>Dukungan notifikasi browser dan getar berbeda pada setiap perangkat. Notifikasi PWA bukan pengganti sirene atau sistem peringatan resmi.</p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

### 5.8 I'm Safe — Status Keselamatan

**Prioritas:** P0

Fitur untuk membantu pengguna menginformasikan kondisi dirinya kepada kontak tepercaya.

**Alur:**

27. Pengguna membuka fitur "Saya Aman".

28. Pengguna menekan tombol konfirmasi.

29. Aplikasi menampilkan konfirmasi sebelum membagikan informasi.

30. Sistem mengirimkan informasi kepada kontak tepercaya melalui mekanisme yang disediakan.

31. Pengguna mendapatkan status pengiriman.

**Informasi yang dibagikan:**

- Nama atau identitas yang dipilih pengguna.

- Status "Saya Aman".

- Waktu konfirmasi.

- Lokasi, hanya jika pengguna memberikan izin dan menyetujui pembagiannya.

**Prinsip privasi:**

- Pengguna harus mengetahui informasi yang dibagikan.

- Lokasi tidak boleh dibagikan diam-diam.

- Tidak boleh menyimpulkan seseorang tidak aman hanya karena belum memberikan konfirmasi.

- Status harus memiliki waktu pembaruan.

### 5.9 Educational Corner

**Prioritas:** P1

Bagian edukasi untuk meningkatkan literasi kebencanaan (mengenal jenis bencana geologi, memahami status gunung api, memahami gempa bumi, mengenali potensi gerakan tanah, persiapan tas siaga, edukasi keluarga) yang disajikan melalui animasi, audio, ilustrasi, penjelasan singkat, dan interaksi karakter.

### 5.10 Tanya PHANDU (Rule-Based)

**Prioritas:** P1

Fitur yang memungkinkan pengguna menanyakan informasi kebencanaan (misalnya arti status aktivitas gunung api, gempa bumi, informasi yang muncul di aplikasi, atau kesiapsiagaan).

Implementasi **tanpa LLM generatif**: pencocokan pertanyaan ke basis pengetahuan terkurasi dan template jawaban (lihat `docs/DECISIONS.md` ADR-002). Wajib:

- Menjawab hanya dari basis pengetahuan resmi yang terkurasi.
- Menyebut sumber dan waktu pembaruan bila relevan.
- Dilarang memprediksi gempa, membuat status sendiri, mengubah informasi resmi, atau mengarang.
- Jika tidak ada jawaban yang cocok, sampaikan keterbatasan dan arahkan ke sumber resmi.

# Bagian IV — User Experience

## 6. User Journey

### 6.1 First-Time User

32. Pengguna membuka website PHANDU.

33. Halaman pembuka menampilkan karakter.

34. Karakter memperkenalkan fungsi PHANDU.

35. Pengguna memilih wilayah atau memberikan izin lokasi.

36. Aplikasi mengambil informasi kebencanaan.

37. Dashboard menampilkan kondisi wilayah.

38. Pengguna dapat membuka informasi atau panduan.

### 6.2 Normal Condition Journey

Ketika tidak ada informasi peringatan baru yang relevan:

39. Pengguna membuka aplikasi.

40. Karakter menyapa.

41. Dashboard menampilkan informasi terbaru yang tersedia.

42. Pengguna dapat mempelajari informasi kebencanaan.

43. Pengguna dapat membuka peta atau edukasi.

Jangan menggunakan kata "aman" hanya karena tidak ada data peringatan.

### 6.3 Alert Journey

44. Backend menerima pembaruan dari MAGMA.

45. Sistem memvalidasi informasi.

46. Sistem mencocokkan informasi dengan lokasi pengguna.

47. Jika memenuhi aturan relevansi, aplikasi menampilkan notifikasi.

48. Karakter masuk ke mode siaga.

49. Pengguna membuka detail informasi.

50. PHANDU menjelaskan kondisi.

51. Pengguna membuka panduan tindakan resmi.

52. Pengguna dapat mengonfirmasi status keselamatan.

### 6.4 I'm Safe Journey

53. Pengguna membuka fitur Saya Aman.

54. Menekan tombol konfirmasi.

55. Melihat data yang akan dibagikan.

56. Menyetujui pengiriman.

57. Sistem mengirimkan konfirmasi.

58. Pengguna melihat status pengiriman.

## 7. Struktur Halaman (Information Architecture)

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th>[text]<br />
PHANDU<br />
│<br />
├── Onboarding<br />
│ ├── Introduction<br />
│ ├── Location Setup<br />
│ └── Notification Permission<br />
│<br />
├── Home / Dashboard<br />
│ ├── Character Guide<br />
│ ├── Disaster Summary<br />
│ ├── Local Information<br />
│ └── Latest Updates<br />
│<br />
├── Disaster Information<br />
│ ├── Volcano<br />
│ ├── Earthquake<br />
│ ├── Landslide<br />
│ └── Tsunami Information<br />
│<br />
├── Disaster Map<br />
│ ├── Map View<br />
│ ├── Location Markers<br />
│ └── Detail Information<br />
│<br />
├── Mitigation Guide<br />
│ ├── Volcano Guide<br />
│ ├── Earthquake Guide<br />
│ ├── Landslide Guide<br />
│ └── Tsunami Guide<br />
│<br />
├── I'm Safe<br />
│ ├── Safety Confirmation<br />
│ └── Trusted Contacts<br />
│<br />
├── Education<br />
│ ├── Disaster Knowledge<br />
│ ├── Preparedness<br />
│ └── Learning Materials<br />
│<br />
└── Settings<br />
├── Location<br />
├── Notification<br />
├── Accessibility<br />
└── Privacy</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

# Bagian V — Technical Requirements

## 8. System Architecture

### 8.1 Gambaran Umum

PHANDU menggunakan arsitektur client-server. Aplikasi yang dibuka pengguna tidak mengambil data MAGMA secara langsung menggunakan kredensial rahasia; seluruh proses autentikasi dan komunikasi dengan MAGMA dilakukan melalui backend.

### 8.2 Arsitektur Sistem

```mermaid
flowchart TD
  USER["USER"] --> PWA["PHANDU PWA (React + Vite + Serwist)"]
  PWA --> API["PHANDU API (Hono di Cloudflare Workers)"]
  API --> D1["D1 (SQLite): cache, quota, job, push"]
  API --> PUSH["Web Push VAPID"]
  API --> MAGMA_API["MAGMA API v2"]
  MAGMA_API --> MAGMA["MAGMA INDONESIA / PVMBG"]
```

### 8.3 Penjelasan Komponen

| **Komponen**   | **Tanggung jawab**                                                                                                                                                               |
|----------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **Frontend**   | Menampilkan karakter, dashboard, peta, mengelola interaksi, mengakses lokasi dengan izin pengguna, serta menampilkan audio dan animasi (React + Vite + Serwist + MapLibre). |
| **Backend**    | Mengambil data MAGMA, mengelola autentikasi API, memvalidasi data, menyederhanakan informasi dengan template, mengelola notifikasi, dan menyediakan API untuk frontend (Hono di Cloudflare Workers). |
| **Database (D1)** | Menyimpan cache hasil sinkronisasi, kuota, status job, langganan push, dan riwayat level. Tidak menyimpan akun/pengguna. |
| **Cache**      | Bagian dari D1; data ditulis ulang hanya jika hash berubah, agar hemat kuota MAGMA. |
| **Push**       | Web Push VAPID untuk notifikasi saat level berubah atau ada VEN baru. |

## 9. MAGMA API Integration

### 9.1 Sumber Data

Sumber utama PHANDU adalah **MAGMA Indonesia Open API v2** (base `https://vsi.esdm.go.id/data`;
endpoint data `/api/v2/**`, publik `/api/public/**`, login `/api/login/stakeholder`), yang menyediakan informasi terkait gunung api, gempa bumi, tsunami, gerakan tanah, data geospasial, serta aktivitas dan pelaporan kebencanaan.

### 9.2 Prinsip Integrasi

59. Backend memegang kredensial dan melakukan login (hanya lead backend, lewat `scripts/magma-login.sh`).

60. Cron Trigger menarik data dari endpoint resmi sesuai jadwal (`docs/MAGMA_API.md` §5).

61. Backend menerima respons API dan menangani 401/403/429 tanpa retry loop.

62. Data diperiksa, divalidasi, dan dinormalisasi.

63. Data disimpan/diperbarui di D1 hanya jika hash berubah.

64. Data diproses menjadi format yang lebih sederhana dengan template terkurasi.

65. Frontend menerima informasi melalui API PHANDU dari cache, bukan langsung dari MAGMA.

66. Saat kredensial belum tersedia, seluruh fitur berjalan dengan `MAGMA_MODE=mock`.

### 9.3 Kelompok Data

| **Data**           | **Penggunaan di PHANDU**                                                             |
|--------------------|--------------------------------------------------------------------------------------|
| Data gunung api    | Menampilkan informasi aktivitas dan status gunung api.                               |
| Data gempa bumi    | Menampilkan informasi kejadian dan analisis gempa yang dipublikasikan.               |
| Data gerakan tanah | Menampilkan informasi lokasi dan kejadian gerakan tanah yang tersedia.               |
| Data tsunami       | Menampilkan informasi terkait potensi tsunami dari sumber yang tersedia.             |
| Data geospasial    | Mendukung visualisasi peta dan informasi geografis.                                  |
| Data CAP           | Mendukung pengolahan informasi peringatan jika format dan endpoint terkait tersedia. |

Nama endpoint, parameter, metode HTTP, serta struktur respons wajib mengikuti dokumentasi API resmi yang diberikan panitia.

### 9.4 API Authentication

Akses API memakai **App ID** + **Secret Key** hanya untuk login, lalu **Bearer Token** untuk seluruh
request `/api/v2/**`. Ketentuan:

- Pasangan `app_id` + `secret_key` dikirim ke endpoint login **hanya dari backend**, oleh lead backend
  melalui `scripts/magma-login.sh`. Jangan menyimpannya di repo, frontend, atau log.
- Login maksimum 1 sukses/jam (10 gagal/jam). Simpan dan pakai ulang token yang masih valid.
- Token disimpan sebagai Worker secret `MAGMA_TOKEN`, lalu dikirim sebagai
  `Authorization: Bearer ${env.MAGMA_TOKEN}`.
- Frontend dan widget Android tidak pernah melihat `app_id`, `secret_key`, atau token.

```dotenv
# Worker secret / apps/api/.dev.vars (ter-ignore) — nilai asli tidak pernah masuk repo
MAGMA_BASE_URL=https://vsi.esdm.go.id/data
MAGMA_TOKEN=<token dari scripts/magma-login.sh>
# app_id + secret_key hanya untuk login; jangan disimpan sebagai env runtime
```

### 9.5 API Rate Limit

| **Batas**      | **Ketentuan**                                            |
|----------------|----------------------------------------------------------|
| Login          | 1 kali per jam per aplikasi                              |
| Request        | 60 request per menit                                     |
| Request harian | 5.000 request per hari                                   |
| Polling        | Tidak boleh berulang dengan interval kurang dari 3 detik |
| Cache          | Wajib diterapkan                                         |

Implementasi harus menghindari login berulang pada setiap permintaan; token yang masih valid harus digunakan kembali.

### 9.6 Strategi Data Synchronization

PHANDU menggunakan **centralized polling**: backend mengambil data secara terjadwal dan membagikan hasilnya kepada seluruh pengguna untuk menghemat kuota API, mengurangi beban layanan sumber, mempercepat respons aplikasi, memudahkan validasi, dan menghindari permintaan berulang.

### 9.7 Data Freshness

Setiap informasi harus menyimpan metadata:

- Waktu kejadian.

- Waktu publikasi.

- Waktu data diterima.

- Waktu terakhir diperbarui.

Pengguna harus dapat membedakan informasi baru dan lama. Jika data tidak dapat diperbarui, aplikasi harus menampilkan status pembaruan terakhir.

### 9.8 Catatan Penting Data Gempa Bumi & Tsunami

Informasi gempa yang dipublikasikan melalui MAGMA merupakan informasi atau analisis kejadian, bukan jaminan sistem peringatan dini gempa sebelum kejadian. PHANDU tidak boleh mengklaim mampu memprediksi gempa atau memberikan peringatan sebelum gempa terjadi. Informasi terkait tsunami juga harus ditampilkan sesuai isi dan konteks sumber resminya.

## 10. Backend API Design

Frontend berkomunikasi dengan PHANDU API tanpa perlu mengetahui struktur internal MAGMA. Berikut rancangan endpoint internal (bukan endpoint resmi MAGMA):

| **Method** | **Endpoint**                 | **Fungsi**                              |
|------------|------------------------------|-----------------------------------------|
| GET        | /api/v1/dashboard            | Mengambil ringkasan dashboard.          |
| GET        | /api/v1/disasters            | Mengambil daftar informasi kebencanaan. |
| GET        | /api/v1/disasters/{id}       | Mengambil detail informasi.             |
| GET        | /api/v1/volcanoes            | Mengambil informasi gunung api.         |
| GET        | /api/v1/earthquakes          | Mengambil informasi gempa.              |
| GET        | /api/v1/landslides           | Mengambil informasi gerakan tanah.      |
| GET        | /api/v1/map                  | Mengambil data untuk peta.              |
| GET        | /api/v1/guides               | Mengambil panduan mitigasi.             |
| GET        | /api/v1/alerts               | Mengambil informasi peringatan.         |
| POST       | /api/v1/safety-confirmations | Mengirim konfirmasi keselamatan.        |

**Contoh format respons** (ilustrasi struktur data, bukan data aktivitas aktual):

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th>[json]<br />
{<br />
"success": true,<br />
"data": {<br />
"id": "disaster-001",<br />
"type": "volcano",<br />
"name": "Gunung Merapi",<br />
"status": "official_status_from_source",<br />
"summary": "Informasi aktivitas gunung api.",<br />
"source": "MAGMA Indonesia",<br />
"published_at": "2026-12-10T10:00:00Z",<br />
"last_synced_at": "2026-12-10T10:05:00Z"<br />
}<br />
}</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

## 11. Character Intelligence System

### 11.1 Konsep

Karakter memiliki sistem respons yang ditentukan berdasarkan kondisi aplikasi menggunakan aturan yang sudah ditentukan (rule-based), bukan mengandalkan AI untuk setiap gerakan.

### 11.2 State Management

Perpindahan state dilakukan berdasarkan kondisi data yang sudah divalidasi:

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th>[mermaid]<br />
stateDiagram-v2<br />
[*] --&gt; NORMAL<br />
NORMAL --&gt; INFORMATION_AVAILABLE<br />
INFORMATION_AVAILABLE --&gt; ALERT_RELEVANT<br />
ALERT_RELEVANT --&gt; GUIDANCE_ACTIVE<br />
GUIDANCE_ACTIVE --&gt; GUIDANCE_COMPLETED</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

### 11.3 Character Response Mapping

| **Application State** | **Character State** | **Respons**                              |
|-----------------------|---------------------|------------------------------------------|
| Normal                | Idle                | Menyapa pengguna.                        |
| Data baru             | Informing           | Menjelaskan pembaruan.                   |
| Peringatan relevan    | Alert               | Mengarahkan pengguna ke informasi resmi. |
| Panduan dibuka        | Guiding             | Menjelaskan panduan.                     |
| Panduan selesai       | Completed           | Memberikan konfirmasi.                   |
| Data tidak tersedia   | Uncertain           | Menjelaskan bahwa data belum tersedia.   |

### 11.4 Penyederhanaan Berbasis Template

```mermaid
flowchart LR
  A["MAGMA DATA"] --> B["DATA VALIDATION"]
  B --> C["STRUCTURED INFORMATION"]
  C --> D["TEMPLATE + RULE-BASED RULES"]
  D --> E["CONTENT VALIDATION"]
  E --> F["CHARACTER AUDIO / TEXT"]
```

Tidak ada LLM generatif. Penyederhanaan memakai template terkurasi dan aturan deterministik. Informasi resmi (status aktivitas, tingkat peringatan, waktu publikasi) tetap berasal dari sumber data dan ditampilkan apa adanya. Jika template tidak tersedia, aplikasi tetap berfungsi dengan teks resmi mentah + atribusi.

# Bagian VI — Non-Functional Requirements

## 12. Performance

PHANDU harus:

- Cepat dibuka melalui browser dan ringan pada perangkat kelas menengah ke bawah.

- Tidak mengunduh seluruh aset animasi sekaligus.

- Menggunakan cache untuk data yang sesuai dan mengoptimalkan ukuran gambar serta audio.

- Tetap menampilkan informasi terakhir yang tersimpan ketika koneksi terganggu.

## 13. Accessibility

| **Kelompok pengguna**    | **Kebutuhan implementasi**                                                                                       |
|--------------------------|------------------------------------------------------------------------------------------------------------------|
| Anak-anak                | Karakter mudah dikenali, bahasa sederhana, visual komunikatif.                                                   |
| Lansia                   | Ukuran teks mudah dibaca, tombol cukup besar, kontras warna memadai, informasi audio tersedia.                   |
| Literasi digital rendah  | Navigasi sederhana, tidak terlalu banyak menu, bebas istilah teknis berlebih, instruksi bertahap.                |
| Keterbatasan pendengaran | Informasi audio wajib memiliki teks pendukung.                                                                   |
| Keterbatasan penglihatan | Komponen penting mendukung screen reader, informasi tidak hanya dibedakan lewat warna, tersedia teks alternatif. |

## 14. Security Requirements

66. Semua komunikasi menggunakan HTTPS.

67. Kredensial MAGMA hanya berada di backend.

68. Environment variable digunakan untuk menyimpan rahasia.

69. Validasi input dilakukan di backend.

70. Endpoint yang memproses data pribadi dilindungi.

71. Data lokasi hanya diproses sesuai izin pengguna.

72. Kontak tepercaya tidak dapat diakses sembarangan.

73. Logging tidak boleh mencatat secret atau token.

74. Error tidak boleh menampilkan informasi internal sensitif.

75. Sistem harus memiliki mekanisme pembatasan permintaan (rate limiting).

## 15. Privacy Requirements

Data pribadi yang mungkin diproses: lokasi pengguna, nomor telepon atau kontak tepercaya, preferensi notifikasi, dan riwayat konfirmasi keselamatan.

Prinsip pengelolaan:

- Meminta persetujuan secara jelas.

- Mengumpulkan data seperlunya.

- Menjelaskan tujuan penggunaan.

- Memberikan kontrol kepada pengguna.

- Tidak membagikan data tanpa persetujuan.

- Menentukan masa penyimpanan data.

# Bagian VII — User Interface & Design System

## 16. Design Philosophy

PHANDU harus memiliki karakter visual yang **friendly, trustworthy, accessible, calm, clear, dan human-centered**. Aplikasi tidak boleh terlihat seperti dashboard teknis yang dipindahkan begitu saja ke perangkat mobile.

### 16.1 Visual Hierarchy

76. Kondisi dan informasi penting.

77. Pesan karakter.

78. Panduan tindakan.

79. Informasi pendukung.

80. Detail teknis dan sumber data.

### 16.2 Warna

| **Fungsi** | **Warna**     |
|------------|---------------|
| Primary    | Biru tua      |
| Secondary  | Biru muda     |
| Background | Putih hangat  |
| Normal     | Hijau         |
| Attention  | Kuning        |
| Warning    | Oranye        |
| Critical   | Merah         |
| Text       | Abu-abu gelap |

Warna harus digunakan secara konsisten dan tidak boleh menjadi satu-satunya penanda kondisi.

### 16.3 Typography

- Gunakan font sans-serif yang mudah dibaca.

- Hindari ukuran teks terlalu kecil.

- Gunakan hierarki heading yang jelas.

- Batasi paragraf panjang.

- Gunakan bahasa Indonesia yang sederhana.

### 16.4 Character Design

Karakter harus memiliki identitas visual yang konsisten, ramah untuk berbagai usia, memiliki ekspresi yang mudah dikenali, animasi yang tidak berlebihan, dan tidak menggunakan ekspresi yang membuat pengguna panik tanpa alasan.

# Bagian VIII — PWA Requirements

## 17. Progressive Web App

### Fitur PWA

- Installable & responsive.

- Web app manifest & service worker.

- Cache assets & offline fallback.

- Push notification (jika didukung perangkat).

- Optimasi untuk koneksi terbatas.

### Offline Mode

Ketika internet terputus, pengguna masih dapat membuka halaman yang tersimpan, melihat informasi terakhir yang berhasil disimpan, membaca panduan mitigasi yang telah diunduh, dan melihat waktu pembaruan data terakhir. Status offline harus terlihat jelas agar pengguna tidak mengira data lama adalah kondisi terkini.

# Bagian IX — Database Design

## 18. Rancangan Entitas Database

> **Revisi stack (v1.1):** tidak ada akun pengguna di server. D1 hanya menyimpan cache dan data
> operasional. Preferensi, lokasi pilihan, dan kontak tepercaya disimpan **lokal di perangkat**
> (IndexedDB/localStorage). "Saya aman" memakai Web Share API / `wa.me`, bukan tabel server.

| Tabel D1 | Fungsi |
|---|---|
| cache | payload ternormalisasi + `hash` + `source_updated_at` + `fetched_at` + status |
| job_state | jadwal job cron + `retry_after_until` (untuk 429) |
| quota | penghitung request MAGMA harian (UTC) |
| zone_cache | cache lookup zona per sel grid (TTL 7 hari) |
| push_subscriptions | langganan Web Push (endpoint + keys + `volcano_codes`) |
| level_history | riwayat perubahan level resmi gunung api |

Panduan mitigasi disimpan sebagai konten statis di `packages/shared/src/guides/` (bukan tabel DB).
Struktur final mengikuti `PRD.md` §11 dan `docs/ARCHITECTURE.md`.

# Bagian X — Acceptance Criteria

## 19. Kriteria Keberhasilan Fitur

| **Fitur**         | **Acceptance Criteria**                                                  |
|-------------------|--------------------------------------------------------------------------|
| Character Guide   | Karakter dapat berubah state berdasarkan kondisi aplikasi.               |
| Dashboard         | Informasi ditampilkan berdasarkan data yang diterima backend.            |
| Location          | Pengguna dapat memilih lokasi manual maupun menggunakan GPS dengan izin. |
| Disaster Center   | Data dapat dilihat berdasarkan kategori.                                 |
| Disaster Map      | Informasi dapat ditampilkan pada peta.                                   |
| Mitigation Guide  | Pengguna dapat mengikuti panduan langkah demi langkah.                   |
| Notification      | Informasi dapat ditampilkan melalui saluran yang didukung perangkat.     |
| I'm Safe          | Pengguna dapat mengonfirmasi dan melihat status pengiriman.              |
| MAGMA Integration | Backend berhasil mengambil dan mengolah data MAGMA.                      |
| Offline Mode      | Pengguna dapat mengakses konten tersimpan dengan penanda data lama.      |

### Definition of Done

Fitur dianggap selesai jika fungsi berjalan tanpa error kritis, tampilan dapat digunakan di mobile, data sesuai sumber, validasi berhasil, keamanan diperiksa, dan dokumentasi diperbarui.

# Bagian XI — MVP Development

## 20. MVP Scope untuk Hackathon

Lebih baik memiliki beberapa fitur yang benar-benar berfungsi dengan baik daripada banyak fitur yang hanya menjadi tampilan demonstrasi.

### P0 — Wajib untuk Demo

| **Fitur**                      | **Prioritas**                           |
|--------------------------------|-----------------------------------------|
| Interactive Character          | Wajib                                   |
| Dashboard kebencanaan          | Wajib                                   |
| Integrasi MAGMA API            | Wajib                                   |
| Informasi aktivitas gunung api | Wajib                                   |
| Informasi gempa bumi           | Wajib                                   |
| Informasi gerakan tanah        | Jika endpoint tersedia dan relevan      |
| Location awareness             | Wajib                                   |
| Disaster map                   | Wajib                                   |
| Mitigation guide               | Wajib                                   |
| Alert simulation               | Wajib untuk demo, dengan label simulasi |
| I'm Safe                       | Wajib untuk demo                        |
| Responsive PWA                 | Wajib                                   |

### P1 — Pengembangan Selanjutnya

- Push notification.

- AI conversational assistant.

- Educational corner.

- Multi-language.

- Pengembangan fitur kontak tepercaya.

- Pengaturan notifikasi lebih lengkap.

### P2 — Pengembangan Jangka Panjang

- Dashboard untuk relawan.

- Integrasi sistem pemerintah daerah.

- Pengembangan wilayah nasional.

- Analisis tren kebencanaan.

- Personalisasi edukasi.

- Pengembangan sistem distribusi informasi komunitas.

# Bagian XII — Technology Stack

## 21. Teknologi Final

| **Layer**  | **Teknologi** | **Kegunaan** |
|---|---|---|
| Frontend | React 19 + Vite + TypeScript | Membangun aplikasi web |
| Styling | Token CSS (lihat `docs/UI_UX.md`) | Menjaga konsistensi visual & aksesibilitas |
| PWA | Serwist (`serwist`, `@serwist/vite`, `@serwist/window`) | Installable & offline |
| Backend | Hono di Cloudflare Workers | API & logika aplikasi |
| Database | Cloudflare D1 (SQLite) | Cache, kuota, job, push, riwayat level |
| Geospatial | Geospatial API MAGMA + cache per sel | Lookup zona & lapisan WMS |
| Map | MapLibre GL JS + OpenStreetMap | Peta interaktif (atribusi OSM) |
| Animation | Lottie / Rive (lottie-web) | Karakter animasi |
| Audio | Browser Speech / audio assets | Menyampaikan informasi melalui suara |
| Push | Web Push VAPID | Notifikasi saat level berubah/VEN |
| Penyederhanaan | Template + aturan rule-based | Penjelasan sederhana, tanpa LLM |
| Hosting | Cloudflare Pages + Workers | HTTPS gratis |
| Tooling | pnpm, ESLint, Prettier, Vitest, gitleaks | Kualitas & keamanan |
| Android (opsional) | Bubblewrap TWA + Jetpack Glance | Widget |

**Alasan perubahan:** aturan hackathon mewajibkan runtime open source dan kuota MAGMA ketat.
Next.js/Laravel/PostgreSQL/Redis/Leaflet/LLM digantikan stack Cloudflare + TypeScript yang gratis,
portabel, dan sudah diputuskan tim. Detail: `docs/DECISIONS.md` ADR-001 (stack) dan ADR-002 (tanpa LLM).

Seluruh komponen perangkat lunak harus memiliki lisensi yang jelas dan memenuhi ketentuan hackathon.

# Bagian XIII — Project Management

## 22. Timeline Pengembangan Hackathon (10–13 Desember 2026)

| **Tanggal**         | **Aktivitas**                                  | **Hasil**               |
|---------------------|------------------------------------------------|-------------------------|
| 10 Desember         | Finalisasi ide, requirement, dan desain sistem | PRD dan arsitektur      |
| 10 Desember         | Setup repository dan project                   | Development environment |
| 11 Desember         | Backend dan integrasi MAGMA                    | Data berhasil diambil   |
| 11 Desember         | Pengembangan frontend                          | Dashboard               |
| 12 Desember         | Integrasi karakter dan fitur utama             | Aplikasi terintegrasi   |
| 12 Desember         | Integrasi peta dan panduan                     | Fitur utama berjalan    |
| 13 Desember         | Testing dan perbaikan                          | Aplikasi stabil         |
| 13 Desember         | Dokumentasi dan video demo                     | Submission package      |
| Sebelum 14 Desember | Pengumpulan final                              | Submission lengkap      |

## 23. Pembagian Tugas Tim (4–5 Orang)

| **Peran**                   | **Tanggung jawab**                                           |
|-----------------------------|--------------------------------------------------------------|
| Product Manager / Team Lead | Mengatur requirement, prioritas, koordinasi, dan presentasi. |
| UI/UX Designer              | User flow, wireframe, visual design, dan aksesibilitas.      |
| Frontend Developer          | Dashboard, karakter, peta, dan PWA.                          |
| Backend Developer           | Integrasi MAGMA, database, dan API internal.                 |
| Fullstack / QA              | Integrasi sistem, testing, dokumentasi, dan deployment.      |

Satu orang boleh memegang beberapa peran jika jumlah anggota terbatas.

# Bagian XIV — Testing

## 24. Testing Strategy

- **Functional Testing:** Memastikan dashboard menampilkan data, pemilihan lokasi berjalan, peta menampilkan informasi, karakter berubah state, panduan dapat dibuka, dan fitur Saya Aman bekerja sesuai persetujuan.

- **API Testing:** Memastikan autentikasi backend berhasil, data MAGMA diterima, struktur respons sesuai, error ditangani, cache berfungsi, dan rate limit dipatuhi.

- **UI Testing:** Memastikan tampilan responsif di mobile dan desktop, tombol dapat digunakan, karakter tidak menutupi informasi penting, dan teks mudah dibaca.

- **Security Testing:** Memastikan secret tidak terekspos, API internal melakukan validasi, data pengguna tidak diakses tanpa izin, dan informasi sensitif tidak masuk ke log publik.

| Pengujian harus dilakukan pada aplikasi dan infrastruktur milik tim. Pengujian terhadap sistem MAGMA di luar penggunaan normal dan dokumentasi resmi tidak diperbolehkan. |
|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------|

# Bagian XV — Risks & Mitigation

## 25. Risiko Produk

| **Risiko**                     | **Dampak**                            | **Mitigasi**                                                                   |
|--------------------------------|---------------------------------------|--------------------------------------------------------------------------------|
| API tidak tersedia             | Informasi tidak diperbarui            | Cache dan status koneksi.                                                      |
| Data terlambat                 | Informasi tidak lagi aktual           | Tampilkan waktu pembaruan.                                                     |
| GPS ditolak                    | Lokasi tidak diketahui                | Sediakan input lokasi manual.                                                  |
| AI memberikan informasi keliru | Risiko misinformasi                   | Validasi dan template resmi.                                                   |
| Notifikasi tidak terkirim      | Pengguna tidak menerima pemberitahuan | Tampilkan informasi saat aplikasi dibuka dan jelaskan keterbatasan notifikasi. |
| Koneksi internet buruk         | Aplikasi sulit digunakan              | PWA dan offline cache.                                                         |
| Karakter terlalu dominan       | Informasi penting tertutup            | Atur hierarki visual.                                                          |
| Data pribadi bocor             | Risiko privasi                        | Enkripsi, kontrol akses, dan minimisasi data.                                  |
| API terkena rate limit         | Sinkronisasi terganggu                | Centralized polling dan cache.                                                 |

## 26. Risiko Keselamatan Informasi

Aturan wajib untuk menjaga akurasi informasi kebencanaan:

81. Data resmi tidak boleh diubah.

82. Status resmi harus ditampilkan sesuai sumber.

83. AI tidak boleh menentukan tingkat bahaya sendiri.

84. Informasi lama harus diberi penanda.

85. Simulasi harus dibedakan dari peringatan nyata.

86. Pengguna harus mengetahui sumber informasi.

87. Informasi yang tidak tersedia harus dinyatakan tidak tersedia.

88. Panduan harus berasal dari sumber resmi.

89. PHANDU tidak boleh mengklaim menggantikan lembaga berwenang.

# Bagian XVI — Success Metrics

## 27. Key Performance Indicators (KPI)

### Product Metrics

| **Indikator**           | **Cara mengukur**                             |
|-------------------------|-----------------------------------------------|
| API Integration Success | Persentase proses sinkronisasi yang berhasil. |
| Data Freshness          | Umur data sejak pembaruan terakhir.           |
| App Performance         | Waktu pemuatan aplikasi.                      |
| Feature Completion      | Persentase fitur MVP yang berfungsi.          |
| Notification Delivery   | Persentase notifikasi yang berhasil dikirim.  |
| Application Stability   | Jumlah error kritis.                          |

### User Experience & Impact Metrics

- **User Experience:** Pengguna mampu memahami ringkasan informasi, menemukan panduan yang relevan, menggunakan fitur Saya Aman, serta membedakan informasi resmi dan simulasi.

- **Impact:** Peningkatan pemahaman kebencanaan, kesadaran kondisi wilayah, kemudahan akses bagi kelompok rentan, dan ketepatan menemukan panduan.

Target angka KPI ditentukan setelah tersedia pengujian awal dengan pengguna.

# Bagian XVII — Future Development

## 28. Roadmap Produk

90. **Phase 1 — Hackathon MVP:** Integrasi MAGMA, dashboard, karakter interaktif, peta, lokasi, panduan mitigasi, dan konfirmasi keselamatan.

91. **Phase 2 — Public Pilot:** Pengujian bersama masyarakat, perbaikan aksesibilitas, pengembangan notifikasi, edukasi, penyempurnaan sistem lokasi, dan evaluasi keakuratan informasi.

92. **Phase 3 — Regional Expansion:** Ekspansi wilayah di luar DIY, pengembangan kategori informasi, kerja sama komunitas, dan integrasi sumber resmi tambahan.

93. **Phase 4 — National Platform:** Informasi skala nasional, dukungan berbagai bahasa, fitur keluarga/komunitas, dan integrasi ekosistem kebencanaan.

# Bagian XVIII — Product Differentiation

## 29. Apa yang Membuat PHANDU Berbeda?

94. **Official Data** — Informasi bersumber dari MAGMA Indonesia, bukan asumsi.

95. **Human-Centered Communication** — Diterjemahkan melalui visual, audio, dan bahasa sederhana.

96. **Action-Oriented Guidance** — Mengarahkan pengguna ke tindakan relevan berdasarkan pedoman resmi.

| *"Technology should not make disaster information more complicated. It should make people understand what matters."* |
|----------------------------------------------------------------------------------------------------------------------|

# Bagian XIX — Definisi Produk Final

## 30. Product Statement

PHANDU adalah Progressive Web App yang berfungsi sebagai pendamping kesiapsiagaan bencana geologi bagi masyarakat. Dengan memanfaatkan data resmi MAGMA Indonesia, PHANDU mengubah informasi kebencanaan teknis menjadi penjelasan sederhana melalui karakter animasi interaktif, audio, visual, dan panduan tindakan. Melalui fitur informasi berbasis lokasi, pusat informasi kebencanaan, peta interaktif, panduan mitigasi, dan konfirmasi keselamatan, PHANDU dirancang agar inklusif bagi anak-anak, lansia, dan pengguna dengan tingkat literasi digital yang beragam.

## 31. Elevator Pitch

Bayangkan ketika masyarakat mendapatkan informasi bencana, mereka tidak lagi harus memahami laporan teknis yang rumit untuk mengetahui apa yang sedang terjadi.

PHANDU hadir sebagai teman siaga bencana berbasis PWA dengan karakter animasi interaktif yang membantu masyarakat memahami informasi kebencanaan dari MAGMA Indonesia melalui suara, visual, dan panduan sederhana. Dengan informasi yang relevan terhadap lokasi pengguna, panduan mitigasi berdasarkan sumber resmi, serta fitur konfirmasi keselamatan, PHANDU menjembatani kesenjangan antara informasi kebencanaan dan pemahaman masyarakat.

**PHANDU — Teman Siaga, Panduan Saat Bencana.**

# Bagian XX — Glossary

## 32. Istilah yang Perlu Dipahami Semua Anggota Tim

| **Istilah**             | **Penjelasan sederhana**                                                       |
|-------------------------|--------------------------------------------------------------------------------|
| **PRD**                 | Dokumen yang menjelaskan produk, masalah, fitur, dan kebutuhan pengembangan.   |
| **PWA**                 | Website yang dapat dipasang dan digunakan seperti aplikasi.                    |
| **API**                 | Jembatan komunikasi agar dua sistem dapat bertukar data.                       |
| **MAGMA**               | Sistem informasi kebencanaan geologi dari Badan Geologi.                       |
| **PVMBG**               | Pusat Vulkanologi dan Mitigasi Bencana Geologi.                                |
| **Backend**             | Bagian aplikasi yang bekerja di belakang layar.                                |
| **Frontend**            | Bagian aplikasi yang dilihat pengguna.                                         |
| **Database**            | Tempat menyimpan data.                                                         |
| **Cache**               | Penyimpanan sementara agar data dapat diakses lebih cepat.                     |
| **GPS**                 | Teknologi untuk mengetahui lokasi perangkat.                                   |
| **Geospatial**          | Data yang memiliki informasi lokasi geografis.                                 |
| **AI**                  | Teknologi yang membantu komputer memahami dan mengolah informasi.              |
| **UI**                  | Tampilan antarmuka aplikasi.                                                   |
| **UX**                  | Pengalaman pengguna saat menggunakan aplikasi.                                 |
| **MVP**                 | Versi awal produk dengan fitur paling penting.                                 |
| **Acceptance Criteria** | Syarat yang harus dipenuhi agar fitur dianggap selesai.                        |
| **State Management**    | Cara aplikasi mengatur kondisi dan perubahan tampilan.                         |
| **Push Notification**   | Pemberitahuan yang dapat diterima perangkat dari aplikasi.                     |
| **Service Worker**      | Komponen browser yang membantu PWA bekerja dengan cache dan kemampuan offline. |
| **Rate Limit**          | Batas jumlah permintaan yang boleh dilakukan ke API.                           |

# Bagian XXI — Final Product Principles

## 33. Prinsip yang Tidak Boleh Dilanggar

97. **Accuracy First** — Keakuratan informasi lebih penting daripada kecepatan menampilkan informasi yang belum tervalidasi.

98. **Simplicity First** — Pengguna harus dapat memahami informasi tanpa harus memiliki pengetahuan teknis.

99. **Accessibility for Everyone** — Aplikasi harus dapat digunakan oleh berbagai usia dan kemampuan.

100. **Official Source** — Informasi kebencanaan harus memiliki sumber yang dapat ditelusuri.

101. **Privacy by Design** — Lokasi dan informasi pribadi pengguna harus dilindungi sejak awal pengembangan.

102. **AI as an Assistant** — AI membantu menyampaikan informasi, bukan menggantikan otoritas sumber resmi.

103. **Action-Oriented** — Setiap informasi penting harus membantu pengguna menemukan penjelasan dan panduan yang sesuai.

104. **Reliability over Decoration** — Karakter dan animasi harus mendukung pemahaman, bukan mengganggu penyampaian informasi.

**PHANDU — Teman Siaga, Panduan Saat Bencana.**

*Product Requirements Document — MAGMA API Hackathon 2026*
