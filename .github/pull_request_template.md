## Ringkasan

<!-- Apa yang berubah dan mengapa. Sebut ID fitur. -->

Fitur: F__ — <nama>

## Perubahan

- <file/modul utama>

## Cara uji

```bash
# Frontend (apps/web)
pnpm lint && pnpm typecheck && pnpm test
# Backend (apps/api)
./vendor/bin/pint --test && php artisan test
```

## Checklist (AGENTS.md §11)

- [ ] Tidak ada secret/NIK mentah/password di diff (`gitleaks` lulus)
- [ ] Tidak ada panggilan `vsi.esdm.go.id` di luar `apps/api`
- [ ] Token MAGMA di Redis (maks 1 login/jam); polling ≥ 15–30s; 401/403/429 ditangani sesuai aturan
- [ ] NIK terenkripsi AES-256 + `nik_hash`; password bcrypt; anti-BOLA pada konfirmasi evakuasi
- [ ] Homescreen zero-clutter; 8 Stage pakai simbol arah; atribusi MAGMA/PVMBG tampil
- [ ] `speechSynthesis.cancel()` dipanggil saat ganti klik bencana; Bubble Chat tetap tampil
- [ ] Timer evakuasi & Grace Period 5 menit berjalan via Redis Queue (`UNCONFIRMED_NEED_RESCUE`)
- [ ] Mode demo berlabel `[SIMULASI DEMO]` dan terisolasi dari data resmi
- [ ] Dependensi open source dicatat di `docs/DEPENDENCIES.md`
- [ ] Lint, typecheck, & test frontend/backend lulus

## Catatan reviewer

<!-- Wajib: 1–2 kalimat ringkasan review manusia. -->
