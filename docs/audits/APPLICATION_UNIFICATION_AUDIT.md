# Audit unifikasi aplikasi ASPIRASILENS

11 Desember 2026 · Pemeriksaan statis pada checkout `C:\ASPIRASILENS_Documentation_v1.0`, revisi `682fd9b`. Referensi pendek file TypeScript/CSS di bawah relatif terhadap `frontend-preview/src/`. SQL berarti `frontend-preview/supabase/001_integrasi.sql`. Nomor baris merujuk revisi ini.

## 1. Ringkasan eksekutif

Persetujuan desain A sudah tercermin di router frontend. URL `/` merender `LivingAtlas home`, yang memilih edisi A. Namun, dataset utama edisi itu berasal dari `usePreview()`. Tombol kirim dan masuk membawa warga ke Supabase, sedangkan membuka detail cerita atau aspirasi membawa mereka ke workspace simulasi. Ini menjelaskan mengapa satu perjalanan dari beranda terasa seperti dua aplikasi. Bukti: `App.tsx:31–35`, `landing-lab/LivingAtlas.tsx:107–117,203–229,290–295,411–420`, `landing-lab/Publication.tsx:149–191,395–398`.

Pemisahan awal memang disengaja dalam `docs/decisions/ADR-001-mode-supabase.md:3–9`. Masalah yang perlu diputuskan ialah kontrak produk publik: URL mana yang berwenang untuk membaca, menulis dan menjelaskan angka. Rekomendasi pertama ialah menetapkan kontrak ini, memisahkan jalur demo, lalu memindahkan navigasi dan modul secara bertahap. Penggantian tema saja tidak memperbaiki perbedaan identitas, populasi data, atau riwayat penanganan.

## 2. Inventaris route dan entry point

`main.tsx:9–18` memasang BrowserRouter, provider animasi dan PreviewProvider di atas seluruh aplikasi. `App.tsx:12–56` menormalkan huruf kecil dan trailing slash dengan replace sambil membawa search/hash. Ada tiga dispatcher lazy lokal, satu wildcard terhubung, dan auth lokal di luar Shell. Tidak ada prefix demo wajib di router saat ini.

Kunci tabel: **S** adalah Shell lokal (`Shell.tsx:26–60,124–205`), **C** adalah Workspace dalam Connected (`connected/Connected.tsx:181–196,255–417`). **F** adalah fixture/state memori, **R** adalah RPC Supabase sesuai SQL di atas. “Semua” mencakup pengunjung. Pada S, peran adalah pilihan simulasi. Pada C, peran berasal dari al_account. “RPC” menunjukkan implementasi klien dan kontrak dalam repo, bukan konfirmasi deployment.

| URL | Halaman · file/komponen | Layout | Sumber | Akses UI | Implementasi |
|---|---|---|---|---|---|
| `/` | Beranda A · landing-lab/LivingAtlas.tsx | Editorial | F/katalog | Semua | Edisi utama interaktif |
| `/review/atlas` | Pembanding · LivingAtlas | Editorial | F/katalog | Semua | Hub konsep |
| `/review/atlas/a` | Atlas · LivingAtlas | Editorial | F/katalog | Semua | Edisi A |
| `/review/atlas/b` | Konsep B · LivingAtlas | Editorial | F/katalog | Semua | Edisi alternatif |
| `/review/atlas/c` | Konsep C · LivingAtlas | Editorial | F/katalog | Semua | Edisi alternatif |
| `/review/atlas/sebelumnya` | Desain sebelumnya · landing/Landing.tsx | Editorial | F/katalog | Semua | Arsip React |
| `/review/atlas/:concept` | Konsep tidak dikenal · LivingAtlas | Editorial | F/katalog | Semua | Fallback pemilih konsep |
| `/dashboard` | Dashboard · community/Analytics.tsx | S | F | Semua | Ringkasan/atlas |
| `/aspirasi` | Aspirasi Publik · community/Explore.tsx | S | F | Semua | Daftar/detail/filter/peta |
| `/aspirasi?sumber=supabase` | Uji baca · community/PublicDatabase.tsx | S | REST aspirasi_uji | Semua | Cabang eksplisit Explore |
| `/aspirasi/baru` | Sampaikan aspirasi · community/Submit.tsx | S | F | Masyarakat | Pengiriman sesi |
| `/aspirasi/saya` | Aspirasi saya · community/Explore.tsx | S | F | Masyarakat | Filter owner lokal |
| `/kebutuhan` | Analisis kebutuhan · community/Analytics.tsx | S | F | Semua | Mode needs |
| `/instansi` | Dashboard Instansi · community/Workqueue.tsx | S | F | Instansi | Antrean tindak lanjut |
| `/moderasi` | Moderasi · community/Workqueue.tsx | S | F | Moderator/Admin | Antrean publikasi |
| `/factcheck` | AI FactCheck · research/Factcheck.tsx | S | F | Semua | Kasus/bukti sintetis |
| `/assistant` | AI Assistant · research/Assistant.tsx | S | F | Semua | Tanya jawab aturan lokal |
| `/program` | Program Pemerintah · research/Programs.tsx | S | F | Semua | Indikator dan bukti contoh |
| `/informasi` | Informasi Publik · research/News.tsx | S | F | Semua | Daftar dan pembaca artikel |
| `/transparansi` | Transparansi · research/Transparency.tsx | S | F | Semua | Penjelasan sumber demo |
| `/laboratorium` | AI Laboratory · operations/Lab.tsx | S | F | Moderator/Admin | Pipeline dan evaluasi simulasi |
| `/social-listening` | Social Listening · operations/Listening.tsx | S | F | Admin | Komentar/sumber contoh |
| `/admin` | Admin Center · operations/Admin.tsx | S | F | Admin | Entitas dan log sesi |
| `/profil` | Profil · operations/Account.tsx | S | F | Semua | Profil demonstrasi |
| `/pengaturan` | Pengaturan · operations/Account.tsx | S | F | Semua | Preferensi sesi |
| `/preview-guide` | Panduan · Reviewer.tsx | S | F | Semua | Pemilihan halaman/peran |
| `/login` | Masuk · operations/Auth.tsx | Auth mandiri | F | Semua | Alur demo |
| `/registrasi` | Daftar · operations/Auth.tsx | Auth mandiri | F | Semua | Alur demo |
| `/lupa-sandi` | Lupa sandi · operations/Auth.tsx | Auth mandiri | F | Semua | Alur demo |
| `/reset-sandi` | Reset sandi · operations/Auth.tsx | Auth mandiri | F | Semua | Alur demo |
| `/*` | URL lokal tak dikenal · App.tsx | S | — | Semua | Tautan kembali ke beranda |
| `/terhubung` | Ringkasan · connected/LiveDashboard.tsx | C | R | Semua | Alias tanpa redirect |
| `/terhubung/dashboard` | Dashboard · connected/LiveDashboard.tsx | C | R | Semua | Agregat dan atlas publik |
| `/terhubung/publik` | Aspirasi Publik · connected/LiveData.tsx | C | R | Semua | Daftar/detail dan filter |
| `/terhubung/baru` | Kirim · connected/LiveForms.tsx (Submission) | C | R | Masyarakat | al_submit |
| `/terhubung/saya` | Milik saya · connected/LiveData.tsx | C | R | Masyarakat | al_list(saya) |
| `/terhubung/notifikasi` | Notifikasi · connected/LiveData.tsx | C | R | Masyarakat | al_notifications |
| `/terhubung/kebutuhan` | Kebutuhan · connected/LiveNeeds.tsx | C | R | Semua | Distribusi publik terfilter |
| `/terhubung/program` | Program · connected/LiveData.tsx | C | R | Semua | al_content, publikasi admin |
| `/terhubung/artikel` | Informasi · connected/LiveData.tsx | C | R | Semua | al_content, publikasi admin |
| `/terhubung/transparansi` | Transparansi · research/Transparency.tsx | C | Metadata/metode | Semua | Mode live |
| `/terhubung/moderasi` | Moderasi · connected/LiveData.tsx | C | R | Moderator/Admin | al_list + al_action |
| `/terhubung/instansi` | Instansi · connected/LiveData.tsx | C | R | Instansi | al_list + al_action |
| `/terhubung/akun` | Akun · connected/LiveForms.tsx (Login/Profile) | C | Auth + R | Semua | Masuk/daftar atau edit alias |
| `/terhubung/factcheck` | FactCheck · research/Factcheck.tsx | C | F | Semua | Modul demo berlabel |
| `/terhubung/assistant` | Assistant · research/Assistant.tsx | C | F | Semua | Modul demo berlabel |
| `/terhubung/laboratorium` | Laboratorium · operations/Lab.tsx | C | F | Semua | Modul demo berlabel |
| `/terhubung/*` | Scope tak dikenal · connected/Connected.tsx | C | al_account | Semua | Tampilan akses terbatas setelah baca akun |

Pemetaan lokal dan guard bersumber dari `navigation.ts:21–157`, `community/Community.tsx:9–27`, `research/Research.tsx:8–21`, `operations/Operations.tsx:10–25`, `Reviewer.tsx:12–85`. Pemetaan terhubung terdapat di `connected/Connected.tsx:55–166,340–417`. Parameter seperti `?id=`, `?wilayah=` dan `?tampilan=` mengubah state halaman, bukan route anak baru.

**Entry statis dan testing.** `frontend-preview/index.html` memuat SPA. `frontend-preview/public/desain-warga.html:11,33` adalah prototipe mandiri di `/desain-warga.html`, dengan login contoh sendiri. `frontend-preview/review/{living-atlas,redesign,v41}/index.html` adalah dokumen review terpisah dari router; hub menautkan `/review/living-atlas/index.html` (`LivingAtlas.tsx:160`). Ketersediaan URL berkas review bergantung penyajian direktori oleh host. `frontend-preview/tests/{living-atlas,review,connected,v4-accessibility}.spec.ts` dan `tests/database.mjs` adalah entry runner, bukan URL pengguna. SQLite lama disebut oleh ADR-001 dan tidak menjadi backend route React yang diinventarisasi.


## 3. Matriks duplikasi dan paritas

| Fungsi | Implementasi dan selisih kemampuan | Keputusan yang diusulkan |
|---|---|---|
| Dashboard | Analytics menghitung periode, komparasi dan sentimen fixture. LiveDashboard membaca dua RPC, memfilter snapshot dan mengukur respons/penyelesaian. Keduanya menyusun KPI, filter wilayah dan drill-down. `community/Analytics.tsx:1–36,260–310`; `connected/LiveDashboard.tsx:25–79,111–155`. | Satu dashboard dan skema filter. Pertahankan komparasi sebagai kapabilitas tersendiri dengan syarat data yang memadai. |
| Aspirasi publik dan pribadi | Explore membedakan owner sintetis dan publik, memuat cabang tabel uji. LiveData membaca DTO, riwayat dan scope dari server, mengelola tampilan/detail dan query sendiri. `community/Explore.tsx:25–55,107,275–290`; `connected/LiveData.tsx:245–310`; SQL:105–119. | Bagikan daftar, detail, filter, empty/error. Pertahankan perbedaan visibilitas histori pemilik. |
| Kirim/moderasi/instansi | Submit dan Workqueue bekerja pada state demo. Submission mengirim ID permintaan; LiveData membatasi opsi UI dan mengirim al_action. SQL memeriksa ulang dan menulis event dalam transaksi. `community/Community.tsx:18–26`; `connected/LiveForms.tsx:267–300`; `connected/LiveData.tsx:65–83`; SQL:70–104. | Bagikan formulir dan timeline. Server tetap penentu keputusan; adaptor demo memakai kontrak transisi yang sama. |
| Analisis kebutuhan | Dua komposisi agregasi. Analytics sudah memakai NeedsViews, TopicNetwork, GeoIntelligenceMap lintas folder. LiveNeeds menghitung peringkat kategori dan matriks dari baris publik. `community/Analytics.tsx:3–8,277–301`; `connected/LiveNeeds.tsx:35–85`. | Pertahankan renderer bersama, satukan selector serta definisi persentase. Bedakan kategori dari inferensi kebutuhan penduduk. |
| FactCheck | Route lokal dan terhubung memasang Factcheck yang sama. Kasus dan jejak bukti berasal dari katalog riset. `research/Research.tsx:10–13`; `connected/Connected.tsx:145–151,405–415`; `research/catalog.ts`; `research/Transparency.tsx:137–140`. | Satu modul demonstrasi. Tidak ada dasar melabelinya verifikasi klaim aktual. |
| Assistant | Komponen, pembangkit jawaban dan referensi demo sama. Jawaban dapat menaut ke formulir, program, dan dashboard lokal. `research/assistant-service.ts:13–71`; `research/Assistant.tsx:240,335`; `connected/Connected.tsx:153–159,405–415`. | Pertahankan demo; injeksikan resolver link dan konteks sumber sebelum dipakai di workspace utama. |
| Program | Programs menampilkan program fiktif, relasi dan bukti. LiveData memiliki indikator target/realisasi/satuan/periode dan editor admin melalui al_publish. `navigation.ts:78–85`; `connected/LiveData.tsx:138–151,196–226,256–265`; SQL:128–142. | Satu detail program. Simpan tampilan bukti/relasi sebagai opsional, tampilkan jika sumber nyata tersedia. |
| Informasi publik | News menawarkan pengalaman membaca konten editorial lokal. Katalog artikel terhubung dibaca dan ditulis melalui al_content/al_publish. `research/Research.tsx:15–21`; `research/News.tsx`, `research/ReadingProgress.tsx`; SQL:128–142. | Pertahankan pembaca dan progres baca, gunakan repositori konten dan editor terotorisasi. |
| Transparansi | Komponen tunggal dengan argumen mode dan tautan sesuai mode. `research/Transparency.tsx:149–174,240–244`; `connected/Connected.tsx:405–412`. | Pertahankan. Kaitkan keterangan dengan dataset/kemampuan yang sedang tampil. |
| Profil dan akun | Account demo memakai role lokal; Profile live mengubah alias pemilik; Login memakai signUp/signInWithPassword. Pergantian role di preview tidak mengubah hak server. `operations/Operations.tsx:10–25`; `connected/LiveForms.tsx:21–56,158–180`; SQL:56–69. | Satu entry akun nyata, profil dan persona demo terpisah. Jangan memindahkan role dari browser ke server. |
| Pengaturan/pemulihan | Account(settings) serta lupa/reset tersedia sebagai jalur simulasi. Dispatcher live tidak menyediakan route pengaturan/lupa/reset tersebut. `navigation.ts:142–157`; `operations/Operations.tsx:10–25`; `connected/Connected.tsx:55–166,340–417`. | Inventaris preferensi dan flow pemulihan sebagai gap paritas sebelum pensiun. |
| Internal dan notifikasi | Lab berbagi kode namun guard berbeda; Listening/Admin Center berbasis contoh hanya lokal. Notifikasi pemilik dan publikasi katalog admin memiliki backend hanya pada jalur C. `operations/services.ts:1–49,80–115`; `navigation.ts:110–142`; SQL:123–142. | Arsip demo tetap dapat diakses di lingkungannya. Pertahankan Moderator sebagai role nyata. |

**Service.** Dua mekanisme HTTP Supabase menyentuh kontrak berbeda: pembacaan tabel uji langsung dan singleton RPC aplikasi (`community/PublicDatabase.tsx:10–26`; `connected/api.ts:4–9,36–40`). Menggabungkan hasilnya dalam satu repository aspirasi akan merusak arti “publik”. Aturan status UI dan server muncul di dua tempat dengan alasan berbeda (opsi interaksi dan otorisasi). Konsolidasikan kontrak dan uji kesesuaiannya; jangan menghapus validasi SQL. Redundansi nyata lain ialah registri menu/guard dan konstruksi shell di `navigation.ts:21–157`, `Shell.tsx:124–205`, `connected/Connected.tsx:55–196,230–345`.

## 4. Arsitektur sekarang

```mermaid
flowchart TD
  Root[BrowserRouter dan PreviewProvider] --> Landing[LivingAtlas A dan review]
  Root --> Local[Shell, navigation dan Auth demo]
  Root --> Connected[Connected, pages dan Workspace]
  Landing --> Fixture[Seed sesi dan katalog]
  Landing --> Local
  Landing --> Connected
  Local --> Fixture
  Local -->|Explore sumber=supabase| Test[REST aspirasi_uji]
  Connected -->|tiga modul demo| Fixture
  Connected --> Auth[Supabase Auth]
  Connected --> RPC[al_account, al_list, al_dashboard dan RPC lain]
  RPC --> Core[al_core privat dengan pemeriksaan peran]
```

## 5. Peta data, visualisasi dan denominator

| Permukaan | Asal, populasi, filter dan tujuan |
|---|---|
| Hero, atlas, cerita pembuka | Edition memakai publicItems(items); pilihan cerita mengambil maksimal tiga kategori berbeda. Peta mengambil baris itu dan geometri lokal; memilih wilayah mengubah fokus. Kirim → /terhubung/baru; Masuk → /terhubung/akun; Dashboard → /terhubung/dashboard. `landing-lab/LivingAtlas.tsx:100–117,203–249,290–295`; `landing-lab/NationalMap.tsx:54–82`. |
| Angka editorial dan arsip laporan | Jumlah baris publik fixture, wilayah unik, panjang katalog program dan kasus. Filter arsip mengubah “x dari y”; detail serta daftar meneruskan ID/query ke Explore lokal. Foto editorial dan kredit sumber bukan bukti bahwa suatu laporan contoh benar-benar terjadi. `landing-lab/Publication.tsx:13–70,81–191`. |
| Artikel, program, kasus | Materi kurasi dari research/catalog, masing-masing ke /informasi?id, /program?id dan /factcheck?contoh. Halaman metode dan footer juga membuka transparansi/kebutuhan terhubung, dashboard dan panduan demo. `landing-lab/Publication.tsx:4,200–294,313,367,395–398`. |
| Jejaring, perjalanan teks | WordGraph menurunkan relasi dari kata dalam baris input; tautan menuju jejaring kebutuhan/detail demo. Journey mendemonstrasikan pengolahan teks berbasis aturan. Tombol bagian dan pilihan wilayah bersifat interaksi dalam dokumen. `landing-lab/WordGraph.tsx:20–60,88,147`; `landing-lab/Journey.tsx:15–41,118`. |
| Preview lokal | PreviewProvider menyiapkan 168 aspirasi, indeks 0,9,…,162 menghasilkan 19 Menunggu, sehingga baseline **149 publik**. Perubahan sesi dapat menggeser angka. Analytics memakai default 30 hari, dengan opsi 7/30/90 terhadap kalender demo, wilayah/kategori/kanal/status dan batas akhir. Explore dapat memakai periode lain atau seluruh arsip, atau owner=saya. `state.tsx:42–50`; `community/data.ts:127–186`; `community/Analytics.tsx:36–41,260–301`; `community/Explore.tsx:25–55,107`. |
| Peta vs KPI demo | Input mapItems pada Analytics menyaring kanal dan awal periode. Input data untuk KPI lebih dulu menyaring wilayah, kategori, status dan juga tanggal akhir. Kedua array tidak selalu sama. Periksa filter yang kemudian diterapkan renderer sebelum menyimpulkan angka layar salah. `community/Analytics.tsx:277–301`. |
| Tabel uji | GET empat kolom, status disetujui, urutan judul/id, limit 50, tanpa kredensial sesi. Dua baris perkiraan di Table Editor dan satu hasil disetujui pada gambar pengguna menggambarkan populasi berbeda. Isi database saat audit tidak diketahui. `community/PublicDatabase.tsx:10–26,44`. |
| Dashboard live | al_dashboard menghitung semua yang disetujui per tahap. al_list(publik) dipaginasi dan dideduplikasi per ID; KPI terfilter memakai panjang baris sesudah filter wilayah/kategori/tahap/hingga. Rasio tindak lanjut dan selesai memakai denominator terfilter. Jumlah wilayah yang terlacak memakai allRows. SQL:105–122; `connected/readCollection.ts:3–17`; `connected/LiveDashboard.tsx:25–79,111–131`. |
| Kebutuhan, peta dan daftar live | Kebutuhan menghitung persentase kategori dari filtered.length, heatmap membatasi tampilan wilayah. Nama kota, koordinat, palet atau geometri adalah referensi kartografi; ukuran kumpulan laporan berasal dari aspirasi. Daftar publik dan katalog membaca semua halaman. Pribadi, moderasi, instansi dan notifikasi membaca per halaman, 25 baris per permintaan. Jangan menafsirkan jumlah halaman aktif sebagai total nasional. `connected/LiveNeeds.tsx:35–85`; `connected/geoData.ts`, `connected/geoSources.ts:1–2`; `connected/LiveData.tsx:256–296,426–434,498–503`; SQL:105–132. |
| Layanan dan fixtures lain | Katalog editorial/FactCheck di research/catalog; respons Assistant di research/assistant-service.ts:13–71; pipeline, registry, sumber, koleksi dan komentar sintetis di operations/services.ts:1–49,80–115; skenario memuat/kosong/gagal dan log sesi di state.tsx:7,42–50. Data tes browser dan DB sementara berada di frontend-preview/tests. |

**Integritas.** Dalam source runtime yang ditelusuri, hanya PublicDatabase merujuk endpoint aspirasi_uji. SQL:3–53,105–142 mendefinisikan dan membaca tabel al_core; tidak ada JOIN, impor atau fallback ke tabel uji dalam query tersebut. Ada percampuran *konteks pengguna* di navigasi, tetapi tidak ditemukan penggabungan record ketiga sumber itu dalam agregat SQL. Asal baris yang mungkin pernah dimasukkan manual ke produksi tidak dapat dibuktikan dari repo.

## 6. Peran, sesi dan izin

| Identitas | Mode lokal | Jalur terhubung dan pembatasan server |
|---|---|---|
| Pengunjung | Default sesi, baca fixture, dapat memakai kontrol review. | Baca publik/agregat/katalog dan akses form akun. al_account mengembalikan Pengunjung saat UID kosong. |
| Masyarakat | Pilih role untuk kirim/lihat riwayat simulasi. | UID terautentikasi tanpa penetapan internal menjadi Masyarakat. Kirim dengan ID idempoten, lihat catatan sendiri/notifikasi, ubah alias. |
| Instansi | Workqueue lokal. | Role dan wilayah dari members; hanya laporan disetujui di wilayah sendiri, tahap berikutnya berurutan dan alasan wajib. |
| Moderator | Antrean lokal dan lab. | Moderasi Menunggu/Eskalasi, ubah keputusan disertai alasan. Bukan penerbit katalog. |
| Administrator | Moderasi, lab, Listening, Admin Center. | Moderasi dan publikasi artikel/program; tidak otomatis memperoleh scope Instansi. Tidak ada route live ekuivalen seluruh Admin Center. |

Dasar: `navigation.ts:21–157`, `state.tsx:3–7,42–50`, `Reviewer.tsx:12–85`, `connected/Connected.tsx:189–196,214–226,340–417,480–506`, SQL:49–142,154–158. Mode lokal memakai state React; mode live mengamati sesi Auth dan membaca al_account. Klien memakai persistSession:false dan autoRefreshToken:true (`connected/api.ts:4–9`), sehingga membuka kembali dokumen tidak menjamin pemulihan sesi dari storage. Setelah login pada akun dengan alias, landing role ialah baru, moderasi atau instansi; profil tanpa alias menjalani pengisian dahulu (`connected/LiveForms.tsx:21–26,158–180`). Pergantian identitas menyebabkan Workspace di-key ulang. Pembatasan menu tidak menggantikan pemeriksaan SQL. Untuk saya/notifikasi, SQL memeriksa pemilik, sedangkan menu membatasi ke Masyarakat. Histori publik yang dibaca pemilik dapat memuat event tambahan; cache lintas pengguna berisiko menyalin DTO yang salah (SQL:105–127).

## 7. Sistem desain dan penyebab perubahan sidebar

Beranda editorial membentuk kanvas sendiri: paper/ink/sea, serif Georgia, body Inter, navigasi bagian dan CTA sebaris (`landing-lab/living.css:1–18`, `LivingAtlas.tsx:44–117`). Workspace memakai skala body/heading dan spacing komponen (`styles/base.css:78–119`), palet semantik terang/analisis dan override atas sidebar/topbar/panel (`styles/workspace-theme.css:1–25,60–74,110–147`). Urutan cascade memuat base, components, shell, responsive, theme-v3, v4, workspace-theme lalu v41 (`style.css:1–10`). Grid detail/inspektor berubah lagi menurut media query (`styles/v41.css:184–208`). Token warna kategori peta juga dikonsumsi dari TypeScript (`connected/geoSources.ts:1–2`).

Pergantian lebar dan warna dapat ditelusuri langsung: Shell lokal memilih analisis di dashboard, kebutuhan, atau aspirasi dengan vista=Peta selain sumber Supabase. Ia menyimpan dua preferensi compact dengan default analisis true. Workspace live memilih analisis hanya di dashboard/kebutuhan dan menyimpan compactOverride sendiri. Jika override belum dipilih, compact mengikuti mode. Keduanya memasang class compact dan atribut tema; v4 mendefinisikan lebar dasar **216 px** dan compact **64 px** sebelum override responsif. Berpindah antar-shell juga mengganti pemilik state dan implementasi menu, topbar, pencarian serta kontrol akun. Bukti: `Shell.tsx:26–36,124–148`, `connected/Connected.tsx:181–196,230–267`, `styles/v4.css:40–46`. Ukuran aktual di setiap breakpoint belum diukur. Usulan: satu shell dengan satu preferensi rail dan breakpoint; pertahankan variasi editorial/analitis melalui token semantik serta kepadatan konten masing-masing.


**Lebar efektif desktop.** `styles/shell.css:4–9` menetapkan 236/68, kemudian `styles/v4.css:40–41` menetapkan 216/64, dan aturan terakhir `styles/v41.css:1–2` menghasilkan **228/64 px**. Inilah pasangan nilai untuk pengujian desktop pada cascade saat ini.

## 8. Temuan, konflik dan risiko

| Prioritas | Fakta statis | Konsekuensi dan batas kesimpulan |
|---|---|---|
| P1 | Assistant di /terhubung memakai answer() yang bisa mengarahkan pengguna ke /aspirasi/baru. `connected/Connected.tsx:407–415`; `research/assistant-service.ts:13–25`; `research/Assistant.tsx:240`. | Pengguna yang mengikuti referensi meninggalkan pengiriman nyata. Sesi Supabase tidak memberi peran Masyarakat di Shell demo. |
| P1 | Landing menghubungkan data sintetis dengan dua kelompok CTA. Arsip diberi label simulasi di bagian sumber (`Publication.tsx:295–334`), sedangkan kirim menuju live (`LivingAtlas.tsx:290–295`). | Konteks dapat keliru dibaca meskipun label tersedia. Belum ada bukti bahwa record uji masuk DB utama. |
| P1 | Riwayat dari al_list(publik) dapat berbeda bagi pemilik dan pengunjung meski ID sama (SQL:105–116). | Risiko migrasi bila respons di-cache bersama. Tidak ditemukan bukti insiden kebocoran. |
| P2 | C membuka Lab demo tanpa pembatasan menu role; S mengharuskan Moderator/Admin (`navigation.ts:112–127`; `connected/Connected.tsx:160–166,345–350,405–415`). | Kebijakan akses terhadap pengalaman Lab berbeda. Kode ini tidak membuktikan akses tamu ke operasi admin database. |
| P2 | Scope C tak dikenal dan akses role ditolak memasuki cabang yang sama (`Connected.tsx:344–365` dalam folder connected). | URL salah menampilkan pesan peran khusus. Pisahkan halaman tidak ditemukan dari akses ditolak. |
| P2 | Snapshot membandingkan tanggal masuk dengan batas akhir, sedangkan tahap pada DTO adalah tahap sekarang (SQL:105–116; `connected/geoData.ts:20–37`; `LiveDashboard.tsx:64–69` dalam folder connected). | Cocok untuk jumlah laporan yang masuk hingga tanggal tertentu. Rekonstruksi tahap historis memerlukan definisi dan riwayat tersendiri. |
| P2 | Aggregate dan daftar dipanggil terpisah, daftar memakai pagination offset (`connected/LiveDashboard.tsx:25–31`, `connected/readCollection.ts:4–17`; SQL:105–122). | Jika data berubah di antara pembacaan, total dapat berbeda sementara. Skala, latensi, dan frekuensinya belum diukur. |
| P3 | Dua kamus navigasi, state rail dan kebijakan tema, sementara sejumlah renderer sudah dipakai bersama (§2, §7). | Perubahan menu atau spacing perlu sinkronisasi di beberapa lokasi. |

## 9. Arsitektur usulan — One Unified Civic Platform

```mermaid
flowchart TD
  Web[Beranda A dan URL publik kanonis] --> Routes[Registri route, capability, layout dan link]
  Routes --> Shell[AppShell dan konteks akun]
  Shell --> Modules[Aspirasi, kebutuhan, konten, akun dan antrean]
  Web --> Public[Read model publik]
  Modules --> Public
  Modules --> Actions[Perintah terautentikasi]
  Public --> RPC[Kontrak RPC]
  Actions --> RPC
  RPC --> DB[al_core, hak akses dan event]
  Demo[Demo terisolasi, persona contoh] --> UI[Komponen presentasi bersama]
  Modules --> UI
  Demo --> Fixtures[Adaptor fixture sesi]
  Test[Harness uji terpisah] --> Sandbox[DB uji dan aspirasi_uji]
```

Contoh URL tujuan: pertahankan / untuk editorial A; /dashboard, /aspirasi, /kebutuhan, /program, /informasi, /transparansi dan /akun sebagai entry produk. /aspirasi/baru dan /aspirasi/saya memerlukan akun warga. /instansi dan /moderasi mengandalkan hak server; /notifikasi memakai scope pemilik. Semua persona, eksperimen AI, Admin Center contoh, Listening, preview guide dan recovery demo tetap tersedia di /demo atau galeri internal. Pertahankan transparansi sumber pada tiap modul. Peta bisa gelap dan artikel bisa terang dalam shell yang sama.

Jangan mengalihkan semua URL lama secara buta. Misalnya /aspirasi?id=ASP-… menunjuk ID sintetis, sedangkan ID live adalah UUID (data.ts:168 dst.; SQL:16–27). Pertahankan tautan demo tersebut melalui pemetaan namespace, dan teruskan query/hash pada alias live. URL lama /terhubung/* menjadi alias kompatibilitas sesudah modul kanonis setara. Cabang sumber=supabase pindah ke harness uji. Prototipe HTML dan landing sebelumnya baru layak dipensiunkan setelah arsip, paritas dan persetujuan. Tidak ada migrasi record fixture ke data warga.

## 10. Urutan konsolidasi yang diusulkan

1. **P1 — Bekukan kontrak dan baseline.** Catat route, role, deep link, data owner, definisi publik, kalender, unit hitung, state kosong/gagal, serta seluruh kemampuan matriks §3. Keluaran ialah tabel paritas yang disetujui pemilik.
2. **P1 — Pisahkan lingkungan.** Tetapkan jalur demo dan testing, resolver URL yang mengetahui lingkungan, satu sumber identitas per lingkungan. Gerbang: alur dari beranda → kirim → masuk → formulir → riwayat berakhir dalam lingkungan yang dipilih.
3. **P1 — Satukan pembacaan publik.** Gunakan publikasi disetujui untuk landing, daftar, peta dan statistik; beri label editorial nyata beserta sumber dan tanggal. Jika belum ada data, tampilkan keadaan kosong. Gerbang: total dapat direkonsiliasi dengan filter identik dan kasus lokasi tidak dikenali.
4. **P2 — Satukan shell dan modul satu per satu.** Mulai pada aspirasi publik, kebutuhan dan dashboard; lanjut akun, antrean, konten dan transparansi. Pisahkan logika aksi, presentasi dan kemampuan role. Seluruh fitur demo yang belum memiliki sumber nyata tetap tersedia dan ditandai.
5. **P3 — Alihkan alias dan tinjau penghentian.** Uji tautan tersimpan, email callback, query, riwayat browser dan host rewrite sebelum mengalihkan traffic. Hentikan implementasi lama hanya setelah persetujuan dan tersedia jalur pemulihan.

## 11. File calon terdampak

| Area | File dan alasan |
|---|---|
| Entry dan identitas | main.tsx, App.tsx, navigation.ts, Shell.tsx, Reviewer.tsx, state.tsx, connected/Connected.tsx, connected/api.ts, connected/LiveForms.tsx, operations/{Account,Auth}.tsx. Boundary provider, dispatcher, callback dan persona. |
| Data dan domain | community/{data,Explore,Submit,Workqueue,Analytics,PublicDatabase}.tsx atau .ts sesuai inventaris; connected/{LiveData,LiveDashboard,LiveNeeds,readCollection,publicSearch,geoData}; research/{catalog,assistant-service,Programs,News,Transparency,Assistant,Factcheck}; operations/{Lab,Listening,Admin,services}. DTO, selector, capability dan link. |
| Editorial dan komponen bersama | landing-lab/{LivingAtlas,NationalMap,Publication,WordGraph,Journey}.tsx; components/{shared,DataPrimitives,NeedsViews}.tsx; connected/{TopicNetwork,GeoIntelligenceMap}.tsx; styles/{base,shell,v4,v41,workspace-theme}.css, styles/tokens.ts dan landing-lab/living.css. |
| Kontrak, tes dan arsip | frontend-preview/supabase/001_integrasi.sql sebagai baseline kontrak; tests/database.mjs, tests/*.spec.ts dan spec modul terkait; docs/decisions/ADR-001-mode-supabase.md, direktori review dan public/desain-warga.html. Perubahan SQL hanya jika ada kebutuhan domain yang tidak dapat dipenuhi kontrak sekarang. |

## 12. Pengujian, migrasi dan rollback

**Status eksekusi audit: NOT RUN.** Audit memakai pembacaan source, inventaris berkas dan status Git. Tidak ada build, browser, test runner, panggilan Auth/RPC atau pemeriksaan database produksi. Rencana berikut untuk fase implementasi terpisah.

| Gerbang | Uji pada lingkungan terisolasi | Kriteria penerimaan |
|---|---|---|
| Navigasi | Periksa semua URL §2, F5, back/forward, case, trailing slash, hash/query, ID fixture/UUID, tautan Assistant, email callback dan 404. Uji anonymous dan tiap role. | Deep link menemukan item/scope yang tepat; 404, larangan role dan login dapat dibedakan; CTA kirim mempertahankan tujuan. |
| Data | Seed terpisah untuk 0, 1, 25, 26, >50, menunggu/ditolak/disetujui, wilayah tanpa koordinat, tanggal batas, event lebih baru. Bandingkan KPI nasional, hasil filter, grafik dan daftar ID. | Selisih dapat dijelaskan oleh populasi eksplisit. Label membedakan jumlah baris, halaman, kota terpetakan, periode dan persentase. |
| Otorisasi | Gunakan dua warga, dua instansi berlainan wilayah, moderator, admin dan tamu. Uji baca milik sendiri/orang lain, publikasi, lompatan tahap, pengulangan permintaan dan cache setelah logout. Gunakan DB sementara; lanjutkan pola tests/database.mjs dan connected.spec.ts. | Scope, histori privat, idempotensi dan rollback transaksi konsisten dengan SQL:70–142. |
| Paritas dan aksesibilitas | Jalankan suite living-atlas, review, v4-accessibility serta spec domain; uji keyboard, fokus, mobile drawer, zoom, reduced motion, galat jaringan, state sesi sesudah refresh. | Semua kemampuan §3 tersedia di tujuan yang dinyatakan; lebar rail dan konteks akun konsisten. |
| Migrasi dan pemulihan | Aktifkan modul kanonis per fitur dengan sakelar; simpan alias lama, konfigurasi callback dan versi UI/RPC yang kompatibel. Awali di salinan staging; validasi pembacaan paralel tanpa menggandakan write. | Jika paritas gagal, kembalikan resolver/sakelar ke UI kompatibel. Data warga dan riwayat yang masuk tetap dapat dibaca; jangan menyalin ulang, mereset atau mengembalikan DB ke seed. Setiap perubahan skema mendatang memerlukan migrasi kompatibel dan latihan restore terpisah. |

## 13. Tingkat kepastian

- **Terverifikasi dari source (STATIC FOUND).** Dispatch A di /, dua workspace, tiga sumber aspirasi, label demo pada tiga modul C, guard yang berbeda untuk Lab, cabang uji terbatas 50, ukuran rail efektif dalam cascade, baseline fixture 149 publik, dan pembatasan SQL pada definisi yang tersimpan. Bukti dan batas masing-masing tercantum pada §2–8.
- **Dilaporkan pengguna (REPORTED).** Tabel uji dan hasil query disetujui terlihat pada tangkapan layar. Angka itu bukan inventaris terkini proyek Supabase.
- **Dugaan yang dapat diuji.** Pengguna mungkin mengira login simulasi berlaku pada mode live, keliru menganggap jumlah per halaman sebagai jumlah semua laporan, atau menyangka perubahan sidebar sebagai kehilangan preferensi. Kode menunjukkan mekanismenya; frekuensi dan dampak pengguna memerlukan observasi.
- **Belum diperiksa (UNKNOWN).** Deployment frontend yang sedang dibuka pengguna, perilaku host pada deep link/static review, versi SQL/grant/RLS terpasang, data/role/konfigurasi email aktual, performa produksi, hasil visual browser dan instalasi Streamlit/SQLite di luar checkout. Tidak ada klaim VERIFIED runtime atau sertifikasi keamanan produksi.

Batas pekerjaan ini adalah laporan audit. Keputusan konsolidasi menunggu tinjauan pemilik.

