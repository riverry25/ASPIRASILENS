# AspirasiLens V2 · Review desain

10 Desember 2026. Cakupan review adalah aplikasi React di `frontend-preview` pada baseline Git `7f861f9`. Galeri membandingkan kondisi yang ditinggalkan Gemini dengan revisi ini pada ukuran 1440 × 960 dan 390 × 844. Pengambilan gambar memakai Chrome lokal, font aplikasi, data simulasi, dan pengaturan pengurangan gerakan.

[Buka galeri sebelum dan sesudah](index.html) · [Dashboard simulasi](http://localhost:5173/dashboard) · [Dashboard Supabase](http://localhost:5173/terhubung/dashboard) · [Panduan reviewer](http://localhost:5173/preview-guide)

## Temuan dan keputusan

Baseline sudah memiliki shell navy–teal, peta MapLibre, pilihan kamera, panel wilayah, kontrol periode, jaringan kategori, dan tampilan baca editorial. Kekurangan yang terlihat saat audit meliputi peta di bawah grafik pada dashboard simulasi, cakupan filter yang hilang saat membuka laporan, label kota berdempetan, pencarian terbatas, dan panduan reviewer tanpa contoh tampilan. Arsip `before/` merekam kondisi ini.

Susunan alat peta mengikuti gambar referensi. Garis pantai dan pusat kota memberi konteks pada cakupan data Indonesia. Tinggi simbol menunjukkan volume pada indikator terpilih. Pengguna dapat melihat angka melalui panel dan daftar. Status layanan punya label teks dan warna tersendiri. Antarmuka memakai font Inter lokal, sidebar navy, aksen teal, dan permukaan terang untuk membaca. Grafik memakai Recharts dan SVG sesuai kebutuhan. [Usulan desain dan token](../../../docs/design/DESIGN_V2_PROPOSAL.md).

## Hasil per halaman

| Halaman / area | Perilaku yang dapat ditinjau |
|---|---|
| Beranda, registrasi, pemulihan, reset | Alur masuk simulasi serta jalur terhubung yang sudah tersedia dipertahankan dan disertakan dalam pemeriksaan navigasi. |
| Dashboard | KPI, filter, ruang peta gelap, panel wilayah, distribusi dan tren. Filter wilayah dan waktu dapat dibawa ke daftar rekaman. |
| Aspirasi Publik dan detail | Pilihan tampilan, filter di URL, kategori, konteks rekaman, dan akses riwayat. Dalam simulasi tersedia lampiran skematis serta sorotan teks. |
| Sampaikan Aspirasi, Aspirasi Saya | Pengisian dan pratinjau simulasi, pelacakan dengan riwayat, dan tanggapan instansi. Alur terhubung tetap menggunakan peran akun serta RPC yang tersedia. |
| Analisis Kebutuhan | Peringkat laporan, eksplorasi topik, jejaring wilayah–kategori–tahap dan akses laporan asal. Matriks kategori/wilayah pada mode terhubung mengikuti filter. |
| FactCheck | Segmentasi klaim, pemilihan hubungan bukti, kutipan dokumen, linimasa dan alasan hasil pemeriksaan pada skenario sintetis. |
| AI Assistant | Riwayat percakapan, pencarian percakapan, panel konteks yang dapat ditutup, serta grafik dan tautan ke sumber simulasi. |
| Program Pemerintah | Cakupan wilayah, filter dan pengurutan capaian simulasi. Katalog terhubung menampilkan target, realisasi, satuan serta periode yang tersedia. Nilai lebih dari target tetap bisa dibaca. |
| Informasi Publik | Ilustrasi dan susunan jurnal asli dipertahankan. Artikel memiliki progres baca. Katalog terhubung memperoleh kolom baca dan pencarian isi. |
| Transparansi Data | Tiap tahap menjelaskan masukan, metode, keluaran dan batas penggunaan. |
| AI Laboratory | Pemeriksaan token sebelum dan sesudah transformasi pada skenario lokal. Hasil model terlatih memerlukan dataset dan evaluasi tersendiri. |
| Social Listening | Distribusi topik dan penelusuran komentar per sumber sintetis. |
| Dashboard Instansi, Moderation Center | Panel konteks rekaman, akses riwayat dan validasi alur warga → keputusan moderator → tindak lanjut instansi → pelacakan. |
| Admin Center | Drawer rekaman dan pencarian jejak perubahan di simulasi. |
| Profil, Pengaturan, login | Preferensi sesi dan konteks hak peran pada akun demonstrasi. Jalur Supabase mempertahankan kontrak autentikasi yang sudah tersedia. |
| Panduan Preview | Thumbnail dari screenshot aktual, pencarian halaman/peran dan navigasi yang memakai peran simulasi yang sesuai. |

## Peta, waktu dan jejaring

- **Completed.** Peta lokal MapLibre mendukung ekstrusi WebGL, simbol 2D dan intensitas. Kamera dapat dipindah, diperbesar, dan direset. Pemilihan wilayah memperbarui ringkasan dan tautan ke laporan yang sesuai. Untuk WebGL yang tidak tersedia, renderer 2D lokal menyediakan pilihan wilayah beserta angka.
- **Completed.** Penjelajahan waktu memakai tanggal valid dalam rekaman atau riwayat yang tersedia. Pemilihan tanggal membatasi rekaman secara kumulatif. Wilayah baru tanpa titik acuan tidak diberi posisi rekaan.
- **Completed.** Jejaring topik dan jaringan pengetahuan memakai atribut rekaman yang teramati. Pencarian simpul, zoom, detail, reset, dan tautan laporan memungkinkan penelusuran hubungan. Interpretasi hubungan terbatas pada kemunculan bersama dalam sampel.
- **Partially completed.** Lapisan spasial dengan indikator khusus dan jeda waktu bergantung pada ketersediaan atribut dan riwayat. Peta tidak memiliki geometri jalan, bangunan, atau batas administratif rinci.
- **Not implemented.** Model embedding terlatih, RAG eksternal, data jalan 3D tingkat persil, dan pengambilan komentar dari layanan eksternal. Semuanya membutuhkan layanan atau data tambahan di luar perubahan presentasi ini.

## Integritas dan batas pengujian

Browser test memakai respons Auth dan RPC terisolasi. Tes database memakai PGlite lokal. Tidak ada eksekusi migrasi atau pengiriman data ke proyek Supabase tujuan selama review. Data terhubung memakai RPC publik dengan paginasi 25 baris. Cerita demo, evaluasi, dan sumber bukti diberi konteks simulasi. Pada katalog besar, pencarian lintas halaman membutuhkan beberapa permintaan dan memori browser sebanding dengan jumlah rekaman.

**Not verified.** Verifikasi produksi dengan akun nyata, performa GPU/termal pada perangkat fisik, audit WCAG lengkap dengan pembaca layar, dan uji kebocoran memori jangka panjang. Grafik partisipasi menggambarkan laporan pada sumber dan filter aktif. Penilaian dampak program memerlukan bukti terpisah.

## Implementasi dan dependensi

Komponen lama untuk shell, drawer, peta, katalog, autentikasi, dan rute digunakan kembali. Perubahan baru dikelompokkan di frontend. Tidak ada dependensi baru pada tahap lanjutan ini. Aset peta dibaca lokal, Natural Earth berada di domain publik, dan distribusi world-atlas menyertakan lisensi ISC. Pengurangan gerakan menggunakan MotionConfig dan pengaturan media sistem.

| Direktori | Berkas utama yang berubah atau ditambahkan |
|---|---|
| `src/`, `src/styles/` | Shell, Reviewer, shell.css, guide.css |
| `src/connected/` | Connected, LiveDashboard, LiveNeeds, LiveData, GeoIntelligenceMap, IndonesiaMap3D, TopicNetwork, geoData, geoSources, useGeoRenderer, RegionalPanel, CivicTimeMachine, DatedTrend, connected.css, geo.css, publicSearch, readCollection, serta tes geo |
| `src/community/` | Analytics, Explore, Submit, Workqueue, parts, RecordContext, lembar gaya alur dan tes komunitas |
| `src/research/` | Factcheck, Assistant, Programs, News, Transparency, EvidenceExplorer, AssistantContext, ProgramOverview, ReadingProgress, JourneyDetail, research-v2.css serta tes terkait |
| `src/operations/` | Account, Admin, Lab, Listening, Presentation, operations.css dan tes operasional |
| Aset dan verifikasi | `public/review-thumbs/`, `review/redesign/`, `tests/connected.spec.ts` dan `tests/review.spec.ts` |

Untuk meninjau ulang versi awal, gunakan screenshot `before/` atau checkout baseline di direktori terpisah. Pemulihan implementasi cukup menyasar perubahan frontend dan dokumentasi sesi ini. Database tidak memerlukan prosedur rollback. Keputusan berikutnya dari pemilik adalah menerima atau merevisi hierarki panel, warna, dan pengalaman peta sebelum Design Freeze.

## Bukti di browser dan ukuran build

[Panel wilayah Bandung](interactions/peta-bandung.png) · [Pemeriksaan klaim setelah bukti dipilih](interactions/factcheck-bukti.png) · [Register program diurutkan menurut capaian](interactions/program-capaian.png). Galeri memuat 40 tangkapan untuk 10 tampilan pada dua ukuran layar. Seluruh berkas gambar di galeri berhasil dibuka dan didekode oleh Chrome.

| Pemeriksaan | Hasil |
|---|---|
| `npm run typecheck` dan `npm run lint` | Lulus, exit 0. |
| `npm run build` | Lulus, exit 0. Vite menyelesaikan build akhir dalam 13,77 detik. |
| `npm run test:database` | Lulus, exit 0. Mencakup migrasi pada PGlite, hak akses, cakupan petugas, publikasi, riwayat, agregat, dan pemanggilan ulang. |
| `npm test` | **43/43 tes Playwright lulus**, exit 0, 2,2 menit. Meliputi sesi dan hak akses simulasi, moderasi, pencarian pada halaman kedua RPC, kamera, fallback, filter waktu, jaringan topik, bukti, program dan panduan reviewer. |
| Responsivitas | 23 rute pada 1920, 1440, 1280, 768, 390 dan 320 px. Pemeriksaan rute menilai heading, luapan horizontal dokumen, galat konsol, galat runtime, serta permintaan jaringan eksternal. |
| Perangkat tanpa WebGL | Pemilihan wilayah, kontrol waktu dan tautan detail bekerja pada peta lokal. Saat konteks WebGL dicabut di Chrome, peta berpindah ke SVG tanpa galat JavaScript halaman. |
| Dua kontrol peta | Kontras teks terhadap latar pada mode terpilih sekitar 12,1:1 dan pada tombol buka aspirasi wilayah sekitar 5,47:1. Pemeriksaan ini mencakup kedua pasangan warna tersebut. |

Pada build awal yang sudah ada, berkas utama sekitar 384,5 kB, berkas peta 1.106,0 kB. Hasil akhir masing-masing sekitar 385,9 kB dan 1.136,5 kB sebelum gzip. Berkas peta akhir sekitar 317,7 kB setelah gzip, dengan worker terpisah 524,3 kB sebelum kompresi. Vite memperingatkan ukuran chunk di atas 500 kB. Pada kunjungan langsung ke beranda, Chrome tidak mengunduh JavaScript peta. Dashboard dan Analisis Kebutuhan memuatnya saat digunakan.

Satu pengukuran Chrome lokal pada hasil build memberi DOMContentLoaded 185 ms untuk beranda, 131 ms untuk dashboard, dan 156 ms untuk analisis kebutuhan. Angka ini mengukur peristiwa DOMContentLoaded pada mesin pengujian. Waktu selesai render WebGL dan kinerja di jaringan pengguna memerlukan pengukuran tersendiri. Ketiga rute dibuka tanpa galat JavaScript halaman.
