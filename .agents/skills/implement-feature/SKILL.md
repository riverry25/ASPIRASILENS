---
name: implement-feature
description: "Mengimplementasikan fitur atau memperbaiki bug yang telah disetujui setelah audit. Bukan untuk audit awal."
---

# implement-feature

Pastikan audit approval tercatat. Baca PRD/ARCHITECTURE/TESTING dan domain docs. Identifikasi requirement ID, reproduksi bug secara aman, cari reuse dan call sites. Buat plan dan scope; minta approval jika lintas modul, dependency, data, auth, eksternal, kontrak atau desain. Implementasi diff minimal; jaga compatibility, validation, error dan audit. Jalankan unit/integration/regression pada fixture terisolasi; review diff dan update docs/changelog/status. Laporkan bukti, rollback dan next step; jangan lanjut sendiri.

## Output
Laporkan tindakan, bukti, hasil tes atau NOT RUN, risiko, blocker, dan rekomendasi berikutnya. Patuhi AGENTS.md dan berhenti pada approval gate.
