# Review visual AspirasiLens V4

Baseline dibuat dengan Chrome dari commit `43e7fba` dalam salinan terisolasi. Hasil V4 berasal dari working tree. Foto layar diambil pada 1440 × 960 dan 390 × 844. Halaman Supabase memakai respons uji lokal yang ditandai pada setiap tangkapan. Lab dibuka dengan peran Moderator dalam simulasi.

| Tampilan | Sebelum desktop | Sesudah desktop | Sebelum ponsel | Sesudah ponsel |
|---|---|---|---|---|
| Beranda | [V3](before/1440-beranda.jpg) | [V4](after/1440-beranda.jpg) | [V3](before/390-beranda.jpg) | [V4](after/390-beranda.jpg) |
| Dasbor simulasi | [V3](before/1440-dasbor.jpg) | [V4](after/1440-dasbor.jpg) | [V3](before/390-dasbor.jpg) | [V4](after/390-dasbor.jpg) |
| Dasbor terhubung | [V3](before/1440-dasbor-terhubung.jpg) | [V4](after/1440-dasbor-terhubung.jpg) | [V3](before/390-dasbor-terhubung.jpg) | [V4](after/390-dasbor-terhubung.jpg) |
| Ringkasan kebutuhan | [V3](before/1440-kebutuhan.jpg) | [V4](after/1440-kebutuhan.jpg) | [V3](before/390-kebutuhan.jpg) | [V4](after/390-kebutuhan.jpg) |
| Peta | [V3](before/1440-peta.jpg) | [V4](after/1440-peta.jpg) | [V3](before/390-peta.jpg) | [V4](after/390-peta.jpg) |
| Jejaring topik | [V3](before/1440-jejaring.jpg) | [V4](after/1440-jejaring.jpg) | [V3](before/390-jejaring.jpg) | [V4](after/390-jejaring.jpg) |
| Aspirasi publik | [V3](before/1440-aspirasi.jpg) | [V4](after/1440-aspirasi.jpg) | [V3](before/390-aspirasi.jpg) | [V4](after/390-aspirasi.jpg) |
| Direktori program | [V3](before/1440-program.jpg) | [V4](after/1440-program.jpg) | [V3](before/390-program.jpg) | [V4](after/390-program.jpg) |
| Program terhubung | [V3](before/1440-program-terhubung.jpg) | [V4](after/1440-program-terhubung.jpg) | [V3](before/390-program-terhubung.jpg) | [V4](after/390-program-terhubung.jpg) |
| Jurnal | [V3](before/1440-informasi.jpg) | [V4](after/1440-informasi.jpg) | [V3](before/390-informasi.jpg) | [V4](after/390-informasi.jpg) |
| Informasi terhubung | [V3](before/1440-informasi-terhubung.jpg) | [V4](after/1440-informasi-terhubung.jpg) | [V3](before/390-informasi-terhubung.jpg) | [V4](after/390-informasi-terhubung.jpg) |
| Transparansi data | [V3](before/1440-transparansi.jpg) | [V4](after/1440-transparansi.jpg) | [V3](before/390-transparansi.jpg) | [V4](after/390-transparansi.jpg) |
| Akun demo | [V3](before/1440-masuk-preview.jpg) | [V4](after/1440-masuk-preview.jpg) | [V3](before/390-masuk-preview.jpg) | [V4](after/390-masuk-preview.jpg) |
| Akun terhubung | [V3](before/1440-masuk.jpg) | [V4](after/1440-masuk.jpg) | [V3](before/390-masuk.jpg) | [V4](after/390-masuk.jpg) |
| FactCheck | [V3](before/1440-factcheck.jpg) | [V4](after/1440-factcheck.jpg) | [V3](before/390-factcheck.jpg) | [V4](after/390-factcheck.jpg) |
| Asisten | [V3](before/1440-asisten.jpg) | [V4](after/1440-asisten.jpg) | [V3](before/390-asisten.jpg) | [V4](after/390-asisten.jpg) |
| Lab | [V3](before/1440-laboratorium.jpg) | [V4](after/1440-laboratorium.jpg) | [V3](before/390-laboratorium.jpg) | [V4](after/390-laboratorium.jpg) |

Inspeksi awal menemukan kontras tombol sekunder beranda yang rendah, peta yang terlalu jauh di bawah statistik pada ponsel, dan label Ringkasan yang terpotong di inspektor. Putaran perbaikan memberi warna teks yang terbaca, memindahkan statistik ke ruang peta, dan memberi label inspektor lebar yang cukup. Daftar tahap Lab memakai satu kolom agar nama tahap mudah dipindai. Atlas beranda membuka cakupan nasional dan fokus kota sesudah pengguna memilih kota. Gambar jejaring beranda ditangkap dari jejaring dalam mode simulasi.

Semua file referensi 01–20 dan indeks tersedia secara visual. Referensi 19 dan 20 memiliki SHA-256 yang sama. Pemetaan ke setiap bagian antarmuka tersedia di [sistem desain V4](../../DESIGN.md).

## Pengujian lokal

Chrome dijalankan dari Playwright dengan Node.js 22.24.0. Server uji memakai konfigurasi Vite tanpa pemuatan berkas lingkungan, Supabase lokal palsu, dan respons jaringan sintetis. Build ditempatkan di direktori sementara melalui konfigurasi yang menonaktifkan pemuatan berkas lingkungan. PGlite memakai database di memori.

| Perintah | Exit | Hasil |
|---|---|---|
| `npm.cmd run typecheck` | 0 | TypeScript lulus dan dijalankan kembali oleh build |
| `npm.cmd run lint` | 0 | ESLint lulus |
| `npm.cmd run build -- --config <config-vite-uji.mts> --outDir <direktori-sementara>` | 0 | 2.881 modul diproses. Vite melaporkan ukuran bundel MapLibre di atas ambang peringatan |
| `npm.cmd run test:database` | 0 | Migrasi pada PGlite, grants, identitas, publikasi, yurisdiksi, riwayat, katalog, dan agregat lulus |
| `npm.cmd test -- --config <config-playwright-uji.ts>` | 0 | 46 dari 46 tes lulus, termasuk alur peran, filter URL, fallback peta, jejaring, keyboard dan kontras |
| `node scripts/review-v4.mjs before <server-baseline>` dan `node scripts/review-v4.mjs after <server-v4>` | 0 | 34 screenshot per versi pada 17 tampilan |
| `node scripts/review-v4.mjs matrix <server-v4>` | 0 | 119 pemeriksaan pada 320, 360, 390, 768, 1024, 1440, dan 1920 px tanpa overflow horizontal atau galat runtime yang terdeteksi |

Periksa [observasi sebelum](before/observations.json), [observasi sesudah](after/observations.json), dan [matriks responsif](matrix/observations.json). Skrip `node scripts/review-v4.mjs` dari `frontend-preview/` menerima tahap `before`, `after`, `matrix`, atau `product` serta alamat server lokal. Tahap `product` menghasilkan gambar jejaring yang dipakai beranda.

Verifikasi ini mencakup regresi simulasi, RPC/Auth dengan mock, serta pemeriksaan aksesibilitas terarah pada keyboard, nama kontrol dan kontras teks utama. Perangkat fisik, audit WCAG menyeluruh, dan kapasitas produksi berada di luar pengujian lokal.

## Pemulihan

Baseline sebelum V4 adalah commit `43e7fba`. Tinjau diff V4 dan balik hanya perubahan frontend dan dokumentasi V4 setelah menyimpan perubahan lokal lain. Skema database, migrasi dan pengaturan Supabase tidak memerlukan langkah pemulihan untuk redesign ini.
