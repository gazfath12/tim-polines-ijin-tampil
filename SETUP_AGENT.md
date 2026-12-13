# SETUP_AGENT.md — Setup Vibe Coding PHANDU (PRD v2.0)

Untuk seluruh anggota tim. Ikuti berurutan agar lingkungan lokal dan aturan agen sinkron dengan `PRD.md` v2.0.

---

## 1. Prasyarat

| Alat | Versi | Cek |
|---|---|---|
| Node.js + pnpm | Node 22 LTS, pnpm 9+ | `node -v && pnpm -v` |
| PHP + Composer | PHP 8.3+, Composer 2.x | `php -v && composer -V` |
| Docker Desktop | terbaru (PostgreSQL+PostGIS & Redis) | `docker -v` |
| Git & gitleaks | terbaru | `git --version && gitleaks version` |
| curl + jq | terbaru (lead backend) | `jq --version` |

---

## 2. Integrasi Aturan Agen

Seluruh file aturan di repo ini sudah menunjuk ke [`AGENTS.md`](AGENTS.md) sebagai sumber kebenaran:
- `AGENTS.md` (Codex, Antigravity)
- `CLAUDE.md` (Claude Code)
- `GEMINI.md` (Gemini CLI)
- `.github/copilot-instructions.md` + `.github/instructions/*.instructions.md` (GitHub Copilot)
- `.cursor/rules/*.mdc` (Cursor)
- `.windsurf/rules/00-phandu.md`, `.windsurfrules` (Windsurf)
- `.clinerules/00-phandu.md`, `.roo/rules/00-phandu.md`, `.trae/rules/project_rules.md`
- `.aider.conf.yml`, `opencode.json`

---

## 3. Pengaman Secret Sejak Commit Pertama

Pasang pre-commit hook `gitleaks` agar `.env`, kunci AES-256 NIK, atau kredensial MAGMA tidak pernah masuk git:

```bash
cat > .git/hooks/pre-commit <<'HOOK'
#!/bin/sh
gitleaks protect --staged --redact || { echo "Secret terdeteksi. Commit dibatalkan."; exit 1; }
HOOK
chmod +x .git/hooks/pre-commit
```

---

## 4. Kredensial MAGMA (`MAGMA_MODE=mock` vs `live`)

- Pengembang frontend & umum selalu menggunakan `MAGMA_MODE=mock` dengan fixture di `apps/api/fixtures/`.
- Hanya lead backend yang memegang `MAGMA_APP_ID` + `MAGMA_SECRET_KEY`.
- Untuk login resmi (batas **maks 1 sukses/jam** dan **10 gagal/jam**), jalankan dari root repo:
  ```bash
  ./scripts/magma-login.sh
  ```
- Token disimpan di `apps/api/.env` dan di-cache di Redis; **jangan pernah** menempel token di chat, kode, atau fixture.

---

## 5. Pembagian Peran Tim

| Peran | Tanggung Jawab Utama | Folder |
|---|---|---|
| Lead Backend | MAGMA Poller, Redis token & quota, PostGIS `ST_DWithin`, Timer & Dead-Man's Switch, Auth & AES-256 NIK | `apps/api` |
| Frontend 1 | Welcome/Auth Screen, Homescreen zero-clutter, Phandu + TTS, Baris 8 Stage, Mode `[SIMULASI DEMO]` | `apps/web` |
| Frontend 2 | Satellite Map (Leaflet + Esri), Popup Darurat 2 Fase, Popup Layar Selamat, Service Worker & Push | `apps/web` |
| Desain & Konten | Animasi Rive/Lottie Phandu (7 state), ikon PWA/marker, teks pedoman resmi PVMBG/BNPB | `apps/web/public/assets` |
| QA & Dokumentasi | Fixture MAGMA, unit/feature tests, audit keamanan & `docs/` | `docs/`, `tests/` |

---

## 6. Urutan Eksekusi Prompt Agen

Gunakan template prompt di [`docs/AGENT_WORKFLOW.md`](docs/AGENT_WORKFLOW.md) §3 secara berurutan (`P0` → `P9`):
1. `P0` — Scaffold `apps/web` (Next.js) + `apps/api` (Laravel 12) + `docker-compose.yml` (PostGIS + Redis)
2. `P1` — Migrasi DB (`PRD.md` §5) & Auth Lengkap (`F1`)
3. `P2` — MAGMA Poller, 8 Stage Mapper & Template TTS (`F3`, `F4`)
4. `P3` — Geofencing PostGIS & Heartbeat Lokasi (`F4`)
5. `P4` — Minimalist Homescreen, Phandu & Web Speech TTS (`F2`, `F3`)
6. `P5` — Interactive Satellite Map & Web Push (`F5`)
7. `P6` — Popup Darurat 2 Fase, Timer Evakuasi & Dead-Man's Switch (`F6`)
8. `P7` — Popup Layar Selamat & Statistik Lokal (`F7`)
9. `P8` — PWA Offline & Mode `[SIMULASI DEMO]` (`F8`, `F9`)
10. `P9` — Audit Keamanan (`gitleaks`, `composer audit`, `pnpm audit`, test suite)
