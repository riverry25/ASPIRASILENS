# AspirasiLens UI Design System V3

**Status:** Diterapkan pada `frontend-preview/` (10 Desember 2026)  
**Arah Desain:** Civic Intelligence — Tenang, Editorial, Berbasis Data, dan Berpusat pada Manusia  
**Dokumen Historis:** [`DESIGN.md`](../DESIGN.md) tetap dipertahankan sebagai arsip baseline v1.0 tanpa ditimpa.

---

## 1. Prinsip Inti V3

1. **Ruang Kerja Terang, Kanvas Analitik Gelap:** Permukaan utama menggunakan latar terang (`#F5F7F9`) dan kartu putih (`#FFFFFF`) berborder tipis (`#DCE3E9`). Permukaan gelap (`#0B1521`) dibatasi secara ketat **hanya** untuk peta 3D Geo Intelligence dan Semantic Topic Network agar fokus visual tetap pada data spasial dan relasi topik.
2. **Kejujuran Data (Data Credibility):** Setiap angka, grafik, dan daftar selalu mencantumkan asal data (`Data Publik Langsung` vs `Data Simulasi`), jumlah sampel, dan satuan. Grafik beradaptasi secara jujur terhadap kelangkaan data (0 data -> empty state tenang; 1 tanggal / 1 kategori -> ringkasan numerik ringkas tanpa grafik batang kosong).
3. **Anti-AI-Slop & Restraint:** Tidak ada banner gelap generik berulang pada halaman kosong/konten, tidak ada gradien neon biru-ungu, tidak ada kartu fitur identik berulang dengan kotak ikon dekoratif, dan tidak ada partikel/glow/animasi garis berulang.
4. **Bahasa Publik Tanpa Jargon Internal:** Istilah teknis infrastruktur seperti `Supabase` dan `Row-Level Security (RLS)` dihapus dari salinan publik, sementara proteksi backend, RPC, dan kebijakan akses tetap utuh.

---

## 2. Token Warna V3 (`src/styles/base.css` & `src/styles/tokens.ts`)

### 2.1 Warna Merek, Aksi, & Permukaan

| Peran | Token CSS | Hex | Penggunaan |
|---|---|---|---|
| Brand Navy | `--brand-navy`, `--navy` | `#142B3B` | Judul utama, hero beranda, footer publik |
| Brand Teal / Aksi Utama | `--action`, `--teal` | `#087F8C` | Tombol utama, tautan aktif, seri data primer |
| Action Hover | `--hover` | `#076B76` | Hover tombol utama dan tautan |
| Data Blue / Focus Ring | `--data-blue`, `--focus` | `#3868C9` | Seri data sekunder dan cincin fokus keyboard (`2.5px`) |
| Canvas Utama | `--canvas` | `#F5F7F9` | Latar belakang workspace |
| Surface Kartu | `--surface` | `#FFFFFF` | Panel, tabel, sidebar, detail pane |
| Surface Muted | `--surface-2` | `#EEF2F5` | Latar hover halus, header tabel, chip pasif |
| Border | `--border` | `#DCE3E9` | Garis pemisah 1px antar permukaan |
| Text Primary | `--ink` | `#17212D` | Teks isi utama (kontras WCAG AA/AAA) |
| Text Secondary | `--muted` | `#5E6D7C` | Metadata, subjudul, catatan kaki |
| Map / Graph Canvas | `--deep-navy` | `#0B1521` | **Khusus** kanvas Peta 3D WebGL & Semantic Topic Network |
| Map / Graph Highlight | `--mint` | `#38B9C5` | Sorotan kota/simpul terpilih pada kanvas gelap |

### 2.2 Token Status Semantik (Wajib Ikon + Teks, Tidak Pernah Warna Kategori)

| Status | Foreground | Background | Border | Implementasi |
|---|---|---|---|---|
| `Diterima` | `#475569` | `#F1F5F9` | `#E2E8F0` | `StatusBadge` + ikon `CircleDot` |
| `Diteruskan` / `Menunggu` / `Revisi` | `#A16207` | `#FEF3C7` | `#FDE68A` | `StatusBadge` + ikon `Forward` |
| `Ditanggapi` | `#1D4ED8` | `#DBEAFE` | `#BFDBFE` | `StatusBadge` + ikon `MessageSquare` |
| `Ditindaklanjuti` | `#0E7490` | `#CFFAFE` | `#A5F3FC` | `StatusBadge` + ikon `Wrench` |
| `Diselesaikan` / `Disetujui` | `#15803D` | `#DCFCE7` | `#BBF7D0` | `StatusBadge` + ikon `CheckCircle2` |
| `Ditolak` / `Eskalasi` / Error | `#B91C1C` | `#FEE2E2` | `#FECACA` | `StatusBadge` + ikon `XCircle` |

> **Catatan Konflik Baseline:** `DESIGN.md` v1.0 mencantumkan palet awal `#101F30` / `#0F766E` / `#0D9488`. V3 menyempurnakan kontras permukaan dan hierarki ke palet `#142B3B` / `#087F8C` / `#3868C9` / `#F5F7F9` sesuai mandat `ASPIRASILENS_V3_ALL_IN_ONE_PROMPT.md` tanpa menghapus keputusan historis di `DESIGN.md`.

---

## 3. Tipografi & Skala Tata Letak

- **Font Utama:** `"Inter Variable", Inter, system-ui, -apple-system, sans-serif` (lokal via `@fontsource-variable/inter`, nol permintaan eksternal).
- **Monospace (ID Pelacakan & Pintasan):** `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`.
- **Angka Data:** Seluruh KPI, tabel, dan metrik memakai `font-variant-numeric: tabular-nums`.
- **Application Shell (Adaptasi Linear R01):**
  - Sidebar terang lebar `236px` (ringkas `68px`), border kanan `1px solid #DCE3E9`, item aktif berlatar `#E6F4F5` dengan indikator sisi kiri `#087F8C`.
  - Topbar `58px` sticky dengan breadcrumb tenang, pemicu pencarian cepat (`Ctrl K`), indikator mode data (`Data Publik Langsung` / `Preview · Data simulasi`), dan tombol akun.
  - Responsif penuh pada `320px`, `360px`, `390px`, `768px`, `1024px`, `1280px`, `1440px`, dan `1920px` tanpa horizontal overflow.

---

## 4. Komponen Pakai Ulang V3 (`src/components/DataPrimitives.tsx`)

| Komponen | Fungsi |
|---|---|
| `StatusBadge` | Lencana status semantik dengan pasangan ikon + teks + warna V3 tetap. |
| `ChartFrame` | Pembungkus grafik terstandar (adaptasi OWID R02 & ONS R03): judul, konteks, sumber, jumlah sampel, satuan, dan tabel data lipat (`<details>`) untuk aksesibilitas pembaca layar. |
| `CalmEmptyState` | Keadaan kosong tenang berlatar putih dengan ikon lembut dan tombol kontras tinggi. |
| `DataModePill` | Indikator jujur pemisah `Data Publik Langsung` vs `Mode Simulasi` tanpa jargon teknis. |

---

## 5. Aturan Visualisasi Data Adaptif

1. **Tren Harian (`DatedTrend.tsx`):** Menampilkan `AreaChart` satu hue (`#087F8C`) hanya bila terdapat minimal 2 tanggal berbeda. Jika seluruh data berada pada 1 tanggal, menampilkan strip ringkasan waktu 1 baris secara jujur.
2. **Distribusi Tahap Penanganan (`LiveDashboard.tsx`):** Menggunakan batang bertumpuk horizontal 100% berurutan tahap layanan + tombol filter interaktif per tahap + tabel lipat.
3. **Peringkat Kategori (`LiveDashboard.tsx` & `LiveNeeds.tsx`):** Menggunakan grafik batang horizontal menurun satu hue (`#087F8C`) dengan label nilai langsung (adaptasi ONS/GOV.UK R03) bila kategori >= 2; berubah menjadi ringkasan numerik ringkas bila hanya ada 1 kategori.
4. **Stepper Progres Aspirasi (`LiveData.tsx`):** Tanda centang (`✓`) hanya diberikan pada tahap yang benar-benar tercatat pada `selected.history`. Tahap sebelumnya tanpa catatan riwayat terpisah ditampilkan netral (`·`) dengan penjelasan eksplisit.
5. **Semantic Topic Network (`TopicNetwork.tsx`):** Kanvas `#0B1521`, bebas glow/partikel berulang, daftar stopword bahasa Indonesia diperluas, padding SVG longgar agar tidak ada simpul terpotong, legenda ukuran simpul & ketebalan garis, serta tabel daftar simpul/relasi untuk aksesibilitas keyboard.
