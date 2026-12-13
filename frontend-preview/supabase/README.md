# Penerapan integrasi Supabase

Paket ini menambahkan mode **Data terhubung** pada [website lokal](http://localhost:5173/terhubung/dashboard). Dari beranda preview, pilih **Buka data terhubung**. Akun pada mode ini berasal dari Supabase Auth. Pemilih peran di preview hanya bekerja pada data simulasi.

## 1. Tinjau satu skrip

Buka [001_integrasi.sql](001_integrasi.sql). Skrip menambahkan skema privat `al_core`, lima tabel dengan RLS, dan sembilan fungsi API dengan awalan `public.al_`. Skrip tidak menyalin data lama, membuat akun, mengisi fixture, atau mengubah tabel `aspirasi_uji`. Objek bernama sama membatalkan transaksi. Akun lama di Supabase tetap dapat masuk. Akun terautentikasi tanpa penugasan memperoleh peran Masyarakat.

Data yang dibuat terdiri atas aspirasi, riwayat tindakan, penugasan peran, profil, dan katalog artikel/program. Publikasi dan penanganan memiliki status terpisah. Nama akun, UUID pemilik dan catatan moderasi tidak termasuk dalam respons publik untuk pengunjung. Tanggapan instansi terhadap aspirasi yang disetujui akan terlihat publik. Reviewer perlu memeriksa isi, judul dan catatan sebelum publikasi.

## 2. Terapkan setelah Anda menyetujui isi skrip

1. Pastikan proyek yang dipilih adalah proyek tujuan. Jika proyek sudah menyimpan data penting, pastikan Anda memiliki cadangan yang dapat dipulihkan.
2. Di Supabase, buka **SQL Editor → New query**. Salin seluruh isi **001_integrasi.sql**, lalu pilih **Run** sekali. Skrip ini perlu dijalankan sebagai pemilik proyek. Jika muncul konflik nama, periksa objek yang sudah ada sebelum mengambil tindakan.
3. Biarkan **Data API** aktif dengan skema `public` terekspos. Biarkan `al_core` privat. Aplikasi memanggil fungsi RPC di skema publik. Fungsi tersebut memilih baris dan operasi yang diizinkan berdasarkan identitas Supabase.
4. Di **Authentication**, aktifkan penyedia **Email** dan pendaftaran warga bila pendaftaran memang dibuka. Pada konfigurasi URL autentikasi, izinkan redirect lokal `http://localhost:5173/terhubung/akun`. Sesuaikan host untuk instalasi lain. Bila konfirmasi email aktif, pastikan pengiriman email tersedia. Gunakan alamat yang Anda kuasai untuk uji konfirmasi. [Panduan email Supabase](https://supabase.com/docs/guides/auth/passwords) · [Pengaturan redirect](https://supabase.com/docs/guides/auth/redirect-urls).
5. Jalankan frontend dengan `npm ci` dan `npm run dev` dari direktori `frontend-preview`. Variabel lokal yang diperlukan hanya `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`. Kunci admin dan kata sandi database tidak dipakai frontend.
6. Buka **Data terhubung → Dashboard**. Proyek baru menampilkan keadaan kosong. Jika muncul pesan fungsi belum tersedia, periksa hasil SQL Editor dan konfigurasi Data API. **Muat ulang** membaca data terbaru. Fitur ini menggunakan permintaan HTTP biasa.

## 3. Tentukan siapa yang menjadi petugas

Untuk mencoba alur lengkap, sediakan akun warga, moderator dan instansi melalui halaman **Akun**. Untuk katalog gunakan akun administrator. Konfirmasikan email apabila diwajibkan. Di **Authentication → Users**, cocokkan akun petugas dan salin User UID miliknya.

Penugasan peran adalah keputusan pemilik proyek. Contoh berikut terpisah dari migrasi karena identitas petugas bergantung pada proyek Anda. Ganti placeholder UUID dengan UID akun yang tepat, tinjau perannya, lalu jalankan hanya baris yang diperlukan di SQL Editor. Penetapan melalui metadata yang dikirim pengguna tidak digunakan. Contoh akan gagal jika akun sudah memiliki penugasan sehingga peran yang sudah ada tidak tertimpa.

```sql
-- Untuk akun moderator yang telah diperiksa pemilik:
insert into al_core.members (uid, role_name)
values ('<UID-MODERATOR>', 'Moderator');

-- Untuk akun unit Bandung:
insert into al_core.members (uid, role_name, region)
values ('<UID-INSTANSI>', 'Instansi', 'Bandung');

-- Untuk pengelola program dan artikel:
insert into al_core.members (uid, role_name)
values ('<UID-ADMINISTRATOR>', 'Administrator');
```

Setelah penugasan, buka kembali mode terhubung dan masuk menggunakan akun yang sesuai. Wilayah tugas dicocokkan dengan nama wilayah pada aspirasi setelah spasi tepi dibuang. Gunakan ejaan dan kapitalisasi yang sama, misalnya **Bandung**.

## 4. Periksa hasil di proyek Anda

| Akun | Tindakan | Hasil yang diharapkan |
|---|---|---|
| Warga | Kirim aspirasi contoh untuk Bandung, simpan nomor pelacakan, keluar lalu masuk kembali | Kiriman tersedia di Aspirasi Saya dalam status menunggu |
| Pengunjung | Buka Aspirasi Publik sebelum persetujuan | Kiriman masih privat |
| Moderator | Buka Moderasi, pilih kiriman, tulis alasan, setujui | Kiriman tampil di halaman publik dan dihitung di dashboard |
| Instansi Bandung | Tanggapi kiriman, lalu catat tindak lanjut dengan alasan | Linimasa warga dan publik menampilkan tanggapan. Penyelesaian membutuhkan tindakan berikutnya |
| Warga | Buka Notifikasi | Riwayat milik akun menampilkan perkembangan kiriman |
| Administrator | Buka Program Pemerintah atau Informasi Publik lalu pilih Terbitkan | Konten dapat dibaca pengunjung. Program mencantumkan target, realisasi, satuan dan periode |
| Pengguna masuk | Simpan nama tampilan pada Akun dan masuk kembali | Profil dibaca dari database |

Gunakan profil browser atau tab terpisah untuk mencoba beberapa akun. Sesi login berada di memori tab. Setelah reload, pengguna perlu masuk kembali. Seluruh data yang telah disimpan di database tetap tersedia. Keputusan revisi, penolakan, eskalasi dan alasan tercatat pada riwayat. Versi ini belum memiliki editor kiriman revisi, unggah berkas, atau notifikasi lewat email. FactCheck, chatbot, dan AI Laboratory masih menggunakan data simulasi di preview.

## 5. Pengujian dan pemulihan

- `npm run test:database` menjalankan migrasi pada PostgreSQL sementara melalui PGlite di memori. Akun, JWT claims dan peran SQL sintetis menggantikan Supabase Auth untuk uji izin, pengulangan kiriman, antrean, riwayat, dan katalog.
- `npm test` menjalankan regresi Playwright. Tes mode terhubung menggunakan respons Auth/RPC sintetis. Untuk mesin uji baru, konfigurasikan URL dan publishable key uji. Konfirmasi email, SMTP dan konfigurasi Data API proyek sebenarnya perlu diperiksa setelah penerapan.
- `npm run lint` dan `npm run build` memeriksa kode dan hasil build.
- Jika skrip gagal, transaksinya bersifat atomik. Jika sesi editor masih dalam transaksi gagal, jalankan `rollback;` di sesi yang sama.
- Untuk kembali ke demonstrasi, buka beranda preview. Untuk menangguhkan akses API setelah migrasi berhasil, cabut hak EXECUTE pada kesembilan fungsi `public.al_*` yang tercantum di skrip dari `anon` dan `authenticated`. Simpan tabel serta riwayatnya. Menghapus tabel atau mengulang migrasi bukan prosedur pemulihan.

## 6. Ekstensi AI FactCheck (`002_factcheck.sql`)

Setelah `001_integrasi.sql` terpasang, buka [002_factcheck.sql](002_factcheck.sql) dan jalankan sekali di **SQL Editor** Supabase. Skrip ini bersifat aditif (tidak mengubah tabel dari `001_integrasi.sql`) dan menambahkan:

- Tabel privat `al_core.factcheck_runs`, `al_core.factcheck_evidences`, dan `al_core.model_registry` (RLS *default-deny*).
- Indeks pencarian teks penuh (`simple`) untuk `al_core.content` dan `al_core.aspirations`.
- Lima fungsi RPC publik: `al_factcheck_search_corpus`, `al_factcheck_save`, `al_factcheck_list`, `al_factcheck_detail`, dan `al_factcheck_review` (khusus Moderator/Administrator).

Untuk menonaktifkan ekstensi FactCheck tanpa menghapus data riwayat, cabut hak `EXECUTE` pada kelima fungsi `public.al_factcheck_*` dari `anon` dan `authenticated`.


