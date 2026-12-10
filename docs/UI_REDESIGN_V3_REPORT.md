# Laporan Redesign UI/UX AspirasiLens V3

**Tanggal:** 10 Desember 2026  
**Ruang Lingkup:** `frontend-preview/` (jalur Data Publik Langsung `/terhubung/*` dan seluruh rute preview `/`)  
**Status Verifikasi:** `typecheck` PASS · `lint` PASS · `build` PASS · `test:database` PASS · `playwright test` **43/43 PASS** · Matriks Responsif 7 Viewport **0 overflow / 0 console error**

---

## 1. Audit Referensi Visual & Matriks Adaptasi

Sebelum menyentuh kode, seluruh 18 berkas baseline (`01-landing-hero.jpg` s/d `12-account.jpg` dan `contact-sheet-01.jpg` s/d `contact-sheet-06.jpg`), `BUKA-GALERI.html`, serta referensi eksternal `R01`–`R06b` diperiksa secara visual melalui Playwright + pembacaan gambar aktual.

| ID | Referensi | Status Akses Aktual | Pola yang Diadaptasi ke AspirasiLens V3 | Hal yang Sengaja Tidak Disalin |
|---|---|---|---|---|
| **R01** | Linear (`behind-the-latest-design-refresh` & screenshot UI) | **Berhasil dibuka & dilihat (HTTP 200)** | Sidebar terang tenang (`236px`, `#FFFFFF`, border `1px #DCE3E9`), item aktif halus `#E6F4F5`, master-detail 34%/66%, topbar tenang. | Warna ungu/branding Linear dan kepadatan issue-tracker teknis. |
| **R02** | Our World in Data (`homepage-redesign` & `Explorers-block.png`) | **Berhasil dibuka & dilihat (HTTP 200)** | Pembingkai grafik `ChartFrame` dengan sumber, jumlah sampel, satuan, dan tabel data lipat; tata letak editorial beranda yang memisahkan data simulasi vs langsung. | Tipografi serif penuh situs OWID dan palet kuning/merah OWID. |
| **R03** | GOV.UK / ONS (`data-visualisation` & `chart_4.1.png`) | **Berhasil dibuka & dilihat (HTTP 200)** | Grafik batang horizontal menurun satu hue (`#087F8C`), label nilai langsung di ujung batang, tanpa garis kisi vertikal yang ramai. | Dataset statistik Inggris dan branding GOV.UK. |
| **R04** | Kepler.gl (`kepler.gl` & `step2-kepler.png`) | **Berhasil dibuka & dilihat (HTTP 200)** | Peta dominan pada kanvas gelap `#0B1521` dengan sorotan `#38B9C5`, kontrol lapisan terlipat di mobile, legenda dan inspektor wilayah jelas. | Penggantian engine MapLibre atau pengubahan data geografis existing. |
| **R05** | Neo4j Bloom (`bloom-overview` resmi) | **Halaman resmi Bloom: HTTP 200 (dilihat).** *Catatan jujur:* URL gambar lama `hackernoon.com/hn-images/...` mengembalikan **HTTP 404** sehingga referensi visual menggunakan halaman resmi dokumentasi Neo4j Bloom. | Kanvas graf `#0B1521` dengan pencarian simpul, legenda ukuran & ketebalan garis, panel inspektor kanan, dan tabel aksesibilitas. | Palet hijau/merah lama maupun penggantian database ke Neo4j. |
| **R06a/b** | Decidim (`module-proposals.png` & `example01.png`) | **Berhasil dibuka & dilihat (HTTP 200)** | Header detail aspirasi putih solid berfokus judul + status + metadata, keterbukaan linimasa, dan pelacakan partisipasi tanpa banner gelap. | Fitur voting/komentar publik yang tidak didukung kontrak backend. |

---

## 2. Temuan BEFORE vs Perbaikan AFTER per Halaman

| Halaman / Rute | Temuan Masalah BEFORE (`v3-before/` & video baseline) | Perbaikan Nyata AFTER (`v3-after/`) |
|---|---|---|
| **Shell & Topbar** (`/terhubung/*` & `/`) | Sidebar penuh gelap berat, warna biru kobalt `#2563EB`, badge `"Data Terhubung · Supabase"` memaparkan jargon infrastruktur, dan **8 rute `/terhubung/*` mengalami horizontal overflow pada lebar `390px`**. | Sidebar terang bergaya Linear (`#FFFFFF`, `236px`), palet `#142B3B` / `#087F8C` / `#F5F7F9`, badge jujur `Data Publik Langsung`, pemicu pencarian cepat adaptif di mobile -> **0 overflow di seluruh 7 viewport**. |
| **Landing Page** (`/`) | Mesh glow gelap, 4 kartu fitur identik berulang dengan kotak ikon & widget fiktif, kartu gelap berisi jargon `"RLS"`, dan angka `149` tidak dijelaskan perbedaannya dari data langsung (`3`). | Hero Brand Navy `#142B3B` tenang dengan Atlas 3D MapLibre (`#0B1521` + `#38B9C5`), pita ringkasan berlabel eksplisit **`Koleksi Simulasi Preview`** + tautan data langsung, narasi editorial 3 pilar bernomor, peringkat kategori satu hue `#087F8C`, dan kartu tata kelola terang bebas jargon `RLS`/`Supabase`. |
| **Dashboard** (`/terhubung/dashboard`) | KPI `"Ditanggapi: 0"` membingungkan ketika 2 dari 3 aspirasi berstatus `Ditindaklanjuti`; 3 grafik duplikat/kosong (`DatedTrend` 1 hari, bar vertikal tahap, bar 1 kategori `Infrastruktur: 3`). | KPI jujur (`Total Aspirasi Publik`, `Menunggu Respons`, `Dalam Penanganan` [Ditanggapi + Ditindaklanjuti], `Diselesaikan`), `DatedTrend` adaptif menjadi strip 1 baris saat <= 1 tanggal, `ChartFrame` batang bertumpuk horizontal tahap + ringkasan adaptif kategori tunggal (dan grafik horizontal ONS satu hue saat >= 2 kategori), serta umpan aspirasi terkini yang informatif. |
| **Aspirasi Publik** (`/terhubung/publik`) | Header detail berupa banner gelap dengan pil UUID panjang; **bug stepper** otomatis mencentang tahap `Diterima` & `Diteruskan` meski tidak tercatat di `selected.history`; layout mobile sempit. | Master-detail 34%/66% dengan **header detail putih solid**, ID pelacakan ringkas dengan tombol **`Salin ID`**, stepper jujur (centang hanya untuk tahap tercatat di riwayat, tahap sebelumnya tanpa catatan tampil netral `·` dengan keterangan), serta navigasi mobile daftar <-> detail dengan tombol `Kembali ke daftar`. |
| **Analisis Kebutuhan & Semantic Topic Network** (`/terhubung/kebutuhan`) | 3 blok gelap bertumpuk (`needs-hero` + `TopicNetwork` + `GeoIntelligenceMap`), stopword bocor (`ada`, `selama`, `tolong`, `perbaiki`, `menuju`), simpul bawah terpotong, glow blur & animasi garis berulang. | Ringkasan kebutuhan terang di atas, `ChartFrame` adaptif + matriks Kategori × Wilayah berwarna teal tenang; `TopicNetwork` `#0B1521` tanpa glow/loop animasi, stopword bahasa Indonesia diperluas, padding SVG aman (0 simpul terpotong), legenda encoding nyata, serta tabel daftar simpul/relasi untuk aksesibilitas keyboard. |
| **Geo Intelligence 3D** | Menggunakan warna obsidian `#090D16` dan aksen biru elektrik `#38BDF8` + label default `"Data Terhubung · Supabase"`. | Engine MapLibre 3D, lapisan, kamera, fallback SVG, dan `CivicTimeMachine` dipertahankan 100%; warna kanvas diselaraskan ke `#0B1521` + sorotan `#38B9C5` dan label sumber `Data Publik Langsung`. |
| **Program Pemerintah & Informasi Publik** (`/terhubung/program`, `/terhubung/artikel`, `/program`, `/informasi`) | Banner hitam generik pada empty state; **bug kontras fatal** tombol `"Lihat Contoh Demo"` bertuliskan putih di atas latar putih (tidak terbaca). | Diganti `CalmEmptyState` berlatar putih tenang dengan judul `"Belum ada program yang dipublikasikan"` dan tombol kontras tinggi; katalog terisi memakai kartu editorial terang. |
| **Transparansi Data** (`/terhubung/transparansi`) | Menampilkan `"SUMBER DATA · SIMULASI LOKAL / 149 aspirasi publik..."` padahal dibuka di mode terhubung; progress bar memakai warna hijau default browser. | Menerima prop `mode="live"` dari `Connected.tsx` sehingga menampilkan `"Sumber data · Data Publik Langsung"`, menandai tahap NLP terlatih secara jujur sebagai **`Belum tersedia`**, dan progress bar teal `#087F8C`. |
| **Sampaikan Aspirasi** (`/terhubung/baru`) | Pengunjung tidak login hanya melihat kotak notice kosong dengan tombol biru raksasa selebar layar. | Kartu gerbang tugas terstruktur yang menjelaskan alasan masuk, tombol proporsional, serta pratinjau alur 3 langkah pengisian tanpa melewati guard autentikasi. |
| **Akun & Autentikasi** (`/terhubung/akun`) | Jargon `"AUTENTIKASI SUPABASE"`, `"Masuk ke akun Supabase"`, `"Akses Terproteksi Row-Level Security"`, tanpa toggle tampilkan sandi, kartu kanan gelap. | Form fokus `460px` dengan tombol tampilkan/sembunyikan kata sandi, salinan ramah pengguna bebas jargon `Supabase`/`RLS`, dan panduan peran tenang berlatar terang. |

---

## 3. Siklus Iterative Visual Refinement (Pass #1 -> Pass #2)

Inspeksi visual langsung terhadap 32 screenshot `v3-after/` setelah implementasi awal menemukan **5 cacat visual nyata** yang segera diperbaiki pada pass perbaikan:

1. **Kontras judul gelap pada blok `AI FactCheck` & `Program Pemerintah` (preview):** `base.css` sebelumnya memaksa `color: var(--brand-navy)` pada seluruh `h2/h3` sehingga judul pada `.r-explorer-head` dan `.r-monitor` tidak terbaca. Diperbaiki dengan `color: inherit` pada heading global, mengubah `.r-explorer-head` menjadi permukaan terang tenang, dan memastikan `#ffffff` pada teks `.r-monitor`.
2. **Double border pada kolom pencarian modul Research (`Cari program`, `Cari artikel`, `Cari percakapan`):** Spesifisitas `input:not([type="checkbox"])` menimpa `border: 0` di `.r-search input`. Diperbaiki secara terpusat di `theme-v3.css`.
3. **Pemenggalan kata pada pil peran di mobile `390px` (`Terverifik-asi`, `Pengel-ola`):** Diperbaiki dengan menambahkan `white-space: nowrap; flex-shrink: 0;` pada `.tag`.
4. **Warna hijau bawaan browser pada `<progress>` di `Transparansi Data`:** Distandarkan ke `#087F8C` melalui aturan `appearance: none` lintas browser.
5. **Preposisi `"menuju"` bocor ke simpul istilah di `Semantic Topic Network`:** Ditambahkan ke daftar stopword Indonesia pada `TopicNetwork.tsx`.

---

## 4. Daftar File yang Dibuat & Diubah

### File Baru
- `frontend-preview/src/components/DataPrimitives.tsx` — `StatusBadge`, `ChartFrame`, `CalmEmptyState`, `DataModePill`
- `docs/UI_DESIGN_SYSTEM_V3.md` — Spesifikasi token & komponen V3
- `docs/UI_REDESIGN_V3_REPORT.md` — Laporan redesign & bukti verifikasi ini
- `frontend-preview/review/v3-before/` & `frontend-preview/review/v3-after/` — 32 screenshot BEFORE + 32 screenshot AFTER (desktop `1440×900` & mobile `390×844`)

### File Diubah
- **Design System & Shell:** `src/styles/base.css`, `src/styles/tokens.ts`, `src/styles/shell.css`, `src/styles/components.css`, `src/styles/theme-v3.css`, `src/styles/responsive.css`
- **Connected Workspaces:** `src/connected/Connected.tsx`, `src/connected/LiveDashboard.tsx`, `src/connected/DatedTrend.tsx`, `src/connected/LiveData.tsx`, `src/connected/LiveNeeds.tsx`, `src/connected/LiveForms.tsx`, `src/connected/TopicNetwork.tsx`, `src/connected/GeoIntelligenceMap.tsx`, `src/connected/RegionalPanel.tsx`, `src/connected/geoSources.ts`, `src/connected/useGeoRenderer.ts`, `src/connected/connected.css`, `src/connected/v3-studio.css`
- **Landing, Research, Operations & Community:** `src/landing/Landing.tsx`, `src/landing/Atlas.tsx`, `src/landing/styles/v3.css`, `src/research/Transparency.tsx`, `src/operations/Account.tsx`, `src/community/Analytics.tsx`
- **Test & Registry:** `src/community/community.spec.ts` (penajaman selector `getByLabel('Periode', { exact: true })` tanpa melemahkan assertion), `.agents/CODEBASE-REGISTRY.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`

---

## 5. Bukti Pengujian Aktual

Seluruh perintah dijalankan pada `c:\aspirasi\ASPIRASILENS\frontend-preview` dengan Node.js `v22.24.0`:

| Perintah | Exit Status | Hasil Aktual |
|---|---|---|
| `npm.cmd run typecheck` | `0` | `tsc --noEmit` lulus tanpa error |
| `npm.cmd run lint` | `0` | `eslint src tests` lulus (0 error, 0 warning) |
| `npm.cmd run build` | `0` | `vite build` lulus (2.880 modul terkompilasi) |
| `npm.cmd run test:database` | `0` | `PASS: migration, grants, identity, publication, jurisdiction, history, catalog, aggregate and safe repeat.` |
| `npm.cmd test` (`playwright test`) | `0` | **43/43 tes Playwright lulus** (mencakup seluruh 23 rute preview pada 1920, 1440, 1280, 768, 390, 320 px, tes RPC/Auth `/terhubung/*`, Geo 3D + fallback WebGL, Semantic Network, FactCheck, Assistant, Program, Informasi, Transparansi, Lab, dan Admin) |
| Matriks Responsif 7 Viewport (`capture_app.mjs v3-after --matrix`) | `0` | 32 screenshot desktop (`1440×900`) & mobile (`390×844`) + pemeriksaan `360×800`, `768×1024`, `1024×768`, `1280×800`, `1920×1080`: **`overflowIssues: []`**, **`consoleErrors: []`** |

### Lokasi Screenshot BEFORE vs AFTER
- BEFORE Desktop & Mobile: `frontend-preview/review/v3-before/desktop/` dan `frontend-preview/review/v3-before/mobile/`
- AFTER Desktop & Mobile: `frontend-preview/review/v3-after/desktop/` dan `frontend-preview/review/v3-after/mobile/`

---

## 6. Batasan, Risiko, & Cara Menjalankan Preview

- **Batasan Jujur:**
  - `chrome_devtools` MCP pada subagent browser tidak tersedia pada lingkungan ini, sehingga seluruh inspeksi visual referensi eksternal dan aplikasi lokal dijalankan menggunakan Chromium headless melalui Playwright lokal dan diverifikasi langsung dengan pembacaan gambar.
  - URL gambar lama `R05` (`hackernoon.com`) mengembalikan HTTP 404; referensi digantikan halaman resmi dokumentasi Neo4j Bloom (`HTTP 200`).
  - Pengujian browser untuk `/terhubung/*` memakai mock respons RPC/Auth deterministik; uji integrasi langsung terhadap instance Supabase proyek pemilik tetap menggunakan `.env.local` milik pemilik.
  - Modul AI (`AI FactCheck`, `AI Assistant`, `AI Laboratory`) tetap berada dalam mode simulasi/demo hingga backend AI dibangun.
- **Cara Menjalankan Lokal:**
  ```powershell
  cd c:\aspirasi\ASPIRASILENS\frontend-preview
  npm.cmd run dev
  ```
  Lalu buka `http://localhost:5173/` (Landing), `http://localhost:5173/terhubung/dashboard` (Dashboard Data Langsung), atau `http://localhost:5173/dashboard` (Mode Demo Preview).
- **Rollback:** Karena tidak ada commit otomatis, seluruh perubahan kode frontend dapat dibatalkan dengan aman melalui `git checkout -- frontend-preview/src` dan menghapus `frontend-preview/src/components/DataPrimitives.tsx` tanpa menyentuh skema database atau berkas `.env.local`.
