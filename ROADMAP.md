# ASPIRASILENS — Roadmap dan gerbang pengembangan

Versi target, bukan jadwal atau release aktual. Kerjakan satu vertical slice kecil pada satu waktu. Jangan melewati gerbang tanpa bukti dan persetujuan.

| Fase / target | Tujuan | Output dan gate |
|---|---|---|
| 0 / v0.1 | Read-only audit existing | Inventaris file/modul, schema/aggregate, feature matrix, risk register, baseline; laporan disetujui owner |
| 1 / v0.2 | Foundation | Map target→actual, ADR, env/dependency plan, design component inventory, backup/restore plan dan safe test harness; tidak ada migrasi tanpa izin |
| 2 / v0.3 | Core aspirations | F-01/02/03/08/16/17/18: form→persist→review→tracking, role/privasi, regression pass |
| 3 / bagian v0.4 | Dataset dan NLP | F-04/15: data rights, taxonomy, annotation, split, pipeline dan baseline reproducible |
| 4 / v0.4 | ML experiments | F-05/15: model comparison, holdout evaluation, error analysis, registry; model selection disetujui |
| 5 / v0.5 | Needs analytics | F-06/07/08/15: dashboard, topik, similarity, extraction dan transparansi; MVP acceptance |
| 6 / v0.6 | FactCheck & Assistant | F-09/10: evidence, retrieval, review, citations, no fabricated claims, security tests |
| 7 / v0.7 | Government monitoring | F-11/12: indicator, provenance, jurisdiction; portal resmi hanya setelah kerja sama |
| 8 / v0.8 | Public info / external | F-13/14: editorial workflow, source compliance, YouTube policy gate |
| 9 / v0.9→v1.0 | Production readiness | end-to-end, performance, accessibility, security, restore, UAT, deployment plan, approval |

MVP scope = v0.1–v0.5. v0.x adalah milestone target, bukan bukti versi current. Versioning release menggunakan SemVer sesuai repo setelah audit. Tidak ada estimasi tanggal tanpa inventaris dan kapasitas.

## Urutan pekerjaan awal
- [ ] AUD-001: jalankan prompt audit read-only, kumpulkan laporan tanpa mengubah proyek.
- [ ] AUD-002: pemilik meninjau dan menyetujui prioritas serta risiko; catat audit evidence.
- [ ] FND-001: setelah persetujuan, sinkronkan dokumen target dengan struktur aktual (tanpa rewrite).
- [ ] FND-002: tentukan prosedur backup/restore dan test isolation; uji setelah izin.
- [ ] FND-003: perbaiki blocker prioritas tertinggi yang dibuktikan audit, satu perubahan per tugas.
- [ ] CORE-001: verifikasi vertical slice aspirasi: submit→persist→review→tracking.

## Prioritas risiko
P0 = kehilangan data/kebocoran/akses tidak sah; P1 = fungsi inti tidak berjalan, integritas DB/model; P2 = kualitas, maintainability, UX penting; P3 = polish. Jangan mengerjakan fitur baru jika blocker P0/P1 yang relevan belum ditangani. Catat pemilik tugas, requirement, evidence, dependency, status, rollback di PROJECT_STATUS.md. Jika hasil audit mengubah prioritas, revisi roadmap dengan persetujuan.
