# Changelog — ASPIRASILENS

Catatan perubahan nyata. Milestone target ada di ROADMAP.md, bukan riwayat release ini. Gunakan Added / Changed / Fixed / Security / Deprecated / Removed, sesuai perubahan aktual.

## [Unreleased]

### Added

- Beranda utama memakai konsep D dengan animasi pembuka sekali per sesi tab, sorotan lima laporan publik terbaru, serta ringkasan wilayah dan tanggapan instansi pada peta.

- Demo beranda D–F dengan kamera pembuka, sorotan laporan, dan cerita enam bab menggunakan data publik. Ilustrasi tetap diberi keterangan.

- Tiga pratinjau beranda khusus pengembangan di /demo/beranda/{a,b,c} dengan animasi pembuka dan peta dari data publik.

- Changed — Jejaring memakai tiga tampilan SVG dengan satu topik utama per ID laporan, pita proporsional, inspektor sumber dan matriks wilayah × tahap. Ekstraksi frasa berbasis aturan berjalan di browser.

- Changed — Analisis Kebutuhan memakai tema terang di Ringkasan, Peta dan Jejaring. Tab Peta menggunakan LightDashboard dengan filter halaman yang sama.

### Added & Changed · 13 Desember 2026 · AI FactCheck Hybrid Live v2 (F-09)

- **Migrasi SQL Aditif (`frontend-preview/supabase/002_factcheck.sql`):** Menambahkan 3 tabel privat ber-RLS (`al_core.factcheck_runs`, `al_core.factcheck_evidences`, `al_core.model_registry`), indeks FTS `simple`, dan 5 fungsi RPC (`al_factcheck_search_corpus`, `al_factcheck_save`, `al_factcheck_list`, `al_factcheck_detail`, `al_factcheck_review`). Menunggu eksekusi pemilik di SQL Editor Supabase.
- **Layanan Backend AI & NLP v2 (`ai-factcheck-service/`):**
  - Melatih **3 model NLP reproducible (`TF-IDF + Calibrated Linear SVM`, SHA-256 di `models/registry.json`, bukan IndoBERT fine-tuned)**: `claim_type` (Macro F1 0.7481), `hoax_risk` (Macro F1 1.0), dan **`comment_intent`** (Macro F1 0.8792 pada 100 sampel komentar YouTube untuk menyaring khusus keluhan warga dari sapaan/pujian/spam).
  - Menambahkan pencarian bukti terbuka gratis tanpa API key (**Wikipedia Indonesia API** & **Google News RSS Indonesia** di `app/retrieval/web_evidence.py`) yang berjalan paralel dengan Google Fact Check Tools API dan Korpus Supabase.
  - Menambahkan endpoint `POST /api/factcheck/youtube-preview` (pratinjau video + saringan komentar keluhan warga ter-redaksi PII via YouTube Data API v3, dengan fallback `oEmbed` publik) dan input gabungan (`claim_text` + `source_url` + `selected_comment`) pada `POST /api/factcheck/verify`.
  - Menambahkan `direct_answer`, `hoax_assessment` (`Rendah`/`Sedang`/`Tinggi`/`Tidak Dinilai`), deteksi konflik jabatan publik, anti-SSRF, anti-prompt-injection, dan dukungan Gemini Google Search Grounding (`google_search` tool).
- **Frontend Terhubung (`LiveFactcheck.tsx`, `LiveEvidenceExplorer.tsx`, `factcheckApi.ts`):** Satu meja pemeriksaan terpadu untuk klaim/pertanyaan + URL YouTube/berita sekaligus, pemilih komentar keluhan warga YouTube 1-klik hasil saringan NLP, kartu Jawaban Langsung + Risiko Hoaks, explorer bukti nyata, riwayat persisten Supabase, dan panel tinjauan Moderator/Administrator.
- **Verifikasi:** `npm.cmd run test:database` (PGlite 001+002 PASS), `pytest tests -v` (**36/36 PASS**), uji live Wikipedia ID + Google News RSS pada 3 skenario nyata PASS, `typecheck`/`lint`/`build` PASS, dan Playwright `tests/connected.spec.ts` (**7/7 PASS**) seluruhnya exit 0.

- Pilihan sidebar compact atau expanded kini tersimpan di browser dan berlaku di seluruh workspace utama. Tombol panel tersedia di kiri topbar desktop. Drawer tablet dan ponsel memiliki status terpisah.

- Atlas Nusantara (konsep A) kini tampil langsung di beranda `frontend-preview/`. Masuk dan kirim aspirasi mengarah ke ruang terhubung. Arsip atlas diberi label simulasi.

### Changed · 11 Desember 2026 · Atlas Nusantara

- Pemilihan A dilanjutkan menjadi edisi review lengkap. Arsip mempertahankan filter kota dan kategori, pembaca dapat membandingkan klaim dan kutipan dari katalog simulasi, serta melihat periode dan cakupan sumber. [Bukti review](frontend-preview/review/living-atlas/README.md)

### Added · 11 Desember 2026 · Review Living Civic Atlas

- Tiga konsep beranda interaktif tersedia pada `/review/atlas`. Galeri menampilkan pembanding beranda saat ini, grayscale, dan siluet. [Hasil review dan pengujian](frontend-preview/review/living-atlas/README.md)

### Changed ? 2026-12-11 ? Koreksi arsitektur desain V4.1

- Dasbor preview dan terhubung memakai ruang kerja gelap setinggi viewport pada desktop. Peta berada di tengah filter dan inspektor. Kendali waktu muncul sesuai ketersediaan tanggal.
- Tema semantik mencakup navigasi, input, tabel, grafik, dan status. Ringkasan metrik, klasifikasi dan aktivitas wilayah berpindah ke inspektor. Jejaring menambahkan Pas kanvas.
- Register program dan jurnal dapat membuka publikasi terhubung yang tidak memiliki riwayat aspirasi.
- Beranda memperluas masthead dan preview graf. Daftar aspirasi mendapat panel baca, katalog terhubung membedakan register Program dan jurnal Informasi, dan akun mendapatkan panel bantuan terpisah. [Perbandingan visual dan hasil QA](frontend-preview/review/v41/README.md)


### Changed — 2026-12-11 · Redesign frontend V4

- Mengubah komposisi beranda, navigasi, dan dasbor. Atlas membuka cakupan nasional. Dasbor menempatkan peta, inspektor wilayah, tren, dan kendali waktu dalam satu ruang kerja.
- Memisahkan Ringkasan, Peta, dan Jejaring pada Analisis Kebutuhan dengan filter bersama di URL. Menata Program sebagai direktori, Informasi sebagai jurnal, dan Transparansi sebagai penelusuran tahap pengolahan data.
- Menyederhanakan akun dan merancang ulang tata letak FactCheck, Asisten, dan Lab. [Desain V4](frontend-preview/DESIGN.md) · [Bukti browser dan pengujian](frontend-preview/review/v4/README.md)

### Changed & Fixed — 2026-12-10 · UI/UX Redesign V3 (Civic Intelligence)

- **Design System & Light Shell V3:** Pembaruan palet ke `#142B3B` (Brand Navy), `#087F8C` (Action Teal), `#3868C9` (Data Blue/Focus), permukaan terang `#F5F7F9` / `#FFFFFF`, serta pembatasan kanvas gelap `#0B1521` + `#38B9C5` khusus untuk Peta 3D dan Semantic Topic Network. Sidebar diubah ke model terang tenang (`236px`) dan memperbaiki 8 bug horizontal overflow pada layar mobile `390px` di rute `/terhubung/*`.
- **Reusable Primitives:** Menambahkan `src/components/DataPrimitives.tsx` (`StatusBadge` dengan ikon + warna semantik V3, `ChartFrame` dengan sumber/sampel/tabel lipat aksesibel, `CalmEmptyState`, `DataModePill`).
- **Dashboard & Grafik Adaptif:** Memperjelas definisi KPI (`Dalam Penanganan` = Ditanggapi + Ditindaklanjuti), mengubah `DatedTrend` menjadi strip ringkas 1 baris saat <= 1 tanggal, mengganti grafik duplikat dengan batang bertumpuk horizontal tahap + grafik kategori horizontal satu hue adaptif.
- **Aspirasi Publik, Program, Informasi, Transparansi, & Akun:** Header detail aspirasi diubah ke permukaan putih solid dengan tombol `Salin ID` ringkas; perbaikan bug stepper agar hanya mencentang tahap yang benar-benar tercatat di `history`; perbaikan kontras tombol putih-di-atas-putih pada empty state Program/Informasi; perbaikan sumber data live pada `/terhubung/transparansi`; penghapusan jargon `Supabase` & `RLS` dari teks publik; penambahan toggle tampilkan sandi pada halaman akun.
- **Semantic Topic Network & Kebutuhan:** Menghapus glow blur dan animasi garis berulang, memperluas daftar stopword bahasa Indonesia, memperbaiki padding SVG agar tidak ada simpul terpotong, serta menambahkan tabel aksesibilitas daftar simpul.
- **Dokumentasi & Verifikasi:** Menambahkan `docs/UI_DESIGN_SYSTEM_V3.md` dan `docs/UI_REDESIGN_V3_REPORT.md`; `typecheck`, `lint`, `build`, `test:database`, dan **43/43 Playwright** lulus (exit 0) dengan 0 overflow pada 7 viewport.

### Changed — 2026-12-10 · Review frontend V2

- Dashboard, eksplorasi aspirasi, dan analisis kebutuhan meneruskan filter wilayah, kategori, tahap, serta tanggal lewat URL. Peta dan panel wilayah memakai pilihan yang sama.
- FactCheck, Assistant, program, jurnal, transparansi, dan ruang operasional mendapat interaksi untuk memeriksa isi serta asal data. Panduan reviewer menyertakan thumbnail aktual dan navigasi berbasis peran.
- Pencarian data terhubung menelusuri seluruh halaman RPC publik yang tersedia. [Review visual dan hasil regresi](frontend-preview/review/redesign/REVIEW.md).

### Added & Changed — 2026-12-10 · SUP-001
- Penyatuan jalur utama Beranda (`frontend-preview/src/landing/Landing.tsx`) dan AppShell (`Connected.tsx`) ke satu Dashboard utama Supabase (`/terhubung/dashboard`), sementara fitur AI tetap berlabel `Demo`.
- Pembaruan desain eksekutif anti-AI-slop (`connected.css`, `LiveDashboard.tsx`) dengan *single-surface metric strip*, filter sinkron URL (`wilayah`, `kategori`, `tahap`), grafik Recharts berlabel angka langsung, dan ruang kerja Master-Detail + Linimasa (`LiveData.tsx`).
- Penambahan peta Indonesia 3D isometrik/2D interaktif (`IndonesiaMap3D.tsx`) berbasis aset lokal `/atlas.svg` dan halaman dinamis **Analisis Kebutuhan** (`LiveNeeds.tsx`), serta paginasi penuh publik (`useAllPublic`).
- Verifikasi: uji manual pemilik U-01 s/d U-07 pada Supabase tujuan lulus; `npm run test:database`, `npm run typecheck`, `npm run lint`, `npm run build`, dan Playwright (`tests/connected.spec.ts`, `tests/review.spec.ts` 8/8) lulus (exit 0).
- 10 Desember 2026 · Mode Data terhubung memakai Supabase Auth dan fungsi PostgreSQL untuk alur warga, review publikasi, tindak lanjut instansi, dashboard, profil, notifikasi, artikel dan program. [Paket migrasi dan petunjuk](frontend-preview/supabase/README.md) disiapkan untuk review pemilik.
- 10 Desember 2026 · Aspirasi Publik memiliki pilihan baca tabel uji Supabase pada `/aspirasi?sumber=supabase`. Kontrol simulasi lokal tetap tersedia.
### Added — 2026-12-09 · UI-PREVIEW-01
- Preview React terisolasi untuk desain F-01 hingga F-18 tersedia di `frontend-preview/`. Sebanyak 18 kelompok halaman dan satu panduan reviewer dapat dibuka melalui 23 rute lokal.
- Simulasi mencakup pengiriman aspirasi, moderasi, tanggapan instansi, penelusuran bukti, percakapan, anotasi, evaluasi sintetis, serta reset sesi. Akun, data dan layanan berada di memori browser.
- Typecheck, lint, dan build lulus. Playwright lulus 24/24 di Chrome, termasuk pemeriksaan 23 rute pada lima lebar viewport. Bukti tersedia di [panduan frontend](frontend-preview/README.md) dan [screenshot](frontend-preview/review/screenshots/).
- Cakupan perubahan adalah preview desain. Status audit aplikasi lama dan persetujuan desain produksi tetap menunggu pemilik. Untuk menghentikan preview, hentikan Vite sebagaimana dijelaskan dalam panduan frontend.

### Documentation — 2026-12-09
- Paket blueprint dokumentasi v1.0 disiapkan berdasarkan penjelasan pemilik: PRD, desain, arsitektur, data, AI/ML, security, testing, roadmap, agent rules dan skills.
- Ditambahkan status handoff, prompt audit read-only, dan template keputusan/laporan.
- Belum dipasang atau diuji pada repository MacBook. Tidak ada perubahan kode, database, training, atau release aplikasi yang diklaim.

## Riwayat sebelum blueprint
Belum diinventarisasi. Setelah audit, catat riwayat yang dapat dibuktikan dari Git/dokumen/log dengan sumber; jangan membuat tanggal atau release historis fiktif.

## Format entri berikutnya
- Tanggal dan task/requirement ID.
- Apa yang benar-benar berubah dan alasan.
- File terdampak, migrasi (jika ada), kompatibilitas/rollback.
- Tes aktual dan keterbatasan; link ADR atau report bila ada.
- Release version hanya setelah persetujuan dan verifikasi.
