---
name: project-audit
description: "Mengaudit proyek secara read-only sebelum perubahan kode, database, atau pengembangan fitur."
---

# project-audit

Baca AGENTS.md, PROJECT_STATUS.md, DATABASE.md dan SECURITY.md. Konfirmasi root dan status Git tanpa perubahan. Inventaris file dan manifest, abaikan dependency/cache/generated binaries; catat yang tidak bisa diperiksa. Jangan tampilkan isi .env, credential, PII atau data mentah. Telusuri entrypoint Streamlit, halaman, session/rerun, startup side effects, services, auth, DB path dan koneksi. Inspeksi SQLite dengan metode read-only aman dan agregat; jika WAL/sidecar tidak aman, stop bagian DB. Inspeksi NLP preprocessing, classifier, artifacts, training/evaluation evidence, YouTube API endpoint/quota/retention, secrets handling, tests, error handling. Jangan startup, import modul berisiko, install, network, training, test yang menulis, atau membuat laporan file tanpa izin. Buat matriks fitur dengan status REPORTED/STATIC FOUND/VERIFIED/UNKNOWN, file:line, risiko P0–P3, blocker dan urutan perbaikan. Laporkan tes NOT RUN secara eksplisit. Gunakan docs/audits/AUDIT_TEMPLATE.md; output di chat, tunggu review.

## Output
Laporkan tindakan, bukti, hasil tes atau NOT RUN, risiko, blocker, dan rekomendasi berikutnya. Patuhi AGENTS.md dan berhenti pada approval gate.
