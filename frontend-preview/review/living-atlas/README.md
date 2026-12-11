# Review tiga beranda AspirasiLens

**Konsep A dipilih pemilik pada 11 Desember 2026.** [Buka edisi lengkap Atlas Nusantara](http://localhost:5173/review/atlas/a). Buka [pemilih konsep](http://localhost:5173/review/atlas) atau [galeri perbandingan](http://localhost:5173/review/living-atlas/index.html) melalui server Vite lokal. Untuk menjalankan ulang dari direktori `frontend-preview`, gunakan `npm run dev -- --host localhost --port 5173 --strictPort`. Diagram, foto dan geografi dimuat dari berkas lokal.

| Konsep | Pengalaman pertama | Cara mencobanya | Pertimbangan |
|---|---|---|---|
| [A · Atlas Nusantara](http://localhost:5173/review/atlas/a) | Judul, CTA, dan bentuk kepulauan berbagi satu bidang. | Pilih Makassar, baca jumlah dan kategori utama, lalu buka laporan wilayah itu. Bandingkan 2D dan 3D. | Geografi menjelaskan cakupan sejak awal. Di Jawa beberapa kota berdekatan sehingga indeks teks tetap penting. |
| [B · Jurnal Warga](http://localhost:5173/review/atlas/b) | Masthead diikuti foto hari bebas kendaraan. Cerita utama dan indeks berbagi ruang redaksional di sebelah foto. | Ganti cerita lalu pilih tombol wilayahnya. Perubahan kota mengikuti cerita, sedangkan keterangan foto tetap menunjukkan lokasi asli. | Paling kuat untuk pembaca yang datang melalui sebuah cerita. Pengunjung perlu satu tindakan tambahan untuk membuka peta. |
| [C · Jejak Aspirasi](http://localhost:5173/review/atlas/c) | Daftar bab mengapit naskah percobaan. Visual berubah menurut tahap yang dipilih. | Sunting contoh, coba alamat sintetis, pilih Lindungi dan Pahami. Pilih kata pada graf untuk membuka contoh rekaman. | Paling jelas untuk menjelaskan metode. Pembaca menjumpai cakupan geografis setelah memahami satu contoh. |

**Pemilik memilih A untuk pengembangan beranda.** Dalam satu layar desktop, warga bisa memahami tempat, jumlah, dan tindakan berikutnya. B lebih tepat jika tujuan utama berubah menjadi publikasi cerita. C cocok untuk pembaca yang ingin mengetahui apa yang dilakukan aplikasi terhadap teksnya.

## Edisi lengkap A

Filter pada daftar cerita dapat diteruskan ke arsip lengkap. Bab jurnal memakai foto lokal hari bebas kendaraan dengan keterangan dan lisensi. Pembaca dapat mengganti klaim, membuka kutipan tiap sumber beserta tanggal dan batas pemeriksaan, lalu menelusuri register program. Jejaring memiliki daftar pasangan kata dengan jumlah judul. Bab sumber menjelaskan tanggal rekaman, titik pusat kota, cara membaca volume serta proses moderasi. Tautan kirim, masuk dan dasbor membuka ruang terhubung. Seluruh isi atlas contoh tetap bersumber dari simulasi lokal. Edisi ini juga menjadi [beranda utama frontend-preview](http://localhost:5173/).

## Apa yang terlihat dalam perbandingan

Baseline lokal `43a570b` menggunakan sebuah pembuka tipografis di atas panel atlas. A membawa peta ke sebelah judul pada bidang yang sama dan menempatkan angka cakupan langsung di bawahnya. B memindahkan navigasi ke bawah masthead, memperbesar gambar dan mengecilkan indeks cerita. C memindahkan indeks bab ke margin naskah dan memberi ruang bagi perubahan input menjadi output. Pada ponsel, A mengutamakan peta datar, B menempatkan foto sebelum kutipan, dan C menempatkan pilihan tahap sebelum naskah.

Pada perbandingan grayscale, bidang gelap atlas lama tetap muncul sebagai pita kedua. Pada A, garis pantai berada setinggi judul. Pada B, massa visual terbesar berada di bawah masthead dan sejajar dengan berita. Pada C, kontras tertinggi muncul antara indeks bab dan naskah yang dapat diubah. Pada wireframe, perubahan urutan tetap terlihat sampai ke bawah halaman. B mendahulukan berita dan sumber sebelum angka. C mendahulukan perjalanan naskah serta hubungan kata. Wireframe adalah hasil pengukuran elemen halaman pada saat browser merender. [Galeri berdampingan](index.html) · [Pemetaan 20 referensi](REFERENCE_ANALYSIS.md)

## Data dan aset

- Angka, kutipan, kategori dan jejak berasal dari rekaman simulasi berstatus publik pada state aplikasi. Seed pada pemeriksaan ini menghasilkan 149 aspirasi di enam kota. Program dan kasus FactCheck berasal dari katalog simulasi terpisah. Tanggal edisi mengikuti tanggal fixture. Tinggi kolom berbanding lurus dengan jumlah laporan di pusat kota, dengan skala relatif terhadap kota terbesar. Sebaran menunjukkan cakupan fixture.
- Jejaring menghitung kemunculan bersama kata pada bagian judul sebelum keterangan tempat. Frekuensi adalah jumlah judul yang memuat kata. Kandidat kategori memakai aturan aplikasi. Teks suntingan bertahan di memori komponen sampai halaman ditutup atau contoh diganti.
- Garis pantai memakai aset Natural Earth yang tersedia di proyek. Kamera dan ekstrusi memakai MapLibre. Tanpa WebGL, daftar wilayah dan penyaringan tetap dapat digunakan.
- Foto **Hari bebas kendaraan, Jakarta**, Gunawan Kartapranata, 2010. Salinan lokal diperkecil dan dikonversi ke WebP. Bingkai layar bisa memangkas tepi gambar. Salinan tersebut tersedia dengan lisensi CC BY-SA 3.0. [Sumber foto](https://commons.wikimedia.org/wiki/File:Jakarta_Car_Free_Day.jpg) · [Lisensi](https://creativecommons.org/licenses/by-sa/3.0/)
- Foto **Bus Transjakarta di Jalan Perwira**, Atmawinanda, 2021. Salinan lokal diperkecil dan dikonversi ke WebP. Bingkai layar bisa memangkas tepi gambar. Salinan tersebut tersedia dengan lisensi CC BY-SA 4.0. [Sumber foto](https://commons.wikimedia.org/wiki/File:Sebuah_bis_Transjakarta_yang_sedang_melalui_Jalan_Perwira,_Jakarta_Pusat.jpg) · [Lisensi](https://creativecommons.org/licenses/by-sa/4.0/)
- Kedua foto menjadi ilustrasi kehidupan kota. Keterangan di halaman menyebut tempat, waktu, pencipta, dan lisensi. Analisis membedakan gambar yang diberikan pemilik dan halaman asal yang identitas atau versinya belum dapat dipastikan.

## Perubahan dan pemulihan

`src/App.tsx` menampilkan edisi A di `/` dan menyediakan rute review dengan impor dinamis. `src/landing-lab/` berisi presentasi tiga konsep, atlas, graf, perjalanan naskah, dan elemen publikasi. `public/living-atlas/` berisi foto dan sampul. `tests/living-atlas.spec.ts` menguji alur baru. Direktori review ini menyimpan pemetaan referensi, tangkapan aktual, siluet, serta skrip reproduksi. Status dan changelog mencatat tahap pemilihan. Untuk memulihkan tampilan lama, gunakan kembali komponen PreviousLanding pada rute `/`. Versi pembanding tersedia di `/review/atlas/sebelumnya`.

## Verifikasi

Lihat [hasil pemeriksaan per ukuran](checks.json). Untuk mereproduksi gambar pada Windows, jalankan `node review/living-atlas/capture.mjs` dari `frontend-preview` dengan Vite aktif, Chrome, Python dan Pillow yang tersedia lokal. Skrip membuka profil browser baru, hanya mengizinkan HTTP lokal, mengukur halaman, dan menghasilkan tangkapan baru. Potret halaman penuh B dan C menampilkan bab atlas dalam keadaan terbuka.

| Pemeriksaan lokal | Hasil |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm run build` | PASS, exit 0. Vite memberikan peringatan ukuran chunk MapLibre yang dipakai proyek. |
| `npm test` | PASS, exit 0. Seluruh 58 tes lulus, termasuk sembilan tes khusus preview. |
| `npm run test:database` | PASS, exit 0 pada database PGlite terisolasi. |
| `node review/living-atlas/capture.mjs` | PASS, exit 0. Beranda V4.1 dan tiga alternatif pada lebar 320, 390, 768, 1280, 1440, dan 1920 px menghasilkan 24 pemeriksaan tanpa galat JavaScript, galat konsol, permintaan HTTP eksternal atau overflow horizontal. |
| Interaksi | PASS untuk peta tampil, mode, reset, wilayah ke laporan, filter kosong, kegagalan dan retry geografi, fallback tanpa WebGL, pemilihan cerita, pengungkapan kutipan FactCheck, indikator program, istilah via keyboard, tahap naskah, mode gulir opsional dan Escape pada menu ponsel. |
| Perbandingan visual | PASS untuk kriteria struktural. Galeri menyimpan 24 viewport awal, delapan halaman penuh, empat grayscale, empat siluet dan 16 tangkapan khusus bagian atlas. |
| Kontras sampel | Pada review awal, PASS pada elemen teks HTML yang diperiksa di atas bidang rata. Rasio minimum per konsep sekitar 5,44 untuk A, 5,20 untuk B dan 5,70 untuk C. Label WebGL dan teks pada gambar di luar pengukuran ini. |

Uji pada iOS Safari, perangkat Android fisik, pembaca layar manual, dan data produksi berstatus **NOT RUN**. Evaluasi keterbacaan dan perbedaan struktur adalah penilaian desain atas render lokal. Pemilihan A sudah tercatat. Edisi A telah diterapkan di beranda utama frontend-preview.
