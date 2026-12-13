# GLOSSARY.md — Istilah MAGMA, Kebencanaan & Sistem PHANDU (PRD v2.0)

Gunakan saat menulis teks antarmuka pengguna atau berdiskusi antar-agen.

| Istilah | Penjelasan |
|---|---|
| **MAGMA** | Sistem informasi kebencanaan geologi resmi dari PVMBG, Badan Geologi, ESDM. |
| **PVMBG** | Pusat Vulkanologi dan Mitigasi Bencana Geologi. |
| **BNPB / BPBD** | Badan Nasional / Daerah Penanggulangan Bencana. |
| **VAR / VEN / VONA** | Laporan aktivitas gunung api berkala (VAR), kejadian erupsi (VEN), dan peringatan abu penerbangan (VONA). |
| **Level I–IV** | Tingkat aktivitas gunung api: Normal (I), Waspada (II), Siaga (III), Awas (IV). |
| **8 Stage (`STAGE_1`–`STAGE_8`)** | Pemetaan warna dan simbol arah transisi (`↑`, `↓`, `•`, `≈`, `🌊 !`) kondisi gempa dan gunung api di PHANDU. |
| **KRB** | Kawasan Rawan Bencana (mis. KRB III di lereng Merapi). |
| **TES** | Tempat Evakuasi Sementara (atau Barak Pengungsian / Titik Kumpul Aman). |
| **Geofencing (`ST_DWithin`)** | Deteksi posisi pengguna terhadap radius zona bahaya geospasial lintas batas administratif. |
| **TTS (Text-to-Speech)** | Pembacaan suara Bahasa Indonesia (`id-ID`) via Web Speech API yang sinkron dengan Bubble Chat Phandu. |
| **Golden Time ($T_{\text{evak}}$)** | Batas waktu hitung mundur evakuasi Fase 1 berdasarkan kecepatan berjalan (0,75 m/s rentan vs 1,00 m/s dewasa) dan jarak keluar zona. |
| **Grace Period** | Masa tenggang konfirmasi 5 menit (Fase 2) setelah timer evakuasi habis sebelum data diteruskan ke relawan. |
| **Dead-Man's Switch** | Mekanisme server-side (cron worker + Supabase RPC `process_expired_evacuations()`) yang tetap mengirim lokasi terakhir ke relawan saat timeout meskipun HP mati/offline. |
| **`SAFE_EVACUATED`** | Status konfirmasi selamat saat GPS pengguna sudah berada di luar radius zona bahaya. |
| **`SAFE_AT_SHELTER`** | Status konfirmasi selamat saat pengguna menekan "Saya Aman" namun GPS masih tercatat di dalam radius (mis. di shelter). |
| **`UNCONFIRMED_NEED_RESCUE`** | Status sesi yang melewati batas `T_evak + 5 menit` tanpa konfirmasi — prioritas pengecekan relawan/SAR. |
| **Stale (`Offline Data Lama`)** | Penanda bahwa data belum diperbarui melampaui batas kesegaran (`STALE_AFTER_MINUTES`). |

## Aturan Penulisan Status (Wajib)

| Jangan | Gunakan |
|---|---|
| "Meninggal / Tidak Selamat" | `UNCONFIRMED_NEED_RESCUE` ("Belum Terkonfirmasi — Prioritas Pengecekan Relawan") |
| "Peringatan dini tsunami real-time" | "Analisis geologi PVMBG (berpotensi tsunami / tidak berpotensi tsunami)" |
| Mengubah magnitudo/koordinat/level MAGMA | Kutip angka dan level resmi PVMBG apa adanya |
| Menyamarkan mode simulasi sebagai kejadian nyata | Label tegas **`[SIMULASI DEMO]`** |
