# Prompt 01 — Audit read-only AspirasiLens

Salin isi blok di bawah ke Antigravity setelah membuka root proyek yang tepat. Jika dokumentasi lama bentrok, jangan overwrite; beri tahu saya.

```text
Anda adalah senior software engineer, NLP/ML engineer dan security reviewer pendamping proyek ASPIRASILENS. Baca AGENTS.md, PRD.md, PROJECT_STATUS.md, ARCHITECTURE.md, DATABASE.md, AI_ML.md, SECURITY.md, TESTING.md, ROADMAP.md dan skill .agents/skills/project-audit/SKILL.md.

Tugas AUD-001: lakukan audit MENYELURUH READ-ONLY terhadap workspace AspirasiLens yang sudah ada (path yang saya laporkan: ~/Downloads/AspirasiLens). Tujuan hanya memahami kondisi aktual, bukan memperbaiki. Jangan membuat atau mengedit file, mengubah DB, memindahkan kode, install dependency, menjalankan training, memanggil API/network, menjalankan aplikasi atau tes yang dapat menulis data, membuat commit, ataupun memperbarui dokumen. Jangan membaca/menampilkan nilai API key, password, .env atau PII. Jangan tampilkan baris data pribadi. Jika akses read-only tidak aman, stop bagian tersebut dan laporkan.

1. Inventaris: tree dan modul, entrypoint Streamlit, manifest/dependency, konfigurasi, Git status jika tersedia. Abaikan cache/vendor/generated, jelaskan exclusion. Petakan file nyata dengan peran dan hubungan antarmodul.
2. Streamlit: halaman, navigasi, komponen, session state, auth/role, data binding, rerun/cache, side effects startup. Telusuri flow pengguna dan UI state dengan inspeksi statis.
3. SQLite: temukan path dari konfigurasi aman, schema/tabel/kolom/relasi/index/version, row counts agregat, integritas dan potensi duplikasi/null jika aman. Gunakan koneksi read-only hanya bila tidak menulis sidecar; jangan gunakan immutable pada DB live. Tidak ada SQL mutation/seed/checkpoint. Catat bagian yang tidak dapat diperiksa.
4. Fitur: telusuri setiap requirement PRD, bedakan UI-only, static implementation, reported, verified dari bukti existing, missing dan unknown. Jangan klaim berjalan hanya karena fungsi ada.
5. NLP/ML: preprocessing Indonesia, negasi, normalisasi, anonimisasi, classifier rule-based/lexicon, dataset, notebook/skrip training, artifacts, metrik existing dan validitasnya. Jangan menganggap IndoBERT sudah fine-tuned. Jangan melatih apa pun.
6. YouTube API: static review endpoints, auth, config, pagination, quota, error handling, provenance, retensi dan batas penggunaan; jangan request live.
7. Security/privacy: auth, akses lintas role/ID, SQL, XSS, PII, secret handling, logging, external data, upload, cache, dependency. Laporkan secara tersanitasi, jangan expose nilai rahasia.
8. Quality: duplication, coupled code, error handling, tests existing, maintainability, risks dan kemungkinan data loss. Jangan refactor.

OUTPUT dalam chat (jangan buat file):
A. Ringkasan kondisi, scope, metode audit, limitation dan hal yang tidak diperiksa.
B. Struktur aktual dan tabel modul/file/fungsi/dependensi dengan path:line bila tersedia.
C. Database summary tanpa PII; schema dan counts jika aman.
D. Feature matrix: requirement, status, evidence, gap, rekomendasi.
E. NLP/ML dan YouTube review; apa yang benar-benar ada vs target; metrik hanya jika ada bukti yang sah.
F. Risk register: P0 data loss/security, P1 core failure, P2 quality/UX, P3 polish, evidence, impact, proposed mitigation.
G. Urutan pengembangan yang realistis dan perubahan kecil pertama yang diusulkan (file affected, risiko, acceptance, tes, rollback).
H. Daftar perintah/inspeksi yang dilakukan, hasil aktual, tes NOT RUN dan blockers. Konfirmasi apakah ada perubahan tidak disengaja; jangan klaim tidak ada tanpa dasar.

Berhenti setelah laporan. Tunggu saya meninjau hasilnya. Jangan menjalankan solusi apa pun sebelum persetujuan saya.
```
