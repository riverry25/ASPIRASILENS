# ASPIRASILENS — Status kerja dan handoff

Update awal: 9 Desember 2026 | Blueprint 1.0 | Fase aktif: 0 | Task aktif: AUD-001 | Audit approval: **BELUM**.

Dokumen ini menjadi sumber kebenaran progres aktual, bukan daftar fitur target. Perbarui setelah tugas disetujui dan dikerjakan. Jangan mengubah status menjadi VERIFIED tanpa bukti.

## 1. Baseline dari pemilik (belum diverifikasi)
| Area | Dilaporkan | Status bukti |
|---|---|---|
| Runtime | Python, Streamlit, SQLite, proyek ~/Downloads/AspirasiLens | REPORTED |
| Database | Struktur modular, ada data yang harus dijaga | REPORTED |
| YouTube | YouTube Data API v3 terintegrasi | REPORTED |
| NLP | preprocessing Indonesia, normalisasi kata | REPORTED |
| Privacy | anonimisasi informasi pribadi, audit log | REPORTED |
| Classifier | rule-based dan semantic lexicon | REPORTED |
| IndoBERT fine-tuned | belum dilatih menurut pemilik | NOT IMPLEMENTED (reported) |
| Tests, deployment, actual schema, model metrics | belum diperiksa | UNKNOWN |

## 2. Task aktif
AUD-001 — audit proyek read-only. Input: root proyek di MacBook. Output: laporan dalam chat dengan file:line, perintah aman, schema tanpa PII, feature status, risiko, usulan urutan. Batas: tidak ada edit, live API, training, install, startup berisiko, commit. Next: review owner; jangan lanjut implementation.

## 3. Catatan kerja (isi saat ada bukti)
| Task | Requirement | Status | Evidence/test | Risiko/next |
|---|---|---|---|---|
| DOC-001 | Dokumentasi blueprint | PREPARED (belum dipasang) | Paket Markdown v1.0 | review/copy aman |
| AUD-001 | Audit | TODO | — | inspeksi repo |

Status: TODO, REPORTED, UNKNOWN, IN PROGRESS, BLOCKED, IMPLEMENTED (belum tes), VERIFIED, DEFERRED. Untuk test: PASS/FAIL/NOT RUN/SKIP + alasan. Catat file aktual, perubahan terakhir, dependensi, keputusan/ADR, tes dan rollback; jangan hapus histori penting. Jangan memasukkan secret/PII.

## 4. Jalur preview desain yang diotorisasi — 9 Desember 2026

Pemilik memberi izin khusus untuk preview React mandiri. UI-PREVIEW-01 mencakup tampilan F-01 sampai F-18. Fase 0 aplikasi utama dan persetujuan AUD-001 tetap terbuka. Workspace Windows yang diperiksa berisi blueprint dan perangkat pendukung dokumentasi. Folder lama di lokasi Downloads yang disebut pemilik tidak ditemukan. Entrypoint Python, skema SQLite, integrasi YouTube, dan artefak model lama belum dapat diverifikasi.

| Tugas | Status | Bukti |
|---|---|---|
| UI-PREVIEW-01 | READY FOR DESIGN REVIEW | [Panduan, rute dan cara menjalankan](frontend-preview/README.md). Seluruh 18 kelompok menggunakan fixture di memori. |
| Verifikasi frontend | PASS | TypeScript, ESLint, Vite build dan 24 tes Playwright lulus. Browser membuka 23 rute pada 320, 390, 768, 1280, dan 1440 px. [Screenshot desktop dan mobile](frontend-preview/review/screenshots/). |
| Design freeze | Menunggu pemilik | Review alur warga → moderasi → instansi → pelacakan serta keterbacaan pada mobile. |

Keputusan preview menggunakan tema terang, unit instansi fiktif Bandung, data lokal deterministik, dan lima peran demonstrasi. Pengujian aplikasi lama, pengujian perangkat fisik, serta audit aksesibilitas menyeluruh belum dilakukan. Pemulihan sesi melalui **Reset Preview Data**. Hentikan Vite untuk menonaktifkan preview.
