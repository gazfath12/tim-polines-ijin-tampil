# CLAUDE.md

Ikuti seluruh aturan proyek berikut sebelum menulis kode. `AGENTS.md` adalah sumber kebenaran;
jika ada konflik, `AGENTS.md` menang.

@AGENTS.md
@PRD.md
@docs/ARCHITECTURE.md
@docs/FEATURES.md
@docs/MAGMA_API.md
@docs/BACKEND_PATTERNS.md
@docs/UI_UX.md
@docs/AGENT_WORKFLOW.md

Cara kerja singkat:
1. Sebut ID fitur (`F1`–`F12`) dan tulis rencana ≤ 6 poin sebelum mengubah file.
2. Stack wajib: Next.js + Tailwind + Leaflet + Rive/Lottie + TTS (`apps/web`), Express.js (`apps/api`) + Cloudflare Worker (`apps/worker`) + Supabase (PostgreSQL/PostGIS).
3. Hanya `apps/worker` boleh menghubungi `vsi.esdm.go.id`; jangan pernah menulis secret, token, atau NIK mentah.
4. Selesai: `npm run typecheck && npm run lint && npm run build` (`apps/web` & `apps/api`).
