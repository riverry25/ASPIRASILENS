# Feature Parity Matrix — ASPIRASILENS

Status: **KONTRAK USULAN, menunggu persetujuan pemilik** · Phase 1 · 11 Desember 2026 · basis revisi `682fd9b`.

Aturan induk: **tidak ada fitur yang hilang tanpa keputusan pemilik.** Setiap baris berstatus `Dipertahankan`, `Digabung` (satu implementasi, kemampuan kedua sisi tetap ada), atau `Keputusan pemilik` (belum diputuskan). Tidak ada baris yang berstatus "dihapus".

Dasar bukti: audit statis `docs/audits/APPLICATION_UNIFICATION_AUDIT.md` (§2–§8) dan pembacaan ulang `navigation.ts`, `App.tsx`, `connected/Connected.tsx`, `connected/LiveForms.tsx`, `connected/api.ts`, `connected/readCollection.ts`, `supabase/001_integrasi.sql`. Baris yang bersandar hanya pada audit (tidak dibaca ulang pada Phase 1) ditandai `†`. **Tidak ada perilaku runtime yang diverifikasi di sini** selain hasil uji pada `UNIFICATION_BASELINE_TEST_REPORT.md`.

Singkatan: **Sim** = modul Demo (Shell lokal, fixture). **Live** = modul terhubung (Supabase). Peran: Pengunjung (P), Masyarakat (M), Instansi (I), Moderator (Mo), Administrator (A). Hak akses UI hanyalah panduan; otoritas ada pada SQL.

## 1. Fitur inti aspirasi

| ID | Fitur | Sim (existing) | Live (existing) | Visual dipertahankan | Logika bisnis yang dipertahankan | Sumber data | Akses | Kesenjangan | Target | Acceptance criteria |
|---|---|---|---|---|---|---|---|---|---|---|
| F-ASP-1 | Daftar aspirasi publik + filter | `Explore.tsx`: filter `periode`, `kategori`, `wilayah`, `status`, `kanal`, `sentimen`, `jenis`, `q`, `urut`, `vista` (peta) † | `LiveData.tsx`: filter wilayah/kategori/tahap/hingga, pencarian, tampilan daftar/ringkas, master-detail † | Master-detail, chip kategori berwarna, peta di `vista=Peta` | Hanya `publication='disetujui'` yang tampil; pagination 25/halaman dibaca penuh | Live `al_list('publik')` | Semua | Filter `periode`, `kanal`, `sentimen`, `jenis`, `urut` Sim-only; Live tanpa padanan | `/aspirasi` Live; filter Sim-only tetap di `/demo/aspirasi` sampai ada data nyata (kanal, sentimen tidak ada di skema) | Total terfilter = jumlah baris; filter URL dapat dibagikan; kosong/gagal sesuai DATA_OWNERSHIP §5 |
| F-ASP-2 | Detail aspirasi + linimasa | Panel detail ASP-ID † | Detail dengan `history` event; urutan kronologis † | Drawer/panel detail | Riwayat publik = event `public_event`; pemilik melihat semua event miliknya | Live `al_list` (`history`) | Semua; pemilik lebih luas | Detail via `?id=` Live belum didefinisikan sebagai URL kanonis | `?id=<UUID>` membuka detail; ID `ASP-` → demo | Deep link UUID menemukan item; ID tak ada → "tidak ditemukan" |
| F-ASP-3 | Kirim aspirasi (formulir multi-langkah) | `Submit.tsx`: kiriman ke state sesi † | `LiveForms.tsx Submission`: 3 langkah, penghitung karakter (judul ≤160, isi ≤4000), `al_submit` idempoten | Strip langkah, penghitung | Peran Masyarakat wajib; ID klien idempoten; validasi panjang selaras SQL (8–160 / 24–4000) | Live `al_submit` | M | Gerbang untuk non-M berbeda antara Sim dan Live (Live: halaman akses + CTA masuk) | `/aspirasi/baru` Live | Kirim ganda → satu catatan; non-M ditolak server; nomor pelacakan tampil |
| F-ASP-4 | Aspirasi saya | Explore `owner=saya` (filter lokal) † | `al_list('saya')` | Daftar + detail dengan riwayat | Hanya milik `auth.uid()` | Live | M | — | `/aspirasi/saya` Live | Warga B tidak membaca milik A |
| F-ASP-5 | Notifikasi | Ikon lonceng demo; tidak ada halaman † | `/terhubung/notifikasi`, `al_notifications` | Daftar notifikasi | Event aspirasi milik pemilik, terbaru dahulu | Live | M | Sim tidak punya padanan | `/notifikasi` Live | Tanggapan Instansi muncul pada linimasa warga |
| F-ASP-6 | Moderasi | `Workqueue.tsx` (Mo/A) † | `al_list('moderasi')` + `al_action` (alasan wajib) | Antrean + panel keputusan | Transisi dari `menunggu`/`eskalasi` saja; alasan 8–1500 karakter | Live | Mo, A | Moderator tidak boleh menerbitkan katalog | `/moderasi` Live | Tindakan di luar aturan ditolak server |
| F-ASP-7 | Tanggapan instansi | `Workqueue.tsx` (I) † | `al_list('instansi')` + `al_action`; judul "Tanggapan Instansi — Wilayah X"; hanya tahap berikutnya yang ditawarkan | Antrean per wilayah | Instansi hanya wilayahnya sendiri; maju satu tahap berurutan; alasan wajib | Live | I | Item `Diselesaikan` tetap dikembalikan server (lihat Catatan 1); apakah disembunyikan adalah keputusan tampilan | `/instansi` Live | Instansi wilayah lain tidak melihat/menanggapi |

Catatan 1 (dari SQL, bukan dari UI): `al_list('instansi')` mengembalikan semua aspirasi `disetujui` pada wilayah anggota, **termasuk yang sudah `Diselesaikan`** (SQL:116–117 tidak memfilter tahap). Apakah item selesai harus tersembunyi/terpisah dari antrean aktif adalah keputusan tampilan (**D-8**), bukan kemampuan yang dihapus. Perilaku UI aktual untuk item `Diselesaikan` belum diperiksa ulang pada Phase 1 (UNKNOWN).

## 2. Analitik, dashboard, peta

| ID | Fitur | Sim | Live | Visual dipertahankan | Logika bisnis | Sumber | Akses | Kesenjangan | Target | Acceptance |
|---|---|---|---|---|---|---|---|---|---|---|
| F-DSH-1 | KPI + filter | `Analytics.tsx`: periode 7/30/90 hari, komparasi, sentimen, kanal, wilayah/kategori/status † | `LiveDashboard.tsx`: KPI klik, rasio tindak lanjut/selesai, filter wilayah/kategori/tahap/hingga † | KPI strip yang dapat diklik, grafik Recharts | Denominator = baris terfilter; "wilayah terpantau" dari seluruh baris | Live `al_dashboard` + `al_list` | Semua | Komparasi periode dan sentimen Sim-only; sentimen tidak ada di skema | Satu dashboard Live; komparasi menjadi kemampuan tersendiri jika data memadai | KPI = jumlah daftar dengan filter identik |
| F-DSH-2 | Peta Geo Intelligence | `GeoIntelligenceMap` dipakai Analytics † | Dipakai `LiveDashboard`/`LiveNeeds` † | Peta 3D, panel 4-tab, kolom 3D, "mesin waktu" | Wilayah → koordinat referensi lokal; agregat, bukan lokasi individu | Baris publik + `indonesia-geo.json` (lokal) | Semua | "Mesin waktu" memakai tahap sekarang, bukan tahap historis | Satu komponen; label diperjelas | Wilayah tanpa koordinat dihitung dan ditandai |
| F-DSH-3 | Analisis kebutuhan, jejaring topik, heatmap | `Analytics` mode needs, `NeedsViews`, `TopicNetwork` † | `LiveNeeds.tsx`: peringkat kategori, heatmap kategori×wilayah † | Jejaring, heatmap | Persentase dari baris terfilter; kategori ≠ kebutuhan | Live baris publik | Semua | Definisi persen berbeda antar dua selector | Satu selector, satu definisi | Persen sama untuk filter sama |
| F-DSH-4 | Pencarian cepat (Ctrl+K) | Pencarian global Shell † | Command palette: halaman + `PublicSearch` (aspirasi/program/artikel) | Overlay palet | Hanya halaman yang boleh diakses peran | Live | Semua | Sim dan Live berbeda | Satu palet | Hasil mengikuti peran |

## 3. Informasi publik

| ID | Fitur | Sim | Live | Visual | Logika | Sumber | Akses | Kesenjangan | Target | Acceptance |
|---|---|---|---|---|---|---|---|---|---|---|
| F-PRG-1 | Program pemerintah | `Programs.tsx`: program fiktif, relasi, bukti † | `LiveData` program: target/realisasi/satuan/periode † | Indikator, relasi aspirasi→program (Sim) | Indikator wajib lengkap; realisasi = dilaporkan administrator | Live `al_content('program')` | Semua baca | Relasi dan bukti Sim tidak punya skema Live | Satu detail program; relasi/bukti opsional bila sumber nyata ada | Program tanpa indikator lengkap tidak diterbitkan |
| F-PRG-2 | Penerbitan program | — | Editor Administrator `al_publish` | Form editor | Hanya Administrator | Live | A | — | Dipertahankan inline | Non-A ditolak server |
| F-INF-3 | Pembaca artikel + progres baca | `News.tsx`, `ReadingProgress.tsx` † | Daftar/detail artikel dari `al_content` † | Pembaca editorial | Artikel hanya tampil jika diterbitkan | Live `al_content('artikel')` | Semua baca; A tulis | Progres baca dan pembaca editorial belum ada di Live (†); sumber/tanggal artikel tidak ada di skema (D-4) | Pembaca + progres jadi komponen bersama | Progres baca tetap ada setelah migrasi |
| F-TRN-1 | Transparansi data | `Transparency` mode demo | `Transparency mode="live"` | Metodologi 7 langkah | Keterangan sesuai dataset tampil | Statis | Semua | Teks harus mengikuti lingkungan | Dipertahankan | Teks tidak menyebut sintetis di jalur Live |

## 4. Akun dan peran

| ID | Fitur | Sim | Live | Logika yang dipertahankan | Sumber | Akses | Kesenjangan | Target | Acceptance |
|---|---|---|---|---|---|---|---|---|---|
| F-ACC-1 | Masuk/daftar | `Auth.tsx` demo | `Login` (`signUp` dengan `emailRedirectTo=/terhubung/akun`, `signInWithPassword`) | Role dari server, bukan klien; warga tidak bisa memberi diri role lain | Supabase Auth | Semua | Callback email terikat `/terhubung/akun` | `/akun` + alias callback tetap | Daftar→konfirmasi email→masuk→keluar→masuk lagi berfungsi (sebelum tidak ada: UNKNOWN) |
| F-ACC-2 | Profil/alias | `Account.tsx` demo | `Profile` (`al_profile`, lanjut ke halaman sesuai role) | Alias 1–60 karakter; arahan lanjut per role (`nextRouteForRole`) | `al_profile` | Login | — | Dipertahankan | Setelah simpan profil pengguna pindah halaman |
| F-ACC-3 | Pemulihan akun (lupa/reset sandi) | `Auth.tsx` simulasi | **Tidak ada** | — | — | — | **Kesenjangan**: tidak ada `resetPasswordForEmail` | Backlog bernomor; tetap `/demo/*` | Alur Live diuji sebelum dipublikasikan |
| F-ACC-4 | Pengaturan | `Account(settings)` demo | **Tidak ada** | — | — | — | **Kesenjangan** | Backlog; tetap `/demo/pengaturan` | — |
| F-ACC-5 | Role switcher & panduan reviewer | `Reviewer.tsx`, `/preview-guide` | Tidak ada (benar) | Hanya simulasi UI | State React | — | Tidak boleh bocor ke Live | Hanya di `/demo` | Shell Live tidak menampilkan kontrol persona |
| F-ACC-6 | Sidebar/rail dan tema | Rail 228/64 px efektif, tema dari route | `compactOverride` sendiri | Rail dapat diringkas, tema analitik/editorial | Satu preferensi rail | — | Semua | Dua pemilik state (audit §7) | Satu shell | Lebar konsisten antar modul |

## 5. Beranda editorial

| ID | Fitur | Existing | Visual dipertahankan | Sumber data | Kesenjangan | Target | Acceptance |
|---|---|---|---|---|---|---|---|
| F-LND-1 | Hero Concept A, cerita pembuka, atlas nasional | `LivingAtlas.tsx` + `NationalMap.tsx` memakai fixture | Seluruh desain Concept A (**tidak boleh diubah di Phase 1**) | Fixture | Data Live belum dipakai | Phase 3: sumber Live atau keadaan kosong jujur | Angka dapat ditelusuri ke filter yang sama; kosong tampil jujur |
| F-LND-2 | Arsip laporan, artikel, program, kasus FactCheck | `Publication.tsx` + `research/catalog` | Bagian editorial | Fixture + katalog | Tautan menuju Shell Demo tanpa penanda; tidak ada penanda sintetis pada tautan | Label Demo + tautan `/demo/*` (Phase 2); sumber Live (Phase 3) | Pengguna tidak masuk Demo tanpa tahu |
| F-LND-3 | Jejaring kata, perjalanan teks | `WordGraph.tsx`, `Journey.tsx` (berbasis aturan) | Interaksi bagian | Baris input | Menaut ke `/kebutuhan?tampilan=jejaring` Demo | Label Demo atau Live | — |
| F-LND-4 | CTA: Kirim, Masuk, Dashboard | Menuju `/terhubung/baru`, `/terhubung/akun`, `/terhubung/dashboard` | Tombol CTA | — | Mencampur Live dan Demo dalam satu halaman | Satu lingkungan per halaman | Alur beranda → kirim → masuk → riwayat berakhir di Live |

## 6. Modul AI dan operasional (Demo)

| ID | Fitur | Existing | Label | Sumber | Kesenjangan | Target | Acceptance |
|---|---|---|---|---|---|---|---|
| F-AI-1 | AI FactCheck | `Factcheck.tsx`; kasus/bukti sintetis; ada di Sim dan `/terhubung/factcheck` | Demo — bukan verifikasi klaim | `research/catalog` | Tidak ada backend nyata | `/demo/factcheck` | Tidak ada klaim "terverifikasi" |
| F-AI-2 | AI Assistant | `Assistant.tsx` + `assistant-service.ts` (aturan lokal) | Demo | Aturan lokal | Tautan jawaban menuju `/aspirasi/baru` Demo dari `/terhubung/assistant` (audit P1) | `/demo/assistant`; resolver tautan sadar lingkungan | Tidak ada tautan lintas lingkungan diam-diam |
| F-AI-3 | AI Laboratory | `Lab.tsx`; di Sim role Mo/A; di Live tanpa guard menu (audit P2) | Demo | `operations/services.ts` | Kebijakan akses berbeda | `/demo/laboratorium` dengan guard sama | Perilaku guard konsisten |
| F-AI-4 | Social Listening | `Listening.tsx` (A) | Demo | Sintetis | Tanpa integrasi YouTube nyata | `/demo/social-listening` | — |
| F-AI-5 | Admin Center | `Admin.tsx`, log sesi (A) | Demo | Sintetis | Tidak ada padanan Live; penerbitan konten nyata ada di F-PRG-2 / F-INF-3 | `/demo/admin` | — |

## 7. Aset dan arsip

| ID | Aset | Tindakan | Syarat pensiun |
|---|---|---|---|
| F-ARC-1 | `/review/atlas/*` (Concept B, C, hub, `sebelumnya`) | Dipertahankan sebagai arsip review | Persetujuan pemilik |
| F-ARC-2 | `public/desain-warga.html` | Dipertahankan (prototipe mandiri) | Persetujuan + arsip |
| F-ARC-3 | `review/{living-atlas,redesign,v41}/index.html` | Dipertahankan | Persetujuan |
| F-ARC-4 | Cabang `?sumber=supabase` (tabel `aspirasi_uji`) | Pindah ke `/uji/aspirasi-uji` (Phase 2) | Keputusan harness uji |

## 8. Daftar kesenjangan paritas (ringkas)

| ID | Kesenjangan | Dampak jika dibiarkan | Keputusan |
|---|---|---|---|
| G-1 | Filter `periode`, `kanal`, `sentimen`, `jenis`, `urut` hanya di Sim; Live tidak punya padanan | Hilangnya kemampuan jelajah saat Sim dipensiunkan | Pemilik memutuskan apakah boleh tetap Sim-only (`/demo`) atau ditambah kolom/skema |
| G-2 | Komparasi periode dan sentimen hanya di Sim | idem | Sama |
| G-3 | Pemulihan sandi, pengaturan tidak ada Live | Pengguna tidak bisa pulih akun | Backlog |
| G-4 | Relasi program→aspirasi dan bukti program hanya Sim | Informasi program Live lebih tipis | Keputusan sumber nyata |
| G-5 | Pembaca editorial + progres baca belum terbukti di Live | Penurunan pengalaman baca | Satukan sebagai komponen bersama |
| G-6 | Sumber/tanggal publikasi artikel tidak ada di skema | Klaim "bersumber" tak dapat dijamin DB | D-4 |
| G-7 | Role Moderator tidak punya hak katalog (benar sesuai desain) | — | Tidak berubah tanpa keputusan |
| G-8 | Admin Center nyata (pengelolaan anggota/role) tidak ada; role ditetapkan manual lewat SQL/Dashboard Supabase | Pemilik harus mengatur role di luar aplikasi | Keputusan pemilik |

## 9. Cara menggunakan matriks ini pada fase berikut

1. Sebelum satu modul mengambil URL kanonis (route map §6), semua baris modul itu harus `Dipertahankan` atau `Digabung` dengan acceptance criteria lulus.
2. Baris yang berubah status memerlukan persetujuan pemilik dan pencatatan di `CHANGELOG.md`.
3. Baris bertanda `†` dibaca ulang dan diverifikasi sebelum fase penyatuan modul terkait.
