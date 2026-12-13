---
applyTo: "apps/web/**"
---

# Instruksi Copilot untuk apps/web (Next.js App Router)

Baca `AGENTS.md` lebih dulu (sumber kebenaran). Aturan tambahan:
- Next.js (App Router) + TypeScript strict + Tailwind CSS; 5 layar inti (`PRD.md` §2).
- Jangan memanggil `vsi.esdm.go.id` dan jangan memegang secret MAGMA; panggil `/api/v1/*` saja.
- Peta: Leaflet.js + Esri World Imagery & Reference Hybrid Tiles + fallback cached tiles offline.
- Homescreen zero-clutter: Header ringkas, Phandu + Bubble Chat sinkron Web Speech API (`id-ID`), Baris 8 Stage (`STAGE_1`..`STAGE_8` + simbol arah), Kartu Bencana Aktif.
- Panggil `window.speechSynthesis.cancel()` saat pengguna mengklik ikon bencana baru; unlock audio di interaksi pertama.
- Kirim GPS heartbeat tiap 45 detik saat aktif; simpan cache profil terenkripsi lokal untuk sesi 30 hari.
- Aksesibilitas: target ≥ 48×48px, kontras WCAG AA, `prefers-reduced-motion`, `<Attribution />`, badge `[SIMULASI DEMO]` bila simulasi aktif.
