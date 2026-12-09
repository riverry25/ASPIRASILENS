---
name: security-review
description: "Meninjau keamanan autentikasi, PII, API, data eksternal, upload dan risiko AI."
---

# security-review

Baca SECURITY.md dan DATABASE.md. Identifikasi aset, role, trust boundary, secret handling dan data flow. Review auth/IDOR, SQL/XSS, uploads, SSRF, cache, logs, retention, rate limits, dependency/model supply chain, prompt injection, source policy. Jangan echo secret atau data pribadi; audit awal hanya static/read-only. Catat severity, evidence tersanitasi, impact, recommended mitigation dan test. Perubahan auth/secret/data/external memerlukan approval. Setelah izin gunakan negative tests pada fixture terisolasi.

## Output
Laporkan tindakan, bukti, hasil tes atau NOT RUN, risiko, blocker, dan rekomendasi berikutnya. Patuhi AGENTS.md dan berhenti pada approval gate.
