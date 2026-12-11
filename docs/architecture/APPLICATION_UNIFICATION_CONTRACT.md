# Application Unification Contract — ASPIRASILENS

Status: **KONTRAK USULAN, menunggu persetujuan pemilik** · **Phase 1 — Architecture Contract & Baseline** · 11 Desember 2026 · basis revisi `682fd9b`.

Dokumen ini menindaklanjuti `docs/audits/APPLICATION_UNIFICATION_AUDIT.md` dan instruksi pemilik "UNIFICATION PHASE 1". Isinya **kontrak dan rencana**, bukan implementasi. Pada Phase 1 tidak ada routing, source code aplikasi, landing page, SQL, Supabase, RLS, auth, atau dokumentasi existing yang diubah. Tidak ada commit, push, atau deployment.

Dokumen pendamping:

| Dokumen | Isi |
|---|---|
| [CANONICAL_ROUTE_MAP.md](CANONICAL_ROUTE_MAP.md) | URL kanonis, disposisi tiap route lama, alias, parameter, redirect |
| [FEATURE_PARITY_MATRIX.md](FEATURE_PARITY_MATRIX.md) | Inventaris kemampuan Sim dan Live, kesenjangan, acceptance criteria |
| [DATA_OWNERSHIP_CONTRACT.md](DATA_OWNERSHIP_CONTRACT.md) | Sumber berwenang per modul, definisi angka, larangan, cache |
| [../audits/UNIFICATION_BASELINE_TEST_REPORT.md](../audits/UNIFICATION_BASELINE_TEST_REPORT.md) | Hasil uji baseline jujur (PASS/FAIL/NOT RUN) + tangkapan layar |

## 1. Keputusan arsitektur (dari pemilik)

| # | Prinsip | Konsekuensi kontrak |
|---|---|---|
| 1 | Pertahankan landing page **Concept A** | Desain `/` tidak diubah. Hanya sumber data/tautan yang kelak dipindahkan (Phase 2–3) |
| 2 | Jalur terhubung Supabase = fondasi fungsional | Modul Live memiliki URL kanonis fungsi produk |
| 3 | Pakai keunggulan desain/fitur modul simulasi **tanpa** memindahkan data sintetis ke DB utama | Komponen presentasi dibagi; fixture tetap di domain Demo |
| 4 | Satu modul utama per fungsi | Dua implementasi (Sim/Live) digabung bertahap per modul |
| 5 | Demo, testing, review terisolasi | Namespace `/demo/*`, harness `/uji/*`, arsip `/review/*` |
| 6 | Seluruh fitur existing dipertahankan sampai paritas terbukti | FEATURE_PARITY_MATRIX; tidak ada "dihapus" tanpa keputusan pemilik |
| 7 | Pertahankan otorisasi server, auth, RPC, histori, integritas data | `001_integrasi.sql` tidak diubah; guard UI bukan batas keamanan |
| 8 | Role **Moderator** tidak dihapus/diubah | Tetap role nyata di `al_core.members`; hak katalog tetap hanya Administrator |
| 9 | Tidak mengubah desain visual halaman pada tahap ini | Phase 1 hanya dokumen |

## 2. Model lingkungan

```mermaid
flowchart LR
  U[Pengguna] --> A[Aplikasi kanonis<br/>/ /dashboard /aspirasi ...]
  U --> D[Demo<br/>/demo/*]
  A --> RPC[RPC al_* + Supabase Auth]
  RPC --> Core[(al_core)]
  D --> Fix[Fixture memori browser]
  T[Harness uji<br/>/uji/*, runner tes] --> Sbx[(aspirasi_uji, PGlite, mock Playwright)]
  A -.->|tidak pernah| Fix
  D -.->|tidak pernah| Core
```

| Lingkungan | Pemilik identitas | Sumber data | Terlihat di navigasi produksi |
|---|---|---|---|
| Kanonis (Live) | Supabase Auth + `al_account` | `al_core` lewat RPC | Ya |
| Demo | Persona React (`state.tsx`) | Fixture memori | Hanya lewat bagian "Demo" berlabel |
| Uji | Akun sintetis | `aspirasi_uji`, PGlite, mock | Tidak (hanya dev/flag) |
| Arsip review | — | Statis/fixture | Tidak |

Satu halaman menggunakan **satu** lingkungan. Perpindahan lingkungan harus eksplisit dan berlabel (mis. tombol "Buka versi demo"), bukan tautan campuran dalam satu alur.

## 3. Larangan mengikat (semua fase)

- Jangan mencampurkan `aspirasi_uji` dengan data utama.
- Jangan memasukkan fixture demo ke database aplikasi.
- Jangan memakai data sintetis sebagai fallback diam-diam saat Supabase gagal.
- Jangan membagikan cache data privat antaridentitas.
- Jangan menampilkan fitur simulasi (FactCheck, Assistant, Lab, Listening, Admin Center contoh) sebagai fitur produksi yang berfungsi.
- Jangan memindahkan role dari browser ke server (role demo ≠ role server).
- Jangan menghapus route `/terhubung/*` atau callback email sebelum keputusan khusus.
- Jangan membuat perubahan SQL/RLS/auth tanpa persetujuan terpisah.

## 4. Tahapan (rangka)

| Fase | Isi | Status |
|---|---|---|
| **1** | Kontrak, paritas, kepemilikan data, baseline | **Selesai — menunggu persetujuan Anda** |
| 2 | Isolasi lingkungan (usulan rinci §5) | Belum dimulai |
| 3 | Satukan pembacaan publik (beranda, daftar, peta, statistik dari satu read model) | Belum dimulai |
| 4a | Satukan shell + modul: aspirasi publik, kebutuhan, dashboard | Belum dimulai |
| 4b | Akun, kirim/saya/notifikasi, antrean instansi/moderasi, konten, transparansi | Belum dimulai |
| 5 | Alihkan alias, tinjau penghentian implementasi lama (butuh persetujuan) | Belum dimulai |

Setiap fase berhenti untuk persetujuan pemilik sebelum fase berikutnya.

## 5. Usulan implementasi Phase 2 — Environment Isolation

**Tujuan:** memisahkan jalur Demo dan Uji dari jalur produk **tanpa mengubah desain visual** dan tanpa memindahkan kepemilikan URL kanonis. Perubahan bersifat aditif; URL lama tetap berfungsi.

### 5.1 Perubahan yang diusulkan

| # | Perubahan | Alasan (temuan audit) |
|---|---|---|
| P2-1 | Tambah namespace `/demo/*` yang memasang Shell lokal yang sama. **Route lokal lama (`/dashboard`, `/aspirasi`, …) tetap melayani Demo, tanpa redirect** pada fase ini | Menyediakan alamat demo tetap sebelum swap Phase 4 |
| P2-2 | Buat satu modul registri route (`src/config/routes.ts`, baru) berisi daftar route per lingkungan dan fungsi `routeFor(target, environment)`; `navigation.ts` dan `Connected.tsx` membacanya | Menghapus dua kamus navigasi (P3 audit) |
| P2-3 | Tautan di beranda Concept A ke item fixture (cerita/arsip/artikel/program/kasus) diarahkan ke `/demo/...` **dan diberi penanda "Demo/Simulasi"**. Tautan CTA kirim/masuk/dashboard tetap ke jalur Live | Alur beranda→detail tidak lagi diam-diam berpindah lingkungan (P1 audit) |
| P2-4 | Pindahkan cabang `?sumber=supabase` ke `/uji/aspirasi-uji`, aktif hanya jika `import.meta.env.DEV` atau `VITE_ENABLE_TEST_HARNESS === 'true'`. Query lama `?sumber=supabase` diarahkan ke halaman ini bila aktif; bila tidak aktif → halaman Demo biasa | Mengisolasi `aspirasi_uji` |
| P2-5 | Injeksi resolver tautan pada Assistant: di `/terhubung/assistant` tautan jawaban dipetakan ke padanan `/terhubung/*` atau dinonaktifkan dengan keterangan Demo | P1 audit: Assistant mengarah ke `/aspirasi/baru` Demo |
| P2-6 | Pisahkan halaman "tidak ditemukan" dari "akses peran terbatas" di `Connected.tsx` (cabang `!active` vs role gate) | P2 audit |
| P2-7 | Samakan guard menu AI Laboratory antara Shell lokal dan `/terhubung` (kebijakan: ikut Sim, Moderator/Administrator) **atau** dokumentasikan perbedaan sebagai keputusan pemilik | P2 audit |
| P2-8 | Aturan ESLint `no-restricted-imports`: modul `src/connected/**` tidak boleh mengimpor `community/data`, `research/catalog`, `operations/services`, `state` kecuali daftar allow untuk modul Demo berlabel (Factcheck, Assistant, Lab, Transparency) | Mencegah fixture bocor ke jalur Live |
| P2-9 | Uji kontrak baru (lihat §5.4) | Bukti isolasi |

Di luar cakupan Phase 2: perubahan SQL/RLS/auth, perubahan desain, pemindahan beranda ke data Live (Phase 3), swap URL kanonis (Phase 4), penghapusan alias.

### 5.2 File yang kemungkinan terdampak

| File | Perubahan |
|---|---|
| `frontend-preview/src/App.tsx` | Tambah `/demo/*` dan `/uji/*`; pertahankan route lama |
| `frontend-preview/src/config/routes.ts` (baru) | Registri route + `routeFor` |
| `frontend-preview/src/navigation.ts` | Baca dari registri; prefix demo untuk tautan internal Shell lokal |
| `frontend-preview/src/Shell.tsx`, `Reviewer.tsx` | Penanda "Demo" + tautan keluar ke Live; prefix `/demo` untuk link |
| `frontend-preview/src/connected/Connected.tsx` | Baca registri; halaman tidak ditemukan; resolver Assistant; guard Lab |
| `frontend-preview/src/landing-lab/{LivingAtlas,Publication,WordGraph}.tsx` | **Hanya target `to=` dan label penanda** (tanpa perubahan visual selain penanda) |
| `frontend-preview/src/community/{Explore,PublicDatabase}.tsx` | Cabang uji dipindah ke `/uji` |
| `frontend-preview/src/research/Assistant.tsx`, `assistant-service.ts` | Terima resolver tautan |
| `frontend-preview/eslint.config.js` | Aturan impor terlarang |
| `frontend-preview/tests/*.spec.ts`, `src/**/*.spec.ts` | Tambah spesifikasi; sesuaikan hanya jika route yang diuji bergeser |
| `docs/decisions/ADR-002-lingkungan.md` (baru) | Catatan keputusan |

Tidak menyentuh: `supabase/001_integrasi.sql`, `.env*`, aplikasi Python/Streamlit/SQLite.

### 5.3 Risiko

| Risiko | Tingkat | Mitigasi |
|---|---|---|
| Test existing bergantung pada URL lama (`/dashboard`, `link 'Buka Mode Demo (Simulasi)'`, `getByRole('heading','1 aspirasi publik')`) | Sedang | Route lama dipertahankan; tambah, jangan ganti; jalankan seluruh suite sebelum/sesudah |
| Tautan landing yang dialihkan mengubah perilaku yang sudah disetujui | Sedang | Hanya target tautan item fixture; CTA utama tidak berubah; persetujuan visual pemilik atas penanda "Demo" |
| `emailRedirectTo` ke `/terhubung/akun` | Tinggi bila rusak | Route tidak disentuh; ditambah tes |
| Aturan ESLint menolak impor yang sah | Rendah | Allow-list eksplisit; perbaiki bertahap |
| `/uji` terbuka di produksi | Sedang | Hanya aktif bila DEV/flag; tes build produksi memastikan route tidak ada |
| Perbedaan guard Lab dianggap perubahan kebijakan akses | Rendah | Keputusan pemilik P2-7 sebelum ubah |

### 5.4 Acceptance criteria dan pengujian

| ID | Kriteria | Cara uji |
|---|---|---|
| A-1 | Semua URL pada route map §4 tetap membuka halaman yang sama seperti baseline (tanpa redirect baru) | Spec rute: daftar URL × (anon + tiap role mock), bandingkan heading/landmark dengan baseline |
| A-2 | `/demo/*` melayani seluruh modul Demo dan menampilkan penanda Demo; tidak ada panggilan jaringan ke Supabase dari `/demo/*` | Playwright: `page.on('request')`; assert nol request ke host Supabase |
| A-3 | Jalur Live tidak mengimpor fixture (kecuali modul Demo berlabel) | `eslint` lulus; uji statis tambahan |
| A-4 | Saat RPC gagal, halaman Live menampilkan galat dan **tidak** menampilkan data fixture | Playwright dengan mock 503 |
| A-5 | `/uji/aspirasi-uji` tidak tersedia pada build produksi tanpa flag; ada pada dev | Uji build + dev |
| A-6 | Alur beranda → kirim → masuk → formulir → riwayat berakhir seluruhnya di Live | Playwright dengan mock Auth+RPC (pola `connected.spec.ts`) |
| A-7 | Tautan Assistant dari `/terhubung/assistant` tidak membuka halaman Demo tanpa penanda | Playwright |
| A-8 | Identitas: logout/ganti akun tidak menampilkan data akun sebelumnya | Playwright dengan dua sesi mock |
| A-9 | `typecheck`, `lint`, `build`, `test:database`, seluruh Playwright existing lulus | Bandingkan dengan baseline |

Seluruh uji memakai mock/DB sementara; **tidak ada pengujian yang menulis ke Supabase nyata.**

### 5.5 Rollback

1. Seluruh perubahan Phase 2 berada dalam satu rangkaian commit di cabang terpisah; rollback = `git revert` rangkaian tersebut (tanpa `reset`/`clean`).
2. Tidak ada migrasi data atau skema, sehingga tidak ada pemulihan data.
3. Karena route lama dipertahankan, pengguna dengan tautan tersimpan tidak terdampak oleh rollback.
4. `/uji` dan `/demo` dapat dimatikan cepat lewat flag build tanpa menyentuh jalur Live.

## 6. Keputusan terbuka untuk pemilik

| ID | Pertanyaan | Rekomendasi | Dampak bila ditunda |
|---|---|---|---|
| D-1 | Setujui awalan `/demo` dan `/uji`? | Ya | Phase 2 tidak bisa mulai |
| D-2 | Boleh memberi penanda "Demo" pada tautan item fixture di beranda (tanpa mengubah desain)? | Ya | Beranda tetap memandu pengguna ke Demo tanpa tanda |
| D-3 | Wilayah berupa teks bebas ("Bandung"/"bandung"/"Kota Bandung") memengaruhi kewenangan Instansi. Normalisasi? | Daftar wilayah baku — butuh SQL, fase terpisah | Risiko kiriman tidak sampai ke Instansi |
| D-4 | Artikel butuh sumber dan tanggal publikasi, skema belum menyimpannya | Tambah kolom (SQL, fase terpisah) atau wajib di badan teks | Klaim "bersumber" tak dijamin |
| D-5 | Zona waktu penentu batas hari filter | WIB (Asia/Jakarta) eksplisit | Selisih hitung dekat tengah malam |
| D-6 | Bukti/konfirmasi untuk status "Diselesaikan" | Tambah catatan bukti — rancangan terpisah | Tampilan tak membedakan klaim petugas vs hasil terkonfirmasi |
| D-7 | Kebijakan cache respons publik (per identitas vs normalisasi event) | Cache per identitas | Risiko salin DTO beda-identitas bila cache bersama ditambah |
| D-8 | Item `Diselesaikan` di antrean instansi: sembunyikan/pisahkan? | Pisahkan jadi tab "Selesai" | Antrean instansi memuat item selesai |
| D-9 | Penempatan editor Administrator (inline vs `/admin/konten`) | Inline | — |
| D-10 | Pensiun `/review/*`, `desain-warga.html`, landing lama | Pertahankan sampai Phase 5 | — |
| D-11 | Pengaturan + pemulihan sandi Live | Backlog bernomor | Pengguna tidak dapat memulihkan akun |

## 7. Tingkat kepastian

- **Terverifikasi (STATIC FOUND):** isi source dan SQL yang dikutip (nomor baris pada dokumen-dokumen ini); hasil perintah uji pada baseline report.
- **Dilaporkan/diwariskan dari audit:** baris bertanda `†` pada FEATURE_PARITY_MATRIX belum dibaca ulang.
- **Tidak diketahui (UNKNOWN):** SQL/RLS/hak yang terpasang di proyek Supabase tujuan, data dan role aktual di sana, konfigurasi email dan URL callback, host/deployment yang dipakai pengguna, perilaku host pada deep link statis. Tidak ada klaim verifikasi runtime atau sertifikasi keamanan produksi.

## 8. Permintaan persetujuan

Mohon konfirmasi: (a) kontrak §1–§3, (b) keputusan D-1 dan D-2 agar Phase 2 dapat dimulai, (c) apakah Phase 2 mengikuti rancangan §5 atau perlu perubahan. **Phase 2 tidak akan dimulai otomatis.**
