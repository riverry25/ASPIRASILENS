---
name: database-migration
description: "Merancang, menguji dan menerapkan migrasi SQLite yang diotorisasi; bukan untuk query read-only."
---

# database-migration

Baca DATABASE.md dan SECURITY.md. Audit schema dan dependensi; buat mapping, additive SQL, invariants, backup konsisten dan rollback. Minta izin untuk backup/tes salinan, jangan sentuh DB asli. Uji restore pada path terisolasi, migration/rollback, counts, FK dan integrity; review hasil. Minta persetujuan terpisah sebelum apply live. Jika disetujui, jalankan prosedur terkontrol dengan log tersanitasi; stop saat gagal. Update docs dan changelog sesuai hasil nyata.

## Output
Laporkan tindakan, bukti, hasil tes atau NOT RUN, risiko, blocker, dan rekomendasi berikutnya. Patuhi AGENTS.md dan berhenti pada approval gate.
