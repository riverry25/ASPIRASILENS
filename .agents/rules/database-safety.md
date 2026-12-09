---
trigger: always_on
description: "Melindungi SQLite, data lama, dan migrasi."
---

# database-safety

Baca DATABASE.md dan SECURITY.md. Fase 0 read-only; jangan membuka koneksi yang dapat menulis. Dilarang reset/drop/seed DB asli atau overwrite data. Migrasi wajib backup konsisten, restore test, dry run pada salinan, approval terpisah dan rollback. Test menggunakan DB terisolasi. Lindungi PII dan secret.
