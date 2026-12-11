# Data Ownership Contract — ASPIRASILENS

Status: **KONTRAK USULAN, menunggu persetujuan pemilik** · Phase 1 · 11 Desember 2026 · basis revisi `682fd9b`.

Menetapkan sumber data yang berwenang (*authoritative*) untuk setiap modul, definisi angka, dan larangan pencampuran. Tidak ada kode, SQL, RLS, atau data yang diubah pada Phase 1. Induk kontrak: [APPLICATION_UNIFICATION_CONTRACT.md](APPLICATION_UNIFICATION_CONTRACT.md). Rute: [CANONICAL_ROUTE_MAP.md](CANONICAL_ROUTE_MAP.md).

Kontrak SQL baseline yang dirujuk: `frontend-preview/supabase/001_integrasi.sql` (baris dalam tanda kurung). **Penerapannya pada proyek Supabase tujuan tidak diverifikasi oleh dokumen ini** (lihat baseline test report).

## 1. Tiga domain data (tidak boleh saling bercampur)

| Domain | Isi | Lokasi | Boleh dibaca oleh | Boleh ditulis oleh |
|---|---|---|---|---|
| **Utama (Live)** | Aspirasi, riwayat, profil, anggota/role, program, artikel | Skema privat `al_core`, diakses hanya lewat RPC publik `al_*` (SQL:3–142) | Aplikasi kanonis lewat RPC | RPC `al_submit`, `al_action`, `al_profile`, `al_publish` dengan pemeriksaan role di server |
| **Demo** | 168 aspirasi sintetis (indeks 0,9,…,162 berstatus Menunggu → baseline **149 publik**), katalog program/artikel/FactCheck, pipeline Lab, komentar Listening | Memori browser: `state.tsx`, `community/data.ts`, `research/catalog`, `operations/services.ts` | Hanya route `/demo/*` dan komponen berlabel Demo | Hanya state sesi browser. **Tidak pernah ke database** |
| **Uji (Test)** | Tabel `aspirasi_uji`; basis data sementara PGlite; fixture Playwright | Supabase tabel uji (dibaca `community/PublicDatabase.tsx`); `tests/database.mjs`; `tests/*.spec.ts` | Hanya harness `/uji/*` dan runner tes | Runner tes dengan data sintetis |

Larangan lintas domain (mengikat):

1. `aspirasi_uji` **tidak pernah** digabung dengan `al_core.aspirations` (tidak melalui JOIN, impor, UNION, maupun salinan record).
2. Fixture demo **tidak pernah** dimasukkan ke database aplikasi (tidak ada seed produksi dari `community/data.ts`).
3. Data sintetis **tidak boleh menjadi fallback diam-diam** ketika Supabase gagal (§5).
4. Cache data privat **tidak boleh dibagi antaridentitas** (§6).

Bukti keadaan sekarang (statis): hanya `PublicDatabase.tsx` merujuk `aspirasi_uji`; SQL tidak memiliki JOIN/impor ke tabel itu. Asal baris yang mungkin pernah dimasukkan manual ke produksi **tidak dapat dibuktikan dari repo** (UNKNOWN).

## 2. Sumber berwenang per modul

| Modul / permukaan | Sumber berwenang (target) | Sumber sekarang | Kesenjangan |
|---|---|---|---|
| Landing `/` — angka, peta, cerita, arsip laporan | Live: `al_dashboard` (agregat tahap) + `al_list('publik')` dibaca semua halaman. Konten editorial (foto, kredit, teks) = **editorial berlabel**, bukan data aspirasi | Fixture sesi (`usePreview()`), `landing-lab/Publication.tsx`, `NationalMap.tsx` | **Beranda masih membaca fixture**, sementara CTA kirim/masuk menuju Live (audit P1). Dipindah di Phase 3 |
| Atlas / peta (`NationalMap`, `GeoIntelligenceMap`) | Titik agregat dari baris Live (wilayah → koordinat referensi kartografi lokal `connected/geoData.ts`, `public/indonesia-geo.json`) | Dashboard Live sudah Live; atlas beranda memakai fixture | Wilayah tanpa koordinat dikenal harus dicatat sebagai "tidak terpetakan" |
| Dashboard `/dashboard` | `al_dashboard` (total semua yang disetujui per tahap) + `al_list('publik')` untuk filter | Live di `/terhubung/dashboard`; Demo di `/dashboard` | Dua implementasi (audit §3) |
| Aspirasi publik `/aspirasi` | `al_list('publik')` | Live `/terhubung/publik`; Demo `/aspirasi`; uji `/aspirasi?sumber=supabase` | Tiga sumber di satu area navigasi |
| Riwayat pemilik `/aspirasi/saya`, `/notifikasi` | `al_list('saya')`, `al_notifications` — hanya milik `auth.uid()` | Live `/terhubung/saya`, `/terhubung/notifikasi` | — |
| Instansi `/instansi` | `al_list('instansi')` (publikasi `disetujui` **dan** `region` = wilayah anggota); aksi `al_action` | Live `/terhubung/instansi` | — |
| Moderasi `/moderasi` | `al_list('moderasi')` (publikasi `menunggu`/`eskalasi`); aksi `al_action` | Live `/terhubung/moderasi` | — |
| Program `/program` | `al_content('program')`; tulis `al_publish` (Administrator) | Live `/terhubung/program`; Demo punya program fiktif | Indikator wajib lengkap (§4.4) |
| Informasi `/informasi` | `al_content('artikel')`; tulis `al_publish` | Live `/terhubung/artikel`; Demo punya katalog editorial lokal | Artikel butuh sumber + tanggal publikasi |
| Kebutuhan `/kebutuhan` | Baris publik Live setelah filter | Live `/terhubung/kebutuhan`; Demo `/kebutuhan` | "Kategori" bukan inferensi kebutuhan penduduk (§4.5) |
| Statistik umum (KPI) | Dihitung dari sumber di atas; satu definisi per angka (§4) | Berbeda antara Analytics dan LiveDashboard | Disatukan lewat selector bersama (Phase 4a) |
| Transparansi `/transparansi` | Metadata statis + keterangan sesuai dataset yang sedang tampil | Satu komponen dengan argumen mode | Keterangan harus mengikuti lingkungan |
| FactCheck, Assistant, Lab, Listening, Admin Center | **Tidak ada sumber nyata**. Domain Demo saja | Fixture | Tetap Demo (route map §3) |
| Akun/role | Supabase Auth + `al_account` (`al_core.members`, default `Masyarakat`) | Live | Role Demo (state React) bukan identitas |

## 3. Definisi baku (berlaku untuk semua modul Live)

| Istilah | Definisi kontrak | Dasar |
|---|---|---|
| **Aspirasi publik** | `publication = 'disetujui'` | SQL:112–113, 121 |
| Status publikasi | `menunggu`, `disetujui`, `revisi`, `ditolak`, `eskalasi` (kolom `publication`) | SQL:23 |
| Tahap penanganan | `Diterima` → `Diteruskan` → `Ditanggapi` → `Ditindaklanjuti` → `Diselesaikan` (kolom `stage`); hanya Instansi berwenang memajukan satu tahap berurutan, alasan 8–1500 karakter | SQL:24, 95–97, 89 |
| Moderasi mengubah | `publication`; `disetujui` otomatis menetapkan tahap `Diteruskan` | SQL:91–94 |
| Riwayat publik | Event dengan `public_event = true` (hanya aksi Instansi) | SQL:102, 109–111 |
| Riwayat pemilik | Semua event aspirasi milik sendiri | SQL:111 |
| Wilayah | Teks bebas 1–100 karakter pada kiriman; pencocokan Instansi memakai kesamaan string persis `region` | SQL:21, 96 |
| Tanggal | `created_at` (timestamptz) — tanggal **masuk**, bukan tanggal publikasi/penyelesaian | SQL:25 |
| Nomor pelacakan | UUID `id` dibuat klien (idempoten). Kiriman ulang dengan isi identik mengembalikan ID yang sama; isi berbeda ditolak | SQL:70–83 |

Ketidakkonsistenan yang diketahui, perlu keputusan pemilik: wilayah adalah teks bebas (kemungkinan "Bandung" vs "bandung"/"Kota Bandung" memutus kewenangan Instansi). Dicatat sebagai keputusan **D-3** di kontrak induk; **tidak** diubah pada Phase 1.

## 4. Definisi angka, filter, periode, denominator

### 4.1 Pagination dan kelengkapan
- Server membatasi `al_list` dan `al_notifications` dan `al_content` ke **25 baris per halaman** (offset `p_page × 25`), urutan `created_at desc, id` (SQL:118, 126, 131).
- Daftar publik dan katalog dibaca penuh oleh klien lewat `readCollection` (loop halaman, deduplikasi per ID). Daftar pribadi/moderasi/instansi/notifikasi dibaca **per halaman**.
- Kontrak: label harus membedakan **"baris pada halaman ini"** dari **"total"**. Jumlah halaman aktif tidak boleh dipresentasikan sebagai total nasional.

### 4.2 KPI dashboard
- "Total aspirasi publik": jumlah baris dari filter yang berlaku (bukan `al_dashboard`), kecuali tanpa filter, di mana kedua angka harus sama. Perbedaan = indikator data berubah di antara dua pembacaan (audit P2); tampilkan stempel waktu muat.
- `al_dashboard` = total **semua** yang disetujui per tahap, tanpa filter.
- Rasio "ditanggapi/ditindaklanjuti/diselesaikan": denominator = jumlah baris terfilter yang sama dengan KPI total. Rumusnya harus ditulis pada tooltip/teks bantuan.
- "Wilayah terpantau": jumlah wilayah unik pada **seluruh** baris publik (`allRows`), bukan hasil filter. Label harus menyatakan ini.

### 4.3 Periode dan filter tanggal
- Filter `hingga` membandingkan `created_at` dengan batas akhir. Ia menjawab "berapa laporan masuk hingga tanggal itu". Kolom `stage` adalah tahap **saat ini**, jadi tahap historis pada tanggal lampau **tidak dapat direkonstruksi** dari DTO. Tampilan "mesin waktu" tidak boleh mengklaim tahap historis tanpa riwayat event yang mendukung (audit P2).
- Zona waktu: DTO memakai `timestamptz`. Tampilan memakai zona waktu browser; batas hari harus dijelaskan (keputusan **D-5**).
- Modul Demo memakai kalender demo (7/30/90 hari terhadap tanggal sintetis). Filter `periode`, `kanal`, `sentimen`, `status` **tidak memiliki padanan Live** dan tidak boleh dibawa ke URL kanonis tanpa data nyata (kesenjangan di FEATURE_PARITY_MATRIX).

### 4.4 Program dan artikel
- Program wajib: sumber, periode, target (>0), realisasi (≥0), satuan (SQL:42–44). `target/realized/unit/period` adalah syarat tampil indikator; `al_publish` menolak data tidak lengkap.
- Artikel wajib: sumber dan tanggal publikasi. **Catatan kesenjangan:** skema `al_core.content` saat ini hanya menyimpan `title`, `body`, `updated_at` — **tidak ada kolom sumber atau tanggal publikasi**. Syarat ini belum bisa dijamin oleh database. Keputusan pemilik **D-4**: tambah kolom (butuh SQL — di luar Phase 1) atau wajibkan penulisan sumber di badan teks.
- Tampilan realisasi/persentase program adalah angka yang diinput Administrator, bukan hasil verifikasi independen. Label harus menyatakan "dilaporkan administrator".
- Ketiadaan instansi terverifikasi atau sumber layak harus dinyatakan di halaman (brief pemilik, tahap 3).

### 4.5 Kebutuhan
- Persentase kategori = jumlah baris kategori ÷ jumlah baris terfilter. Heatmap membatasi tampilan wilayah (batasan sama dengan tampilan, bukan penghapusan data).
- Kategori adalah label kiriman warga. Ia **bukan** estimasi kebutuhan penduduk; teks bantuan harus menyebutnya.

### 4.6 Status penyelesaian
- "Diselesaikan" berarti Instansi berwenang mencatat tahap itu dengan alasan tertulis. **Belum ada kolom atau mekanisme bukti/konfirmasi pihak ketiga** untuk klaim "sudah diperbaiki". Tampilan wajib membedakan: laporan warga, tanggapan petugas, dan hasil terkonfirmasi (belum ada → keputusan **D-6**).

## 5. Keadaan kosong dan gagal

| Kondisi | Perilaku kontrak |
|---|---|
| RPC sukses, 0 baris | Tampilan kosong yang jujur ("Belum ada aspirasi publik…"), tanpa angka palsu dan tanpa data demo |
| RPC gagal (jaringan/5xx) | Pesan galat dengan tombol muat ulang (`role="alert"`). **Tidak ada fallback fixture.** Angka KPI tidak ditampilkan sebagai 0 |
| Fungsi belum ada (`PGRST202`) | Pesan "Fungsi database belum tersedia… periksa 001_integrasi.sql" (perilaku `api.ts:message`) |
| Konfigurasi `VITE_SUPABASE_*` tidak ada | Pesan "Konfigurasi Supabase belum tersedia." di jalur Live (perilaku `Connected.tsx`); tidak membuka mode demo secara otomatis |
| Belum login pada halaman bersyarat | Halaman akses dengan CTA masuk (perilaku `Connected.tsx:345–372`); dibedakan dari "tidak ditemukan" |
| Wilayah tanpa koordinat dikenal | Dihitung dalam agregat, ditandai "tidak terpetakan"; tidak diberi koordinat acak |
| Peran/wilayah ditolak server | Pesan galat server diterjemahkan; UI tidak mencoba ulang dengan tindakan lain |
| Tombol kirim ditekan dua kali | Idempoten karena `p_id` yang sama (SQL:75–81); UI menonaktifkan tombol selama proses |

## 6. Aturan cache dan identitas

1. **Keadaan sekarang (statis):** tidak ditemukan cache RPC lintas komponen. `useRead` (`connected/LiveData.tsx:24–45`) menyimpan hasil di state komponen, dan `Workspace` di-key ulang per sesi (`Connected.tsx:500`). Aturan ini bersifat **pencegahan** untuk fase konsolidasi yang kemungkinan memperkenalkan repositori/cache bersama. Kunci cache apa pun untuk RPC bergantung identitas **wajib memuat `uid` (atau `'anon'`)** dan dikosongkan saat sesi berubah (login/logout).
2. Respons `al_list('publik')` untuk pemilik dapat memuat event privat tambahan pada ID yang sama (SQL:109–111). Maka respons publik **tidak boleh dipakai bersama** antara pemilik dan pengunjung. Pilihan: cache per identitas, atau normalisasi (hanya event `public_event`) sebelum dibagi. Pilihan: **D-7**.
3. Tidak ada penyimpanan persisten data privat di browser. Klien Supabase memakai `persistSession: false` (`api.ts:8`): sesi hilang saat muat ulang; ini perilaku yang diketahui, bukan jaminan.
4. Cache publik (agregat/ katalog) boleh dibagi antarpengguna selama tidak memuat data pribadi.

## 7. Verifikasi data (gerbang uji untuk fase berikutnya)

| Uji | Kriteria |
|---|---|
| Kardinalitas daftar | Seed 0, 1, 25, 26, >50: jumlah baris terbaca = jumlah di DB uji |
| Rekonsiliasi | KPI nasional = jumlah baris daftar dengan filter identik = jumlah item pada grafik |
| Otorisasi | Warga B tidak membaca kiriman privat warga A; Instansi wilayah lain tidak melihat/menanggapi; Moderator tidak memajukan tahap |
| Identitas & cache | Logout → data privat tidak tampak; ganti akun tanpa muat ulang tidak menampilkan data akun sebelumnya |
| Isolasi | Tidak ada request ke `aspirasi_uji` di luar `/uji`; tidak ada fixture saat RPC gagal |
| Idempotensi | Kirim ganda dengan ID sama → satu catatan; ID sama isi beda → ditolak |

Keputusan terbuka: **D-3** (normalisasi wilayah), **D-4** (sumber/tanggal artikel), **D-5** (zona waktu), **D-6** (bukti penyelesaian), **D-7** (kebijakan cache respons publik). Dirinci di kontrak induk §6.
