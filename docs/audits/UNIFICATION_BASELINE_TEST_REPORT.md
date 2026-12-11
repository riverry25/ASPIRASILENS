# Unification Baseline Test Report

11 Desember 2026 · revisi `682fd9b` · Phase 1. Kondisi aplikasi **sebelum** konsolidasi; tidak ada kode aplikasi yang diubah.

## 1. Lingkungan dan isolasi

- Semua perintah dijalankan dari `frontend-preview/` dengan `VITE_SUPABASE_URL=http://127.0.0.1:54321` dan kunci dummy berformat `sb_publishable_…` yang menimpa `.env.local`. Tidak ada kontak ke proyek Supabase nyata. `.env.local` tidak dibaca.
- Playwright dijalankan pada dev server **baru, port 5199, tanpa reuse** (konfigurasi sementara yang sudah dihapus). Alasan: proses lain sudah mendengarkan di port 5173 (PID 16836), yang akan dipakai ulang oleh `playwright.config.ts` bawaan. Putaran pertama (58 lulus) memakai server itu, jadi dianggap **tidak terisolasi**. Hanya putaran kedua (terisolasi) yang dilaporkan sebagai bukti.
- `tests/database.mjs` memakai PGlite di memori. `connected.spec.ts` memakai mock Playwright untuk Auth/RPC.
- Build ditulis ke direktori sementara di luar repo (bukan `dist/`).
- Git: sebelum dan sesudah hanya ada tambahan file dokumen baru. Tidak ada file source yang berubah.

## 2. Hasil

| Pemeriksaan | Perintah | Hasil | Catatan |
|---|---|---|---|
| Uji database (SQL) | `npm run test:database` | **PASS** | Migrasi, grant, identitas, publikasi, yurisdiksi, riwayat, katalog, agregat, pengulangan aman. Pada PGlite, bukan proyek Supabase nyata |
| Typecheck | `npm run typecheck` | **PASS** | exit 0 |
| Lint | `npm run lint` | **PASS** | exit 0 |
| Build | `vite build` (outDir sementara) | **PASS** | Peringatan ukuran chunk >500 kB (maplibre-gl 1,09 MB). `tsc --noEmit` ditempuh lewat typecheck |
| Playwright (seluruh `*.spec.ts`) | port 5199 terisolasi | **PASS** — 58 lulus, 0 gagal, 0 dilewati (2,4 mnt) | Mencakup living-atlas, review (320–1920 px), v4-accessibility, connected (dengan mock), dan spec modul |
| Tangkapan layar baseline | Chrome + build produksi, RPC/Auth dimock | **PASS** — 14 gambar, 0 galat konsol, 0 page error, 0 request ke host luar | Lihat §3 |
| Uji terhadap proyek Supabase nyata (Auth email, lintas akun, RLS terpasang) | — | **NOT RUN** | Di luar izin Phase 1; kebenaran penerapan SQL pada proyek Anda tetap UNKNOWN dari sisi repo |
| Deployment/host (deep link, rewrite) | — | **NOT RUN** | Tidak ada deployment diperiksa |
| Audit keamanan penuh | — | **NOT RUN** | |

Putaran pertama lintas langkah (percobaan build awal gagal karena kesalahan kutip path pada skrip saya, bukan cacat proyek; sudah diulang dengan benar).

## 3. Tangkapan layar baseline

Folder: `docs/audits/baseline-screenshots/` (1440×900; dua mobile 390×844). **Data pada halaman terhubung berasal dari mock sintetis**, bukan dari database; label "Data Publik Langsung" pada gambar tersebut muncul karena jalur Live aktif, bukan karena ada data nyata. Peran Instansi/Moderator berasal dari fixture `al_account`.

| Berkas | URL | Catatan |
|---|---|---|
| `01-beranda.png`, `13-beranda-mobile.png` | `/` | Concept A; angka 149 laporan publik dari fixture (berlabel simulasi) |
| `02-dashboard-demo.png` | `/dashboard` | Modul Demo |
| `03-aspirasi-demo.png` | `/aspirasi` | Modul Demo |
| `04-kebutuhan-demo.png` | `/kebutuhan` | Modul Demo |
| `05-instansi-demo-default-role.png`, `06-moderasi-demo-default-role.png` | `/instansi`, `/moderasi` | Peran default Pengunjung: halaman "Coba sebagai …" |
| `07-terhubung-dashboard-pengunjung.png`, `14-…-mobile.png` | `/terhubung/dashboard` | Dashboard Live, peta 3D |
| `08-terhubung-publik.png`, `09-terhubung-kebutuhan.png`, `10-terhubung-akun-login.png` | `/terhubung/*` | |
| `11-terhubung-instansi.png`, `12-terhubung-moderasi.png` | `/terhubung/instansi`, `/moderasi` | Login mock |

## 4. Temuan baseline

1. Dua shell terlihat berbeda secara visual (beranda hijau-krem, `/instansi` demo terang, `/terhubung/*` gelap untuk dashboard dan terang untuk modul lain), mengonfirmasi audit §7.
2. Antrean Instansi Live menampilkan item `Diselesaikan` (gambar 11) sesuai SQL:116–117. Dicatat sebagai keputusan D-8.
3. Beranda memuat label simulasi, tetapi CTA berbaur Demo dan Live (audit P1).
4. Dev server liar di port 5173 dapat membuat `playwright test` bawaan tidak terisolasi. Disarankan Phase 2 menambahkan opsi port/`reuseExistingServer` yang aman.
5. Bundle `maplibre-gl` 1,09 MB belum dipecah lebih lanjut (informasi, bukan cacat fungsional).

## 5. Batasan

Hasil menyatakan kondisi repo dan mock, bukan kesehatan proyek Supabase Anda, hak/RLS yang terpasang, atau data produksi.
