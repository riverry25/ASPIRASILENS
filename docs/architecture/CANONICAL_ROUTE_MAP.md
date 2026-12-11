# Canonical Route Map — ASPIRASILENS

Status: **KONTRAK USULAN, menunggu persetujuan pemilik** · Phase 1 · 11 Desember 2026 · basis revisi `682fd9b`.

Dokumen ini hanya mendefinisikan kontrak. **Tidak ada routing yang diubah pada Phase 1.** Kolom "Perilaku sekarang" dibaca dari `frontend-preview/src/App.tsx`, `navigation.ts`, `connected/Connected.tsx` dan `landing-lab/*` (pembacaan statis, lihat bukti di `docs/audits/APPLICATION_UNIFICATION_AUDIT.md` §2). Induk kontrak: [APPLICATION_UNIFICATION_CONTRACT.md](APPLICATION_UNIFICATION_CONTRACT.md).

Singkatan: **Live** = jalur Supabase (RPC `al_*`, Auth). **Demo** = fixture/state memori di browser. **Uji** = harness pengujian. "Hak akses UI" adalah panduan tampilan; **otoritas keamanan tetap fungsi SQL `al_*`** (`frontend-preview/supabase/001_integrasi.sql`), bukan guard React.

## 1. Aturan kontrak

1. **Satu URL, satu modul, satu sumber data.** Setiap URL kanonis dilayani oleh tepat satu implementasi. Modul Live adalah pemilik URL kanonis fungsi produk.
2. **Namespace lingkungan eksplisit.** Semua tampilan berbasis fixture hidup di `/demo/*`. Pengujian hidup di `/uji/*` dan tidak tampil di navigasi produksi. `/terhubung/*` dipertahankan sebagai alias kompatibilitas.
3. **Tidak ada fallback diam-diam.** Jika RPC gagal, URL kanonis menampilkan status gagal/kosong yang jujur, tidak pernah fixture (lihat `DATA_OWNERSHIP_CONTRACT.md` §5).
4. **Pergantian kepemilikan URL bersyarat.** `/dashboard`, `/aspirasi`, dan beberapa URL kanonis lain **saat ini dimiliki modul Demo**. URL tersebut baru berpindah ke modul Live setelah gerbang di §6 lulus per modul dan pemilik menyetujui. Sampai saat itu perilaku sekarang tetap berlaku.
5. **Pemisahan ID.** ID sintetis berformat `ASP-<angka>` (`community/data.ts:168`) tidak pernah dikirim ke RPC. ID Live adalah UUID. Resolver ID: UUID → Live; selain itu → Demo (§5).
6. **Normalisasi huruf kecil dan trailing slash** (`App.tsx:12–56`) dipertahankan, dengan `search` dan `hash` terbawa.
7. **Tautan lama tidak boleh patah.** Alias tidak dihapus tanpa keputusan pemilik; email callback Supabase (`emailRedirectTo = origin + /terhubung/akun`, `connected/LiveForms.tsx:52`) harus tetap valid.

## 2. Route kanonis produk (target)

"Aktif sebagai kanonis" menunjukkan fase paling awal URL boleh berpindah ke modul Live. Itu bukan jadwal komitmen; fase mengikuti persetujuan pemilik.

| URL kanonis | Fungsi | Hak akses UI (otoritas: SQL) | Sumber data | Implementasi Live sekarang | Implementasi Demo sekarang | Aktif sebagai kanonis |
|---|---|---|---|---|---|---|
| `/` | Beranda editorial Concept A | Semua | **Target:** Live read model publik (`al_dashboard`, `al_list('publik')`, `al_content`); editorial berlabel | Tidak ada; beranda saat ini membaca fixture | `landing-lab/LivingAtlas.tsx` (`home`) | Tetap `/`. Sumber data berpindah di Phase 3 |
| `/dashboard` | Dashboard nasional | Semua | Live: `al_dashboard` + `al_list('publik')` | `/terhubung/dashboard` (`LiveDashboard.tsx`) | `/dashboard` (`community/Analytics.tsx`) | Phase 4a |
| `/aspirasi` | Daftar/detail aspirasi publik | Semua | Live: `al_list('publik')` | `/terhubung/publik` (`LiveData.tsx`) | `/aspirasi` (`community/Explore.tsx`) | Phase 4a |
| `/aspirasi/baru` | Kirim aspirasi | Masyarakat (login) | Live: `al_submit` | `/terhubung/baru` (`LiveForms.tsx` Submission) | `/aspirasi/baru` (`community/Submit.tsx`) | Phase 4b |
| `/aspirasi/saya` | Riwayat milik pemilik | Masyarakat | Live: `al_list('saya')` | `/terhubung/saya` | `/aspirasi/saya` (Explore, owner lokal) | Phase 4b |
| `/notifikasi` | Pembaruan aspirasi milik akun | Masyarakat | Live: `al_notifications` | `/terhubung/notifikasi` | Tidak ada | Phase 4b |
| `/kebutuhan` | Analisis kebutuhan | Semua | Live: baris publik terfilter | `/terhubung/kebutuhan` (`LiveNeeds.tsx`) | `/kebutuhan` (Analytics mode needs) | Phase 4a |
| `/program` | Program pemerintah + indikator | Semua baca; Administrator menulis | Live: `al_content('program')`; tulis `al_publish` | `/terhubung/program` | `/program` (`research/Programs.tsx`, program fiktif) | Phase 4b |
| `/informasi` | Artikel/informasi publik | Semua baca; Administrator menulis | Live: `al_content('artikel')`; tulis `al_publish` | `/terhubung/artikel` | `/informasi` (`research/News.tsx`) | Phase 4b |
| `/transparansi` | Asal data, metode, batas tafsir | Semua | Metadata statis + keterangan sesuai modul | `/terhubung/transparansi` (`Transparency mode="live"`) | `/transparansi` | Phase 4b |
| `/akun` | Masuk, daftar, profil (alias tampilan) | Semua (login) | Supabase Auth + `al_account`, `al_profile` | `/terhubung/akun` | `/login`, `/registrasi`, `/profil` (demo) | Phase 4b |
| `/instansi` | Antrean tanggapan wilayah | Instansi | Live: `al_list('instansi')`, `al_action` | `/terhubung/instansi` | `/instansi` (`Workqueue.tsx`) | Phase 4b |
| `/moderasi` | Antrean publikasi | Moderator, Administrator | Live: `al_list('moderasi')`, `al_action` | `/terhubung/moderasi` | `/moderasi` (Workqueue) | Phase 4b |

Catatan peran: **Moderator tetap role nyata** (`al_core.members.role_name`); tidak dihapus atau diubah (keputusan pemilik, kontrak §1).

## 3. Modul AI dan modul belum siap

Kesiapan dinilai dari ketersediaan sumber nyata, bukan dari tampilan. Tidak ada modul AI yang memiliki backend, model, atau sumber nyata saat ini (sesuai batas tahap dalam brief proyek).

| Modul | Penempatan kontrak | Alasan | Label wajib | Perilaku sekarang |
|---|---|---|---|---|
| AI FactCheck | `/demo/factcheck` | Kasus/bukti sintetis dari `research/catalog`; tidak ada pemeriksaan fakta nyata | "Demo — simulasi, bukan verifikasi klaim" | `/factcheck`; juga dipasang di `/terhubung/factcheck` dengan tag Demo |
| AI Assistant | `/demo/assistant` | Jawaban aturan lokal (`assistant-service.ts`), bukan LLM; tautan jawabannya menuju URL demo (P1 audit) | "Demo" | `/assistant`; `/terhubung/assistant` |
| AI Laboratory | `/demo/laboratorium` | Pipeline/evaluasi sintetis; model belum dilatih | "Demo" | `/laboratorium` (Moderator/Admin); `/terhubung/laboratorium` tanpa guard menu (P2 audit) |
| Social Listening | `/demo/social-listening` | Sumber/komentar contoh; tidak ada integrasi YouTube nyata | "Demo" | `/social-listening` (Admin) |
| Admin Center | `/demo/admin` untuk entitas contoh. Penerbitan konten nyata tetap lewat editor Administrator di `/program` dan `/informasi` | Tidak ada route Live setara Admin Center | "Demo" pada versi contoh | `/admin` (Admin) |
| Pengaturan | `/demo/pengaturan`; `/pengaturan` kanonis **belum dipublikasikan** | Tidak ada pengaturan server | "Demo" | `/pengaturan` |
| Pemulihan akun | `/demo/lupa-sandi`, `/demo/reset-sandi`. Alur Live **belum ada** (tidak ada `resetPasswordForEmail` di source) | Kesenjangan paritas (G-ACC-3) | "Demo" | `/lupa-sandi`, `/reset-sandi` |
| Panduan review | `/demo/panduan` | Alat reviewer | — | `/preview-guide` |

Selama modul di atas tidak punya sumber nyata, navigasi utama menaruhnya di bagian "Demo AI" berlabel (pola yang sudah dipakai `Connected.tsx:144–167`). Kenaikan status dari Demo ke Live memerlukan keputusan pemilik per modul.

## 4. Disposisi setiap route yang ada (inventaris penuh)

Seluruh baris berasal dari `docs/audits/APPLICATION_UNIFICATION_AUDIT.md` §2 dan diverifikasi terhadap `App.tsx`, `navigation.ts`, `Connected.tsx`. "Alias" = tidak ada redirect hingga fase penerapan; setelah itu 302/replace dengan `search` + `hash` terbawa.

### 4.1 Beranda dan review

| URL sekarang | Perilaku sekarang | Disposisi kontrak |
|---|---|---|
| `/` | `LivingAtlas home` (Concept A) | **Dipertahankan** (kanonis) |
| `/review/atlas`, `/review/atlas/a|b|c`, `/review/atlas/:concept` | Hub konsep dan edisi alternatif | Dipertahankan sebagai arsip review; tidak ditautkan dari navigasi produksi |
| `/review/atlas/sebelumnya` | Landing lama (`landing/Landing.tsx`) | Arsip; pensiun hanya dengan persetujuan |
| `/desain-warga.html` | Prototipe HTML mandiri dengan login contoh (`public/desain-warga.html`) | Arsip demo; tidak ditautkan; pensiun dengan persetujuan |
| `/review/living-atlas/index.html`, `redesign/`, `v41/` | Dokumen review statis (bergantung host) | Arsip; di luar router |

### 4.2 Modul Demo (Shell lokal)

| URL sekarang | Tujuan setelah swap | Catatan |
|---|---|---|
| `/dashboard` | Kanonis `/dashboard` (Live). Demo → `/demo/dashboard` | Swap Phase 4a |
| `/aspirasi` | Kanonis `/aspirasi` (Live). Demo → `/demo/aspirasi` | Swap Phase 4a |
| `/aspirasi?sumber=supabase` | `/uji/aspirasi-uji` | Cabang tabel `aspirasi_uji`; harness uji saja (Phase 2) |
| `/aspirasi/baru` | Kanonis `/aspirasi/baru` (Live). Demo → `/demo/aspirasi/baru` | |
| `/aspirasi/saya` | Kanonis `/aspirasi/saya` (Live). Demo → `/demo/aspirasi/saya` | |
| `/kebutuhan` | Kanonis `/kebutuhan` (Live). Demo → `/demo/kebutuhan` | `?tampilan=` tetap |
| `/instansi` | Kanonis `/instansi` (Live). Demo → `/demo/instansi` | |
| `/moderasi` | Kanonis `/moderasi` (Live). Demo → `/demo/moderasi` | |
| `/program` | Kanonis `/program` (Live). Demo → `/demo/program` | Program fiktif tetap di demo |
| `/informasi` | Kanonis `/informasi` (Live). Demo → `/demo/informasi` | Pembaca + progres baca dipertahankan (F-INF-3) |
| `/transparansi` | Kanonis `/transparansi`. Demo → `/demo/transparansi` | |
| `/factcheck` | `/demo/factcheck` | §3 |
| `/assistant` | `/demo/assistant` | §3 |
| `/laboratorium` | `/demo/laboratorium` | §3 |
| `/social-listening` | `/demo/social-listening` | §3 |
| `/admin` | `/demo/admin` | §3 |
| `/profil` | `/akun` (Live) dan `/demo/profil` | |
| `/pengaturan` | `/demo/pengaturan` | §3 |
| `/preview-guide` | `/demo/panduan` | |
| `/login` | `/akun` | Live: satu halaman masuk/daftar. Demo → `/demo/login` |
| `/registrasi` | `/akun` | Demo → `/demo/registrasi` |
| `/lupa-sandi`, `/reset-sandi` | `/demo/lupa-sandi`, `/demo/reset-sandi` | §3 |
| `/*` (tak dikenal) | Halaman "tidak ditemukan" khusus | Dipisahkan dari "akses ditolak" (P2 audit) |

### 4.3 Jalur terhubung (alias kompatibilitas permanen)

| URL sekarang | Alias ke | Catatan |
|---|---|---|
| `/terhubung`, `/terhubung/dashboard` | `/dashboard` | Setelah swap |
| `/terhubung/publik` | `/aspirasi` | |
| `/terhubung/baru` | `/aspirasi/baru` | Tujuan CTA kirim beranda |
| `/terhubung/saya` | `/aspirasi/saya` | |
| `/terhubung/notifikasi` | `/notifikasi` | |
| `/terhubung/kebutuhan` | `/kebutuhan` | |
| `/terhubung/program` | `/program` | |
| `/terhubung/artikel` | `/informasi` | |
| `/terhubung/transparansi` | `/transparansi` | |
| `/terhubung/moderasi` | `/moderasi` | |
| `/terhubung/instansi` | `/instansi` | |
| `/terhubung/akun` | `/akun` | **Wajib tetap valid**: URL callback email Supabase |
| `/terhubung/factcheck|assistant|laboratorium` | `/demo/factcheck|assistant|laboratorium` | |
| `/terhubung/*` (tak dikenal) | Halaman "tidak ditemukan" | Sekarang tampil sebagai pesan peran khusus (`Connected.tsx:345–365`) |

Sampai swap, `/terhubung/*` **tetap menjadi implementasi** (bukan alias). Perilaku sekarang tidak berubah.

## 5. Resolver ID dan query parameter

| Parameter | Dipakai di | Aturan kontrak |
|---|---|---|
| `id` | aspirasi, program, informasi | UUID → Live. `ASP-<angka>` atau ID katalog fixture → Demo (`/demo/...`). Tidak pernah dicoba ke RPC |
| `wilayah`, `kategori`, `tahap` | dashboard, aspirasi, kebutuhan Live | Sinkron URL; nilai tak dikenal diabaikan dengan keadaan filter terlihat |
| `hingga` | Analytics, Explore, LiveDashboard, LiveData | Batas tanggal masuk (`created_at`), bukan tahap historis (lihat DATA_OWNERSHIP §4) |
| `tampilan`, `vista` | kebutuhan, aspirasi | State tampilan saja; bukan route anak |
| `periode`, `kanal`, `status`, `sentimen`, `jenis`, `q`, `urut` | Modul Demo (Analytics/Explore) | Hanya di `/demo/*` sampai ada padanan Live (kesenjangan, lihat FEATURE_PARITY_MATRIX) |
| `contoh` | FactCheck | `/demo/factcheck?contoh=` |
| `sumber=supabase` | Explore | Pindah ke `/uji/aspirasi-uji`; tidak menjadi parameter produksi |

Alias wajib meneruskan `search` dan `hash`.

## 6. Gerbang pergantian kepemilikan URL (per modul)

Modul hanya boleh mengambil URL kanonis jika **semua** terpenuhi:

1. Salinan Demo modul sudah tersedia di `/demo/<modul>` dan tautan internal diperbarui.
2. Semua baris `FEATURE_PARITY_MATRIX.md` modul itu berstatus paritas terbukti atau keputusan pemilik menyatakan boleh hilang.
3. Uji rute lulus untuk pengunjung dan tiap role (F5, back/forward, huruf besar, trailing slash, query/hash, UUID vs `ASP-`).
4. Uji data lulus (`DATA_OWNERSHIP_CONTRACT.md` §7).
5. Persetujuan tertulis pemilik. Rollback tersedia (resolver kembali ke implementasi lama).

## 7. Keputusan terbuka untuk pemilik

| ID | Pertanyaan | Rekomendasi |
|---|---|---|
| R-1 | Awalan namespace demo: `/demo` | Setuju |
| R-2 | Harness uji: `/uji` aktif hanya di development atau flag build | Aktif hanya jika `import.meta.env.DEV` atau `VITE_ENABLE_TEST_HARNESS=true` |
| R-3 | Tempat editor Administrator (program/artikel): inline di `/program` & `/informasi`, atau halaman `/admin/konten` | Inline (perilaku sekarang) sampai ada kebutuhan lebih |
| R-4 | `/login` dan `/registrasi` menjadi alias `/akun` | Setuju; membutuhkan parameter mode yang belum ada |
| R-5 | Pengaturan dan pemulihan kata sandi Live | Jadikan item backlog bernomor; tidak dipublikasikan sampai ada implementasi |
| R-6 | Redirect 301 vs 302 untuk alias | 302 selama masa transisi, 301 setelah stabil |
