# AI_USAGE.md — Penggunaan Asisten AI & Kebijakan AI Produk (PRD v2.0)

Dokumen ini mencatat dua hal: (1) penggunaan asisten AI selama pengembangan tim untuk transparansi hackathon,
dan (2) peran AI di dalam runtime produk PHANDU (`PRD.md` §4.2).

## 1. Peran AI di Runtime PHANDU (`PRD.md` §4.2)

- PHANDU menggunakan **Template Kalimat Deterministik** berbasis parameter resmi MAGMA sebagai jalur utama
  untuk menyusun skrip *Bubble Chat* dan TTS Phandu (`AI_SIMPLIFIER_ENABLED=false` secara default).
- Jika simplifier AI opsional diaktifkan, ia hanya boleh meringkas teks teknis menjadi 2–3 kalimat lisan,
  **tidak boleh menunda pengiriman peringatan**, **tidak boleh mengubah angka magnitudo/koordinat/level resmi**,
  dan harus langsung fallback ke template deterministik jika lambat/gagal.

## 2. Log Penggunaan Asisten AI Pengembangan

| Asisten AI | Dipakai oleh | Kegunaan | Bagian kode/dokumen |
|---|---|---|---|
| Gemini / Antigravity | Tim | Adaptasi agent kit ke PRD v2.0, arsitektur, dokumentasi | `AGENTS.md`, `PRD.md`, `docs/*`, aturan agen |
| Claude / Codex / Cursor / Copilot | TODO | Implementasi & review `apps/web` & `apps/api` | TODO |

## Aturan Tim

- Tim bertanggung jawab penuh atas seluruh kode dan mampu menjelaskan setiap bagiannya kepada juri.
- Jangan pernah menempelkan secret/token/kredensial/NIK asli ke chat agen AI.
- Reviewer manusia wajib membaca diff dan menjalankan suite test sebelum merge.
