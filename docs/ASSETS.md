# ASSETS.md — Aset Visual, Karakter Phandu & Audio (PRD v2.0)

Catat setiap aset (animasi Rive/Lottie, ilustrasi, ikon PWA/peta, dan klip suara jika ada) beserta
pembuat/sumber dan lisensinya. Aset harus buatan tim atau berlisensi open/jelas.

| Aset | Pembuat/sumber | Lisensi | Catatan |
|---|---|---|---|
| Karakter PHANDU — `Idle / Calm` | Tim | Milik tim / lisensi proyek | Level I Normal / menyapa tenang |
| Karakter PHANDU — `Informing` | Tim | Milik tim / lisensi proyek | Waspada II / gempa non-tsunami / tips |
| Karakter PHANDU — `Alert` | Tim | Milik tim / lisensi proyek | Siaga III |
| Karakter PHANDU — `Critical Alert` | Tim | Milik tim / lisensi proyek | Awas IV / Tsunami / Grace Period 5m |
| Karakter PHANDU — `Guiding` | Tim | Milik tim / lisensi proyek | Popup Darurat Fase 1 |
| Karakter PHANDU — `Completed / Relieved` | Tim | Milik tim / lisensi proyek | Popup Layar Selamat |
| Karakter PHANDU — `Uncertain / Stale` | Tim | Milik tim / lisensi proyek | Data kedaluwarsa (`Offline Data Lama`) |
| Suara TTS Bahasa Indonesia | Web Speech API (`id-ID`) | Bawaan browser | Wajib sinkron dengan Bubble Chat |
| Ikon PWA 192/512 + maskable | Tim | Milik tim / lisensi proyek | Dilarang memakai logo PVMBG/Badan Geologi/ESDM |
| Peta Satelit Hybrid Tiles | Esri World Imagery + Reference | Ketentuan Esri + atribusi | Fallback cached tiles ringan saat offline |
| `apps/web/public/images/phandu-mascot.png` | Tim (Stitch/Kilo asset) | Milik tim / lisensi proyek | Maskot gunung api Kilo berhelm keselamatan |
| `apps/web/public/images/status-*.png` | Tim (Stitch export) | Milik tim / lisensi proyek | 5 ikon status bencana (`tsunami`, `awas`, `siaga-naik`, `gempa`, `siaga-turun`) |

## Aturan

- Jangan memakai logo resmi PVMBG, Badan Geologi, atau Kementerian ESDM.
- Setiap output TTS wajib tampil sebagai teks di *Bubble Chat* untuk aksesibilitas dan fallback saat autoplay diblokir.
- File animasi Lottie/Rive dijaga ringan (< 200 KB per file bila memungkinkan) dan menghormati `prefers-reduced-motion`.
