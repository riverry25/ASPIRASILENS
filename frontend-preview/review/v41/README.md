# Review desain AspirasiLens V4.1

Buka [galeri BEFORE → REFERENCE → AFTER](index.html) di browser lokal. Pilih rute, viewport, dan referensi. Setiap gambar membuka tangkapan ukuran penuh. [Mapping keputusan dari 20 referensi](REFERENCE-MAP.md) dibuat sebelum perubahan sumber aplikasi. R19 dan R20 menunjuk dua berkas asli yang identik. Salinan R07 dan R09 untuk galeri menyembunyikan bagian identitas dan koneksi.

## Perubahan yang diperiksa

| Halaman | BEFORE | REFERENCE | AFTER |
|---|---|---|---|
| Dasbor demo | [Kartu di dalam shell terang](before/1440-dashboard.jpg) | [R19](reference/r19.webp) · [R20](reference/r20.webp) · [R15](reference/r15.webp) · [R10](reference/r10.webp) | [Kanvas penuh dan panel tetap](after/1440-dashboard.jpg). Pada viewport 1440 × 900, tinggi dokumen turun dari 2823 menjadi 900 px. Peta mengisi 814 px di antara filter 248 px dan inspektor 312 px. |
| Dasbor terhubung | [Ringkasan dan peta V4](before/1440-terhubung-dashboard.jpg) | [R19](reference/r19.webp) · [R17](reference/r17.webp) | [Metrik dan tren berada di inspektor](after/1440-terhubung-dashboard.jpg). Tanggal mengikuti fixture. |
| Jejaring | [Kanvas di dalam shell terang](before/1440-jejaring.jpg) | [R07](reference/r07.webp) · [R08](reference/r08.webp) · [R09](reference/r09.webp) | [Ruang eksplorasi gelap](after/1440-jejaring.jpg) menyatukan kanvas, pencarian, Pas kanvas, dan inspektor. |
| Beranda | [Komposisi V4](before/1440-beranda.jpg) | [R04](reference/r04.webp) · [R05](reference/r05.webp) · [R06](reference/r06.webp) | [Judul editorial, atlas, dan preview jejaring](after/1440-beranda.jpg), diikuti indeks dan cerita warga. |
| Aspirasi Publik | [Filter di atas hasil](before/1440-aspirasi.jpg) | [R14](reference/r14.webp) | [Filter dan hasil membentuk satu lajur](after/1440-aspirasi.jpg). Konteks terpilih punya ruang baca di sampingnya. |
| Program dan Informasi | [Program](before/1440-terhubung-program.jpg) · [Informasi](before/1440-terhubung-artikel.jpg) | [R13](reference/r13.webp) · [R04](reference/r04.webp) | [Register program](after/1440-terhubung-program.jpg) dan [jurnal informasi](after/1440-terhubung-artikel.jpg) menyajikan struktur dan keadaan kosong yang berbeda. |
| Akun | [Form tunggal](before/1440-terhubung-akun.jpg) | [R04](reference/r04.webp) · [R14](reference/r14.webp) | [Form dan bantuan hak akses](after/1440-terhubung-akun.jpg) berdampingan di desktop. |
| Transparansi | [Provenance V4](before/1440-terhubung-transparansi.jpg) | [R04](reference/r04.webp) · [R13](reference/r13.webp) | [Penelusuran tahap](after/1440-terhubung-transparansi.jpg) mempertahankan status dan penjelasan sumber terhubung. |
| AI demo | [FactCheck](before/1440-factcheck.jpg) · [Assistant](before/1440-assistant.jpg) · [Lab](before/1440-laboratorium.jpg) | [R04](reference/r04.webp) · [R07](reference/r07.webp) · [R13](reference/r13.webp) | [FactCheck](after/1440-factcheck.jpg) · [Assistant](after/1440-assistant.jpg) · [Lab](after/1440-laboratorium.jpg) diperiksa langsung di browser. Jejak sumber, percakapan, dan pipeline simulasi tetap dapat digunakan. |

Inspeksi pada 1920 × 1080, 1440 × 900, 1280 × 800, 768 × 1024, dan 390 × 844 mencakup 44 rute dan varian, dengan 220 tangkapan pada tiap versi. Putaran visual memperbaiki teks putih pada kontrol sian, KPI terhubung yang sempat terpotong saat inspektor perlu menggulir, dan bantuan akun yang sebelumnya tetap bertumpuk di desktop. Panduan Preview memakai thumbnail V4.1 dari rute demo.

Bukti tambahan untuk data publikasi sintetis tersedia pada [register program dengan target dan realisasi](after/program-fixture.jpg) dan [jurnal dengan artikel dan tanggal](after/jurnal-fixture.jpg).

## Verifikasi lokal · 11 Desember 2026

| Pemeriksaan | Hasil |
|---|---|
| TypeScript, ESLint, dan build Vite | Exit 0. Build menggunakan `envDir: false` dan direktori keluaran sementara. Vite mencatat ukuran bundel MapLibre di atas 500 kB. |
| Playwright | 49 lulus pada suite penuh (exit 0), termasuk visibilitas KPI, kendali waktu satu tanggal, dan publikasi Program serta Informasi yang berisi data. |
| Aksesibilitas | Elemen yang diuji mencapai rasio kontras teks minimal 4,5. Keyboard dapat memperluas rel, keluar dari laci dengan Escape, serta kembali ke tombol pembuka. KPI terhubung diperiksa dalam area yang terlihat. |
| PGlite | Exit 0 untuk migrasi pada fixture, batas role, publikasi, yurisdiksi, riwayat, katalog, agregat, dan pengulangan yang aman. |
| Matriks Chrome | 220 pemeriksaan per versi. Tidak ditemukan galat runtime atau overflow horizontal halaman pada cakupan tersebut. [Observasi BEFORE](before/observations.json) · [Observasi AFTER](after/observations.json) ? [Matriks akhir](matrix/observations.json) |
| Ruang lingkup data | Rute terhubung memakai respons RPC sintetis di localhost. Tangkapan rute berotorisasi memperlihatkan akses pengunjung. Alur warga yang masuk diperiksa terpisah oleh Playwright. |

`scripts/review-v41.mjs` menerima fase `before` atau `after` dan origin server localhost. Gunakan snapshot V4 sebelum koreksi untuk fase before. Peta memakai agregasi pada kota yang mempunyai koordinat sumber. Cakupan pengujian tidak mencakup Supabase produksi, data warga asli, matriks browser lintas mesin, atau audit WCAG menyeluruh.

## Pemulihan

Pulihkan hanya berkas frontend V4.1 yang dipilih dari snapshot kerja V4. Snapshot lokal bernama `aspirasilens-v41-46c627e541a04aa991a430ab1de0a770` di direktori sementara Windows. Bandingkan dengan working tree terlebih dahulu agar perubahan V4 yang sudah ada tetap terjaga. Untuk mengembalikan dokumen, balik entri V4.1 pada CHANGELOG, PROJECT_STATUS, dan DESIGN secara terarah. Pemulihan ini tidak memerlukan perubahan basis data.
