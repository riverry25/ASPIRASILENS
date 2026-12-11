# Laporan implementasi unifikasi ASPIRASILENS

11 Desember 2026 · Perubahan lokal pada baseline \`682fd9b\`.

## Hasil

- Concept A tetap menjadi beranda. Atlas, jumlah laporan, cerita warga, jejaring, dan katalog publik membaca RPC yang sama dengan workspace utama. Loading, kosong, dan gagal ditampilkan tanpa mengambil fixture. Ringkasan beranda mengambil kolom publik yang diperlukan dan tidak menyimpan riwayat dalam cache bersama.
- Workspace utama memakai satu shell dan satu daftar menu serta pembatasan peran. Pengaturan rail berlaku saat berpindah antarhalaman utama dalam sesi workspace. Persona dan state simulasi dipasang di namespace demo atau review. AI FactCheck, Assistant dan Lab masuk melalui tautan berlabel Demo.
- Tautan lama mempertahankan query dan hash. Tautan dengan ID sintetis menuju demo. Pencarian lintas modul memakai URL kanonis. Halaman tidak ditemukan, permintaan login, dan penolakan peran memiliki tampilan berbeda. Login mengembalikan pengguna ke tujuan terotorisasi yang memicunya.
- Pengiriman, riwayat, notifikasi, moderasi, edit alias dan penerbitan memakai Auth/RPC existing. Instansi memiliki pilihan Aktif dan Selesai. Filter itu berlaku pada halaman wilayah yang dibaca dari server. Artikel memakai tautan detail dan komponen progres baca yang sudah ada. Program memakai indikator yang dilaporkan administrator.
- \`/uji\` memakai konfigurasi tersendiri. Untuk membukanya dengan data uji, arahkan \`VITE_ASPIRASI_UJI_URL\` dan \`VITE_ASPIRASI_UJI_PUBLISHABLE_KEY\` ke proyek pengujian. Playwright memakai endpoint \`.invalid\` dan Vite dari checkout yang sama dengan strict port.

## Rute

| Lama | Kanonis atau tujuan |
|---|---|
| \`/terhubung\`, \`/terhubung/dashboard\` | \`/dashboard\` |
| \`/terhubung/publik\`, \`/terhubung/baru\`, \`/terhubung/saya\` | \`/aspirasi\`, \`/aspirasi/baru\`, \`/aspirasi/saya\` |
| \`/terhubung/artikel\`, \`/terhubung/program\` | \`/informasi\`, \`/program\` |
| \`/terhubung/{kebutuhan,notifikasi,moderasi,instansi,transparansi}\` | URL dengan nama sama di root |
| \`/terhubung/akun\`, \`/login\`, \`/registrasi\`, \`/profil\` | \`/akun\`. Alias callback Auth tetap tersedia |
| \`/aspirasi?sumber=supabase\` | \`/uji/aspirasi-uji\` |
| Modul simulasi, pengaturan, pemulihan dan AI contoh | \`/demo/*\`. \`/preview-guide\` mengarah ke \`/demo/panduan\` |
| Beranda dan galeri desain | \`/\` dan \`/review/atlas/*\` |

## File

- \`frontend-preview/src/{App.tsx,main.tsx,routes.ts,navigation.ts,Shell.tsx,Reviewer.tsx}\` untuk routing, mount provider dan navigasi.
- \`frontend-preview/src/connected/\` untuk menu kanonis, pencarian, tautan, akses, hook pembacaan, daftar, dashboard dan analisis. \`frontend-preview/src/landing-lab/\` untuk konsumsi data live pada komposisi Concept A.
- \`frontend-preview/src/{community,research,operations,landing}/\` untuk jalur dan tautan demo, reuse progres baca, serta pemisahan akses tabel uji.
- \`frontend-preview/playwright.config.ts\`, spec yang mengikuti pemindahan rute dan \`frontend-preview/tests/unification.spec.ts\`. Inventaris individual file tracked tersedia melalui \`git diff --name-only\`. File baru utama ialah \`routes.ts\`, \`connected/useRead.ts\` dan \`tests/unification.spec.ts\`.

## Pengujian

| Pemeriksaan | Hasil |
|---|---|
| Typecheck dan lint | PASS |
| Build lokal | PASS. Vite melaporkan peringatan ukuran chunk MapLibre |
| Database terisolasi dengan PGlite | PASS |
| Playwright terfokus, port 5205 | PASS, 5/5. Termasuk alias dan hash, ID sintetis, login dan tujuan asal, tab Instansi, isolasi tabel uji, kondisi sukses/kosong/gagal, serta angka fixture yang direkonsiliasi pada beranda dan dashboard |
| Playwright penuh, port 5204 | PASS, 59/59. Baseline Phase 1 ialah 58 lulus. Setelah penyesuaian ikon sidebar dan waktu pengambilan gambar, 5 uji terfokus lulus kembali pada port 5205 |
| Supabase nyata, callback email sungguhan, hosting dan traffic produksi | NOT RUN |

Putaran awal menemukan rute uji yang masih menunjuk URL lama, serta satu tombol masuk yang kehilangan tujuan awal. Koreksi diverifikasi di putaran terfokus.

## Kesenjangan dan keputusan tertunda

- D-3 normalisasi wilayah untuk penugasan Instansi dan D-4 metadata sumber/tanggal publikasi artikel tetap tertunda. UI menampilkan waktu pembaruan bila tersedia.
- Batas tanggal memakai UTC sesuai helper existing; keputusan zona waktu D-5 tetap terbuka. Status selesai merekam tindakan Instansi. Bukti penyelesaian dan upload D-6 di luar tahap ini.
- Kadaluarsa sesi dan pemulihan sandi mengikuti batas Auth existing. Pengaturan, pemulihan sandi, komparasi dan sentimen sintetis, relasi bukti contoh, AI dan Social Listening tetap tersedia di demo. Belum semua kemampuan demo memiliki padanan live berbasis data nyata.
- Collection menggunakan pagination offset. Snapshot agregat dan daftar dapat berbeda ketika ada pembaruan berbarengan. Filter tab Instansi berlaku per halaman RPC. Integrasi staging/produksi perlu diverifikasi terpisah.

## Rollback dan checkpoint

Simpan diff Phase 2 saat meninjau patch. Rollback dengan membalik perubahan frontend Phase 2 terhadap baseline \`682fd9b\`, termasuk route registry, dispatcher dan perubahan tautan, secara satu kelompok. Jangan campur dengan file Phase 1 yang sebelumnya sudah ada di working tree. SQL/RLS dan data berada di luar patch ini. Checkpoint terverifikasi terakhir ialah canonical workspace dan landing RPC dengan pengujian terfokus serta tangkapan layar dari port 5205.

## Tangkapan layar browser lokal

Tangkapan layar berikut memakai respons RPC dan Auth tiruan.

- [Beranda Concept A](unification-screenshots/01-beranda.png)
- [Dashboard](unification-screenshots/02-dashboard.png)
- [Aspirasi Publik](unification-screenshots/03-aspirasi.png)
- [Analisis Kebutuhan](unification-screenshots/04-kebutuhan.png)
- [Workspace Instansi](unification-screenshots/05-instansi.png)
