# ASPIRASILENS — Status kerja dan handoff

14 Desember 2026 · Konsep D kini aktif di `/` melalui AtlasHero. Tombol lokasi membuka laporan terpilih dalam ringkasan wilayah. Kontrol perbandingan tetap khusus demo. Untuk kembali ke tampilan sebelumnya, pulihkan impor dan nilai bawaan Hero ke Ref01Hero di LivingAtlas.tsx.

14 Desember 2026 · Demo beranda D, E, F tersedia bersama A–C untuk perbandingan lokal. Belum ada pergantian beranda utama.

14 Desember 2026 · Tiga demo beranda di /demo/beranda/a, /b dan /c menunggu tinjauan. Beranda utama tetap menggunakan Ref01Hero.

13 Desember 2026 · Jejaring Analisis Kebutuhan diperbarui. Uji lokal terpilih Playwright 14/14, termasuk simulasi 0 hingga 1.000 laporan. Lint dan build lulus. Ekstraksi berbasis aturan, tanpa perubahan data atau model server.

13 Desember 2026 · Analisis Kebutuhan (/kebutuhan) memakai tema terang dan renderer terrain Dashboard. Filter wilayah, kategori, tahap dan tanggal menggunakan parameter URL lintas tab.

13 Desember 2026 · **AI FactCheck Hybrid Live v2 (F-09) terimplementasi dan terverifikasi lokal.** Halaman `/factcheck` (`LiveFactcheck.tsx`) menyediakan satu meja input gabungan (pertanyaan/klaim + tautan YouTube/artikel sekaligus), pemilih komentar YouTube 1-klik yang disaring otomatis khusus keluhan warga oleh model NLP `comment_intent` (holdout Macro F1 `0.8792`), serta kartu Jawaban Langsung & Risiko Hoaks. Bukti dicari paralel dari **Wikipedia Indonesia API**, **Google News RSS Indonesia** (gratis tanpa API key), **Google Fact Check Tools API** (opsional), **Gemini Google Search Grounding** (opsional), dan **Korpus Supabase**. Model NLP (`2026.12.13-v2`, `TF-IDF + Calibrated Linear SVM` ber-SHA-256, bukan IndoBERT fine-tuned) dan seluruh suite verifikasi lulus: `test:database` PASS, `pytest` **36/36 PASS**, `typecheck`/`lint`/`build` PASS, Playwright `connected.spec.ts` **7/7 PASS** (exit 0). Migrasi SQL aditif `frontend-preview/supabase/002_factcheck.sql` menunggu eksekusi pemilik di SQL Editor Supabase.

12 Desember 2026 - Preferensi sidebar frontend-preview berlaku lintas sesi dan peran. Data privat tetap dibatasi oleh identitas aktif. [Bukti pengujian sidebar](docs/audits/sidebar-screenshots/)

11 Desember 2026 · **Atlas Nusantara menjadi beranda frontend-preview di `/`.** Rute `/review/atlas/a` membuka edisi yang sama. Halaman sebelumnya tersedia di `/review/atlas/sebelumnya` untuk perbandingan.

11 Desember 2026 · **Pemilik memilih A, Atlas Nusantara.** Edisi lengkap tersedia di `/review/atlas/a` dan lulus 58 tes Playwright lokal. Integrasi ke `/` menunggu persetujuan. [Hasil dan tangkapan layar](frontend-preview/review/living-atlas/README.md)

11 Desember 2026 · **Living Civic Atlas menunggu pemilihan konsep oleh pemilik.** Tiga prototipe berjalan pada `/review/atlas`. Pemeriksaan lokal mencakup enam lebar layar dan 56 tes Playwright. [Galeri](frontend-preview/review/living-atlas/index.html) · [Hasil dan batas pengujian](frontend-preview/review/living-atlas/README.md)

11 Desember 2026 ? **Koreksi arsitektur desain V4.1 terverifikasi lokal di `frontend-preview/`.** Dasbor menggunakan kelas tema analitik dari navigasi hingga kanvas. Filter, peta, inspektor, dan kendali waktu menjadi satu ruang kerja. Jejaring, inbox, register program, jurnal, dan akun diperiksa pada lima viewport. Typecheck, lint, build, PGlite, dan 49 tes Playwright lulus. Matriks Chrome mencatat 220 pemeriksaan per versi tanpa galat runtime atau overflow horizontal yang terdeteksi. [Galeri perbandingan](frontend-preview/review/v41/index.html) ? [Bukti dan pemulihan](frontend-preview/review/v41/README.md)

11 Desember 2026 · **Redesign AspirasiLens V4 terverifikasi lokal di `frontend-preview/`.** Pemilik menyetujui audit baca-saja frontend dan lingkup implementasi V4. Peta dan waktu menyatu di dasbor, Analisis Kebutuhan memiliki tiga tampilan dengan filter bersama, dan halaman publik serta ruang riset memakai komposisi baru. Typecheck, lint, build, PGlite, dan 46 tes Playwright lulus dengan exit 0. Matriks Chrome mencakup 119 pemeriksaan pada tujuh ukuran viewport tanpa overflow horizontal atau galat runtime yang terdeteksi. [Desain V4](frontend-preview/DESIGN.md) · [Bukti dan pemulihan](frontend-preview/review/v4/README.md) · [Lingkup keputusan](docs/decisions/ADR-002-preview-v4.md)

10 Desember 2026 · **Redesign UI/UX V3 (Calm Editorial Civic Intelligence) selesai diimplementasikan dan terverifikasi pada `frontend-preview/`.** Palet V3 (`#142B3B`, `#087F8C`, `#3868C9`, `#F5F7F9`, kanvas gelap `#0B1521` khusus Peta 3D & Semantic Topic Network), sidebar terang Linear-style, grafik adaptif `ChartFrame` (OWID/ONS), stepper riwayat jujur, penghapusan jargon teknis publik, dan responsivitas 7 viewport (0 overflow) telah diuji. `typecheck`, `lint`, `build`, `test:database`, dan **43/43 tes Playwright** lulus (exit 0). [Design System V3](docs/UI_DESIGN_SYSTEM_V3.md) · [Laporan Redesign V3](docs/UI_REDESIGN_V3_REPORT.md).

10 Desember 2026 · **Frontend V2 masuk review desain pemilik.** Pekerjaan ini melanjutkan frontend React pada baseline Gemini. Ruang lingkupnya mencakup visualisasi wilayah dan waktu, penelusuran bukti, alur operasional simulasi, dan navigasi menuju data publik. TypeScript, ESLint, build, tes database lokal dan 43 tes Playwright lulus. [Laporan review V2](frontend-preview/review/redesign/REVIEW.md) · [Usulan desain](docs/design/DESIGN_V2_PROPOSAL.md).

10 Desember 2026 · Paket integrasi lokal Supabase untuk F-01/02/03/07/11/12/13/17 tersedia di `/terhubung/dashboard`. Migrasi PostgreSQL dan penugasan petugas di proyek tujuan menunggu pemilik. Pengujian kontrak database memakai PGlite, Auth dan Data API pada tes browser menggunakan respons sintetis. [Keputusan dan lingkup](docs/decisions/ADR-001-mode-supabase.md).

Verifikasi lokal paket integrasi: `npm run test:database`, `npm run lint`, `npm run build`, dan `npm test` lulus dengan exit 0. Sebanyak 26 tes Playwright lulus. Lima halaman pengunjung mode terhubung juga diperiksa di Chrome pada lebar 320 px.

10 Desember 2026 · Integrasi baca tabel sintetis `aspirasi_uji` terverifikasi di Chrome. Halaman sumber Supabase menampilkan Contoh A dan menyembunyikan Contoh B. Build TypeScript/Vite dan lint lulus. Pengiriman aspirasi tetap memakai simulasi lokal. Pilih sumber Simulasi lokal untuk kembali ke fixture.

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
| DOC-001 | Dokumentasi blueprint | PREPARED | Paket Markdown v1.0 | review/copy aman |
| AUD-001 | Audit repo existing Python | TODO | — | inspeksi repo Python |
| UI-V4 | Redesign preview React, F-01/06/07/08/09/10/11/13/15/17/18 | VERIFIED (lokal) | [Review V4](frontend-preview/review/v4/README.md) | Review visual pemilik |
| SUP-001 | Integrasi Supabase & UI/UX Dinamis Non-AI | VERIFIED (frontend-preview) | `001_integrasi.sql`, U-01 s/d U-07 oleh pemilik, `test:database`, `typecheck`, `lint`, `build`, `connected.spec.ts` & `review.spec.ts` (8/8 PASS) | Fitur AI (`FactCheck`, `Assistant`, `Lab`) tetap di jalur Demo sampai backend AI dibangun |

Status: TODO, REPORTED, UNKNOWN, IN PROGRESS, BLOCKED, IMPLEMENTED (belum tes), VERIFIED, DEFERRED. Untuk test: PASS/FAIL/NOT RUN/SKIP + alasan. Catat file aktual, perubahan terakhir, dependensi, keputusan/ADR, tes dan rollback; jangan hapus histori penting. Jangan memasukkan secret/PII.

## 4. Jalur preview desain yang diotorisasi — 9 Desember 2026

Pemilik memberi izin khusus untuk preview React mandiri. UI-PREVIEW-01 mencakup tampilan F-01 sampai F-18. Fase 0 aplikasi utama dan persetujuan AUD-001 tetap terbuka. Workspace Windows yang diperiksa berisi blueprint dan perangkat pendukung dokumentasi. Folder lama di lokasi Downloads yang disebut pemilik tidak ditemukan. Entrypoint Python, skema SQLite, integrasi YouTube, dan artefak model lama belum dapat diverifikasi.

| Tugas | Status | Bukti |
|---|---|---|
| UI-PREVIEW-01 | READY FOR DESIGN REVIEW | [Panduan, rute dan cara menjalankan](frontend-preview/README.md). Seluruh 18 kelompok menggunakan fixture di memori. |
| Verifikasi frontend | PASS | TypeScript, ESLint, Vite build dan 24 tes Playwright lulus. Browser membuka 23 rute pada 320, 390, 768, 1280, dan 1440 px. [Screenshot desktop dan mobile](frontend-preview/review/screenshots/). |
| Design freeze | Menunggu pemilik | Review alur warga → moderasi → instansi → pelacakan serta keterbacaan pada mobile. |

Keputusan preview menggunakan tema terang, unit instansi fiktif Bandung, data lokal deterministik, dan lima peran demonstrasi. Pengujian aplikasi lama, pengujian perangkat fisik, serta audit aksesibilitas menyeluruh belum dilakukan. Pemulihan sesi melalui **Reset Preview Data**. Hentikan Vite untuk menonaktifkan preview.
