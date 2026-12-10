# ASPIRASILENS — Katalog skills Antigravity

Katalog manusia, bukan pengganti `SKILL.md`. Baca AGENTS.md dahulu. Skills berisi prosedur, tidak memberi izin melewati fase 0 atau approval gate.

| Skill | Kapan digunakan | Dokumen terkait |
|---|---|---|
| [project-audit](.agents/skills/project-audit/SKILL.md) | Inventaris awal atau audit read-only | PROJECT_STATUS, DATABASE, SECURITY |
| [implement-feature](.agents/skills/implement-feature/SKILL.md) | Fitur/bug setelah persetujuan audit | PRD, ARCHITECTURE, TESTING |
| [create-ui](.agents/skills/create-ui/SKILL.md) | Halaman/komponen/UI fix | DESIGN, PRD, TESTING |
| [train-model](.agents/skills/train-model/SKILL.md) | Dataset, eksperimen, registry | AI_ML, SECURITY, TESTING |
| [database-migration](.agents/skills/database-migration/SKILL.md) | Perubahan schema/data terotorisasi | DATABASE, ARCHITECTURE |
| [security-review](.agents/skills/security-review/SKILL.md) | Auth, API, privacy, external content | SECURITY, TESTING |
| [regression-testing](.agents/skills/regression-testing/SKILL.md) | Verifikasi setelah perubahan | TESTING, PROJECT_STATUS |
| [evidence-ai](.agents/skills/evidence-ai/SKILL.md) | FactCheck dan chatbot berbasis bukti | AI_ML, SECURITY, PRD |
| [project-rules-gate](.agents/skills/project-rules-gate/SKILL.md) | Governance aturan proyek, skill gate, 500-LOC gate, Pojok Mentor | AGENTS, ARCHITECTURE, DESIGN |
| [security-audit-gate](.agents/skills/security-audit-gate/SKILL.md) | Audit OWASP Top 10, secret scanning, dan cek dependensi pra-rilis | SECURITY, TESTING |
| [cloudflare-security-audit](.agents/skills/cloudflare-security-audit/SKILL.md) | Audit keamanan source-first multi-fase berbasis bukti | SECURITY, TESTING |
| [design-md](.agents/skills/design-md/SKILL.md) | Menjaga kontrak token desain dan mencegah design drift | DESIGN, PRD |
| [ui-ux-pro-max](.agents/skills/ui-ux-pro-max/SKILL.md) | Kualitas visual, kontras WCAG, responsivitas mobile, anti-AI-slop | DESIGN, PRD, TESTING |
| [anti-ai-writing](.agents/skills/anti-ai-writing/SKILL.md) | Audit dan penyuntingan teks ID/EN agar natural dan bebas klise AI | PRD, README, DESIGN |
| [ci-cd-release-ready](.agents/skills/ci-cd-release-ready/SKILL.md) | Pipeline CI/CD, manajemen env aman, dan kesiapan rilis produksi | ROADMAP, SECURITY, TESTING |
| [vercel-react-best-practices](.agents/skills/vercel-react-best-practices/SKILL.md) | Optimasi performa React, data fetching, dan efisiensi re-render | ARCHITECTURE, DESIGN |
| [supabase-postgres-best-practices](.agents/skills/supabase-postgres-best-practices/SKILL.md) | Arsitektur PostgreSQL/Supabase, RLS, RPC, dan keamanan query | DATABASE, SECURITY |

Pemakaian: agent dapat membaca skill secara otomatis atau pengguna dapat menyebut skill dengan nama/path (mis. `/project-audit` jika didukung versi Antigravity). Jika discovery tidak bekerja, minta agent membaca file secara eksplisit. Jangan membuat skill ganda dengan nama sama. Dokumentasi resmi: https://antigravity.google/docs/skills/ dan https://antigravity.google/docs/rules/ (diperiksa 9 Desember 2026). Cek workspace yang dibuka adalah root proyek; versi UI/CLI yang terpasang dapat berbeda.
