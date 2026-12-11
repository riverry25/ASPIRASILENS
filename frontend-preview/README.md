# AspirasiLens — preview interaktif

**Desain V4.1.** Dasbor memakai ruang analitik gelap dengan peta, filter, inspektor, dan kendali waktu. Halaman publik memakai tema editorial, termasuk daftar aspirasi, register program, jurnal, dan akun. [Sistem desain](DESIGN.md) ? [Perbandingan visual](review/v41/index.html)

**Mode Data terhubung.** Integrasi akun, aspirasi, moderasi, portal instansi, katalog dan dasbor memiliki [skrip SQL dan panduan penerapan](supabase/README.md). Buka [/terhubung/dashboard](http://localhost:5173/terhubung/dashboard) untuk menggunakan data Supabase. Panduan berikut menjelaskan mode simulasi.

Preview lokal untuk meninjau alur partisipasi warga, pelacakan layanan, dan penelusuran bukti. Atlas Nusantara adalah beranda di `/`. Pilih kota pada peta untuk menyaring laporan simulasi. Tombol kirim dan masuk membuka ruang terhubung. [Panduan preview](http://localhost:5173/preview-guide) menyediakan tautan ke seluruh halaman serta pilihan peran.

## Menjalankan preview

Dari direktori dokumentasi, jalankan perintah berikut. Lingkungan pengembangan yang dipakai adalah Windows, Node.js 22.15.0 dan npm 10.9.2.

```powershell
cd frontend-preview
npm.cmd ci
npm.cmd run dev
```

Pada macOS atau Linux, gunakan `npm` sebagai pengganti `npm.cmd`. Buka URL localhost yang dicetak Vite. Port bawaan adalah 5173. Jika server sesi review sudah aktif, buka langsung [beranda](http://localhost:5173/). Hentikan server terminal dengan Ctrl+C. Untuk server tersembunyi yang dijalankan oleh Codex di Windows, periksa proses pemilik port dahulu. Cocokkan baris perintah dengan Vite preview ini sebelum menghentikannya.

```powershell
$previewProcess = (Get-NetTCPConnection -LocalPort 5173 -State Listen).OwningProcess | Select-Object -Unique
Get-CimInstance Win32_Process -Filter "ProcessId = $previewProcess" | Select-Object ProcessId, CommandLine
# Setelah memastikan proses tersebut adalah Vite untuk frontend-preview
Stop-Process -Id $previewProcess
```

## Mencoba satu perjalanan aspirasi

1. Untuk menguji alur simulasi, buka [form aspirasi demo](http://localhost:5173/aspirasi/baru) dan pilih peran Masyarakat jika diminta. Pilih Bandung agar contoh dapat diteruskan ke lingkup unit instansi demo. Gunakan teks fiktif, selesaikan lima langkah lalu catat nomor pelacakannya.
2. Buka **Aspirasi Saya** untuk melihat kiriman. Buka **Kontrol preview → Navigasi cepat → Moderation Center**. Navigasi cepat memilih peran yang sesuai jika diperlukan. Masukkan alasan lalu setujui publikasi.
3. Kunjungi **Aspirasi Publik** dan cari nomor tadi. Buka **Dashboard Instansi** melalui kontrol preview, pilih kiriman, lalu catat tanggapan simulasi.
4. Kembali ke **Aspirasi Saya** sebagai Masyarakat. Buka detail dan periksa urutan penanganan. Tanggapan, tindak lanjut, dan penyelesaian memiliki status masing-masing.
5. Dari kontrol preview, coba kondisi memuat, kosong, gagal, dan berhasil. **Reset Preview Data** meminta konfirmasi, mengembalikan fixture, menghapus perubahan sesi, dan mengaktifkan kembali peran Pengunjung. Memuat ulang tab juga memulai sesi baru.

Peran tersedia melalui menu profil dan kontrol preview. Pengunjung membaca konten publik. Masyarakat mengirim dan melacak aspirasi sendiri. Instansi menanggapi aspirasi publik dalam wilayah tugasnya. Moderator meninjau publikasi dan dapat membuka laboratorium. Administrator mengelola direktori, moderasi, dan audit simulasi. Akses langsung ke rute terbatas menawarkan pergantian peran kepada reviewer.

## Direktori halaman dan screenshot

Tautan gambar mengarah ke tampilan desktop 1440 px. Gambar 390 px tersimpan di [folder mobile](review/screenshots/mobile/). Akses setiap rute melalui navigasi aplikasi atau [panduan preview](http://localhost:5173/preview-guide).

| Kelompok | Status preview | Rute | Alur yang dapat dicoba | Screenshot |
|---|---|---|---|---|
| 01 Beranda | Completed | `/` | Pilih wilayah pada atlas, telusuri alur NLP, buka FAQ dan CTA | [Beranda](review/living-atlas/shots/a-1440.webp) |
| 02 Dashboard | Completed | `/dashboard` | Filter indikator dan tren, lihat sumber serta daftar terkait | [Dashboard](review/screenshots/dashboard.png) |
| 03 Aspirasi Publik | Completed | `/aspirasi` | Cari, filter, urutkan, pindah halaman, buka rincian dan linimasa | [Eksplorasi](review/screenshots/aspirasi.png) |
| 04 Sampaikan Aspirasi | Completed | `/aspirasi/baru` | Lima langkah, saran kategori, privasi, lampiran contoh, nomor pelacakan | [Formulir](review/screenshots/aspirasi-baru.png) |
| 05 Aspirasi Saya | Completed | `/aspirasi/saya` | Periksa status dan tanggapan pada kiriman warga demo | [Pelacakan](review/screenshots/aspirasi-saya.png) |
| 06 Analisis Kebutuhan | Completed | `/kebutuhan` | Jelajahi klaster, tren, kemiripan istilah, dan perbandingan wilayah | [Analisis](review/screenshots/kebutuhan.png) |
| 07 AI FactCheck | Completed | `/factcheck` | Jalankan empat contoh, bandingkan sumber sintetis, lihat riwayat | [FactCheck](review/screenshots/factcheck.png) |
| 08 AI Assistant | Completed | `/assistant` | Percakapan terprogram, lampiran contoh, hentikan atau ulangi respons | [Assistant](review/screenshots/assistant.png) |
| 09 Program Pemerintah | Completed | `/program` | Telusuri target, realisasi, bukti, dan persepsi warga | [Program](review/screenshots/program.png) |
| 10 Informasi Publik | Completed | `/informasi` | Baca artikel demonstrasi, simpan bacaan, ikuti rujukan | [Jurnal](review/screenshots/informasi.png) |
| 11 Transparansi Data | Completed | `/transparansi` | Pilih setiap tahap pengolahan, buka kebijakan dan keterbatasan | [Metodologi](review/screenshots/transparansi.png) |
| 12 Dashboard Instansi | Completed | `/instansi` | Pilih antrean Bandung, catat tanggapan dan perkembangan layanan | [Instansi](review/screenshots/instansi.png) |
| 13 Moderation Center | Completed | `/moderasi` | Setujui, minta revisi, tolak, atau eskalasikan disertai alasan | [Moderasi](review/screenshots/moderasi.png) |
| 14 AI Laboratory | Completed | `/laboratorium` | Jalankan 12 tahap NLP, anotasi, simpan draf eksperimen, jelajahi matriks sintetis | [Laboratorium](review/screenshots/laboratorium.png) |
| 15 Social Listening | Completed | `/social-listening` | Filter sumber, simulasikan impor, telusuri asal dan izin penggunaan komentar | [Social Listening](review/screenshots/social-listening.png) |
| 16 Admin Center | Completed | `/admin` | Kelola sumber, akun kerja dan koleksi, tinjau referensi dan audit | [Administrasi](review/screenshots/admin.png) |
| 17 Akun | Completed | `/profil`, `/pengaturan` | Ganti alias fiktif, privasi, notifikasi dan kepadatan sidebar | [Profil](review/screenshots/profil.png) · [Pengaturan](review/screenshots/pengaturan.png) |
| 18 Autentikasi | Completed | `/login`, `/registrasi`, `/lupa-sandi`, `/reset-sandi` | Pilih akun dan sandi demonstrasi, coba validasi dan konfirmasi | [Masuk](review/screenshots/login.png) · [Daftar](review/screenshots/registrasi.png) · [Pemulihan](review/screenshots/lupa-sandi.png) · [Reset](review/screenshots/reset-sandi.png) |
| Alat reviewer | Completed | `/preview-guide` | Buka direktori rute dan lompat ke alur dengan peran yang cocok | [Panduan](review/screenshots/preview-guide.png) |

## Arsitektur dan berkas

Satu aplikasi React dengan React Router. Rute menggunakan URL browser biasa dan dapat dibuka langsung melalui Vite. Grup komunitas, riset, operasi, dan grafik berat dimuat sesuai kebutuhan. Data contoh domain dipisahkan dari komponen. React Context menyediakan satu salinan state per tab.

| Lokasi | Isi |
|---|---|
| `src/main.tsx`, `App.tsx`, `navigation.ts`, `state.tsx` | Entry point, routing, hak akses preview, data sesi, reset dan notifikasi |
| `src/Shell.tsx`, `Reviewer.tsx`, `components/` | App shell, sidebar, topbar, breadcrumb, pencarian, kontrol, panduan, button shadcn/ui, merek, notice dan modal berbasis Radix |
| `src/styles/`, `style.css` | Token, tipografi, kontrol, dialog, shell dan breakpoint |
| `src/landing-lab/`, `src/landing/`, `public/`, `scripts/make-atlas.mjs` | Atlas Nusantara pada beranda, tampilan V4.1 untuk perbandingan, aset dan generator peta lokal |
| `src/community/` | Fixture aspirasi, kontrak status, validasi, mutasi moderasi dan tanggapan, formulir, antrean, detail, peta dan grafik |
| `src/research/` | Katalog program/artikel/bukti, layanan respons terprogram, workspace riset, ilustrasi lokal dan metodologi |
| `src/operations/` | Registri, data komentar, evaluasi sintetis, NLP Playground, direktori admin, profil dan akun demonstrasi |
| `tests/review.spec.ts`, `src/**/*.spec.ts`, `playwright.config.ts` | Tes browser dan tes kontrak data |
| `package.json`, `package-lock.json`, `components.json`, `tsconfig.json`, `eslint.config.js`, `vite.config.ts`, `index.html`, `.gitignore` | Manifest, lockfile, konfigurasi, halaman masuk dan pengecualian artefak |
| `review/screenshots/` | Bukti tampilan desktop dan mobile saat pengujian |

Komponen lintas halaman mencakup label dan input, filter, baris data, tombol ikon, pemilih peran, modal dan drawer dengan fokus keyboard, tabel, pagination, grafik dengan tooltip, indikator status, linimasa, panel bukti, referensi, notifikasi, skeleton, serta tampilan kosong, gagal, dan sukses. Panel dengan interaksi khusus berbagi komponen di dalam domain masing-masing.

## Data, desain, dan batas simulasi

Kondisi awal berisi 168 aspirasi dengan 149 rekaman publik, enam wilayah, enam program fiktif, lima artikel demonstrasi, dan empat kasus FactCheck tertulis. Angka dashboard mengikuti filter periode dan status publikasi. Alur instansi menggunakan Bandung sebagai contoh yurisdiksi. Komentar social listening mempunyai koleksi dan penyebut analitik tersendiri. Lampiran menggunakan aset demonstrasi. Input sesi berada di memori, termasuk percakapan, bookmark, preferensi, dan jejak moderasi.

Gaya editorial beranda memadukan Inter lokal, aksen serif pada judul, logo lensa dengan gelombang suara, serta peta lokal. Halaman internal memakai token navy, teal dan warna semantik dari DESIGN.md. Jika palet lampiran berbeda pada border atau teks sekunder, preview menggunakan nilai pada DESIGN.md. Pratinjau menggunakan tema terang. Gerak digunakan pada pergantian rute, sidebar, dialog, tahapan analisis, grafik, dan respons percakapan. Animasi menghormati preferensi reduced motion.

Batas geografis bersumber dari Natural Earth melalui paket `world-atlas`. Geometri sudah dikonversi menjadi SVG lokal. Atribusi distribusi tersedia di [atlas-LICENSE.txt](public/atlas-LICENSE.txt). Titik dan jumlah laporan adalah data sintetis. Ilustrasi artikel dibuat untuk preview.

AI Assistant memakai skenario tertulis. FactCheck mencocokkan klaim contoh dengan bukti fiktif. Masukan URL tidak diakses. Playground memakai transformasi lokal. Metrik matriks demonstrasi dihitung dari pasangan label sintetis. Status model aktual disajikan terpisah. Akun dan keputusan peran hanya membantu review antarmuka. Integrasi layanan, autentikasi produksi, pelatihan, dan evaluasi model aktual berada di luar preview.

## Dependensi

Runtime menggunakan React, React DOM, React Router DOM, Motion, Recharts, Lucide React, dan Inter dari Fontsource. Komponen shadcn/ui lokal memakai Radix Dialog/Slot, class-variance-authority, clsx, dan tailwind-merge. Tooling memakai TypeScript dan tipe Node/React/React DOM, Vite dengan plugin React, Tailwind CSS dan plugin Vite, ESLint beserta konfigurasi JS, globals dan typescript-eslint, serta Playwright Test. Paket world-atlas dan topojson-client dipakai oleh generator aset saat pengembangan. Versi resolusi penuh tersedia di [package-lock.json](package-lock.json).

## Verifikasi dan pemulihan

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
npm.cmd test
```

Playwright memakai Chrome lokal pada Windows jika tersedia. Untuk lingkungan lain yang belum memiliki browser Playwright, jalankan `npx playwright install chromium` sebelum pengujian. Tes menggunakan localhost pada port 5173. Tutup server lain di port tersebut jika menjalankan suite pada salinan berbeda. Hasil build berada di `dist/`. Untuk membuka hasil build secara lokal, gunakan `npm.cmd run preview` dan ikuti URL yang ditampilkan.

Untuk membatalkan simulasi, gunakan **Reset Preview Data**. Untuk menghentikan penggunaan preview, hentikan proses Vite. Seluruh kode dan dependensi preview berada di folder ini. Perubahan di luar folder terbatas pada entri riwayat di CHANGELOG.md dan PROJECT_STATUS.md. Audit aplikasi utama tetap menunggu akses ke source lama dan persetujuan pemilik.

## Hasil verifikasi 9 Desember 2026

**HIGH-FIDELITY UI/UX PREVIEW — READY FOR DESIGN REVIEW.** Status pada direktori halaman di atas berlaku untuk scope preview lokal. Persetujuan visual akhir berada pada pemilik.

| Perintah atau pemeriksaan | Hasil aktual |
|---|---|
| `npm.cmd run typecheck` | PASS · exit 0 |
| `npm.cmd run lint` | PASS · exit 0 |
| `npm.cmd run build` | PASS · exit 0. Vite memisahkan bundle analitik, Motion, komunitas, riset, dan operasi. |
| `npm.cmd test` | PASS · exit 0. Sebanyak 24 tes Playwright lulus dalam 2,3 menit. |
| Browser Chrome 159 | Beranda, 17 rute aplikasi, empat rute akun, dan panduan reviewer berhasil dibuka. Kelima lebar viewport menghasilkan 115 pemeriksaan rute. Tidak ditemukan horizontal overflow dokumen, error konsol, exception halaman, ataupun permintaan HTTP lintas host pada pemeriksaan ini. |
| Screenshot | 23 tampilan desktop dan 23 tampilan mobile. Tabel lebar menggunakan area gulir di dalam komponen. |
| Hasil build di server preview sementara | Beranda, dashboard, informasi publik dan pengaturan berhasil dirender di Chrome. |
| Inspeksi lama | `rg --files --hidden` dan inventaris root menemukan paket dokumentasi. `git --no-optional-locks status --short --branch` menghasilkan exit 1 karena root bukan repository Git. Lokasi aplikasi lama yang disebut pemilik tidak ditemukan. Tes Python/Streamlit, inspeksi skema dan perbandingan checksum DB lama berstatus NOT RUN. |

Masalah yang ditemukan saat pengembangan mencakup impor font lokal yang salah, state sesi yang ter-reset ketika Vite mendeteksi berkas hasil pengujian, bundle masuk yang terlalu besar, dan header yang melampaui 320 px. Perbaikan memakai entry font yang tersedia, pengecualian direktori hasil tes dari pengawasan Vite, pemisahan bundle Motion, serta tata letak header khusus layar kecil.

Risiko review yang tersisa adalah perbedaan rendering lintas browser dan perangkat fisik. Pengujian browser dilakukan di Chromium desktop dengan viewport yang disesuaikan. Uji screen reader, audit WCAG menyeluruh dan uji pengguna lapangan belum dilakukan. Untuk review desain pertama, ikuti satu aspirasi dari pengiriman hingga tanggapan di ponsel dan nilai apakah perbedaan antara status publikasi dan status penanganan mudah dikenali.


## Inventaris berkas frontend

Daftar berikut mencakup sumber, aset, pengujian, dan konfigurasi yang ditambahkan. Screenshot setiap rute tercantum pada direktori halaman. Paket terinstal dan hasil kompilasi dapat dibuat ulang dari lockfile.

~~~text
.gitignore
components.json
eslint.config.js
index.html
package.json
package-lock.json
playwright.config.ts
README.md
tsconfig.json
vite.config.ts
public/atlas.svg
public/atlas-LICENSE.txt
public/lens.svg
scripts/make-atlas.mjs
src/App.tsx
src/community/Analytics.tsx
src/community/community.css
src/community/community.spec.ts
src/community/Community.tsx
src/community/community-workflows.css
src/community/data.ts
src/community/Explore.tsx
src/community/parts.tsx
src/community/Submit.tsx
src/community/Workqueue.tsx
src/components/shared.tsx
src/components/ui/button.tsx
src/landing/Atlas.tsx
src/landing/landing.css
src/landing/Landing.tsx
src/landing/styles/atlas.css
src/landing/styles/base.css
src/landing/styles/bulletin.css
src/landing/styles/responsive.css
src/landing/styles/sections.css
src/main.tsx
src/navigation.ts
src/operations/Account.tsx
src/operations/Admin.tsx
src/operations/Auth.tsx
src/operations/evaluation.spec.ts
src/operations/evaluation.ts
src/operations/EvaluationPanel.tsx
src/operations/Lab.tsx
src/operations/Listening.tsx
src/operations/operations.css
src/operations/operations.spec.ts
src/operations/Operations.tsx
src/operations/parts.tsx
src/operations/services.ts
src/research/Art.tsx
src/research/Assistant.tsx
src/research/assistant-service.ts
src/research/catalog.ts
src/research/Factcheck.tsx
src/research/News.tsx
src/research/Programs.tsx
src/research/research.css
src/research/research.spec.ts
src/research/Research.tsx
src/research/Transparency.tsx
src/Reviewer.tsx
src/Shell.tsx
src/state.tsx
src/style.css
src/styles/base.css
src/styles/components.css
src/styles/dialogs.css
src/styles/responsive.css
src/styles/shell.css
tests/review.spec.ts
~~~

## Review desain V2

Buka [dashboard simulasi](http://localhost:5173/dashboard) untuk menjelajahi peta dengan data sintetis, [dashboard terhubung](http://localhost:5173/terhubung/dashboard) untuk data Supabase proyek, atau [panduan reviewer](http://localhost:5173/preview-guide) untuk memilih halaman dan peran. Server pengembangan menggunakan perintah Vite yang dijelaskan di atas.

[Galeri sebelum dan sesudah](review/redesign/index.html) dapat dibuka langsung dari berkas HTML atau melalui [server lokal](http://localhost:5173/review/redesign/index.html). Pilih halaman dan ukuran layar, lalu klik gambar untuk melihat ukuran aslinya. [Catatan verifikasi dan batas data](review/redesign/REVIEW.md).
