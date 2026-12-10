# ASPIRASILENS — Design System V2.0 Proposal (Immersive Civic Intelligence)

Status: **Proposal — Ready for Owner Design Review** (belum melakukan *Design Freeze*; `DESIGN.md` v1.0 tetap dipertahankan sampai disetujui).
Tanggal: 10 Desember 2026.

---

## 1. Arah Visual V2.0 — Hybrid Navy–Teal Interface
Mentransformasi AspirasiLens dari tampilan *administrative dashboard* putih-datar menjadi **Immersive Civic Intelligence Platform** yang tetap kredibel, bersih, dan bebas *AI slop*:
- **Deep Navy Sidebar (`#0B1826`)** dengan penanda aktif **Mint (`#5EEAD4`)** dan latar aksen **Teal transparan (`rgba(13,148,136,0.20)`)** tanpa efek neon/glow berlebihan.
- **Light Main Workspace (`#F1F5F9` canvas, `#FFFFFF` permukaan baca, `#F8FAFC` permukaan sekunder, `#E2E8F0` garis tipis `1px`)** untuk keterbacaan optimal.
- **Dark Geospatial Stage (`#0B1826` laut, `#16344A` daratan Indonesia)** agar kolom 3D WebGL dan warna kategori langsung kontras.

---

## 2. Token Warna & Sistem Warna Kategori Terpusat
Didefinisikan terpusat di [base.css](../../frontend-preview/src/styles/base.css) dan [tokens.ts](../../frontend-preview/src/styles/tokens.ts):

| Kategori | Warna Semantik |
| :--- | :--- |
| Infrastruktur | `#0D9488` |
| Pendidikan | `#2563EB` |
| Kesehatan | `#DB2777` |
| Ekonomi / Ketenagakerjaan | `#D97706` |
| Lingkungan | `#16A34A` |
| Pelayanan Publik | `#7C3AED` |
| Perlindungan Sosial | `#0891B2` |
| Lainnya | `#64748B` |

Warna kategori dipisahkan secara ketat dari warna status penanganan (`Diterima`, `Diteruskan`, `Ditanggapi`, `Ditindaklanjuti`, `Diselesaikan`).

---

## 3. AspirasiLens Geo Intelligence (WebGL 3D)
- **Teknologi:** `maplibre-gl` (lazy-loaded via `React.lazy`) dengan **0 layanan tile eksternal** dan **0 API key berbayar**.
- **Aset Geografis Lokal:** [indonesia-geo.json](../../frontend-preview/public/indonesia-geo.json) yang diekstrak dari `world-atlas/countries-50m.json` (Natural Earth, lisensi ISC — atribusi pada [atlas-LICENSE.txt](../../frontend-preview/public/atlas-LICENSE.txt)).
- **Mode Visualisasi:**
  1. `3D Extrusion` — kolom heksagonal WebGL `fill-extrusion` dengan ketinggian proporsional terhadap volume aspirasi riil di Supabase.
  2. `2D Regional` — simbol lingkaran proporsional datar.
  3. `Intensitas` — cincin intensitas proporsional volume wilayah.
- **Interaksi Kamera:** Zoom in/out, pan, pitch, rotate/bearing, fly-to wilayah terpilih, reset kamera, layar penuh, legenda, serta **fallback otomatis ke peta SVG (`IndonesiaMap3D.tsx`)** apabila WebGL tidak tersedia di perangkat pengguna.
- **Keterbatasan Jujur:** Agregasi dilakukan di tingkat kota/wilayah; sistem tidak menyimpan atau menampilkan koordinat individu presisi.

---

## 4. Community Intelligence & Command Palette
- **Civic Intelligence Command Center (`LiveDashboard.tsx`):** KPI strip dapat diklik untuk filter silang, filter sinkron URL (`?wilayah=`, `?kategori=`, `?tahap=`), peta 3D + Panel Intelijen Wilayah, grafik kategori & tahap berlabel angka langsung.
- **Semantic Topic Network (`TopicNetwork.tsx`) & Matriks Kategori × Wilayah (`LiveNeeds.tsx`):** Menampilkan keterkaitan `Wilayah → Kategori → Tahap` yang diturunkan langsung dari ko-okurensi data publik Supabase (dinyatakan jujur bukan embedding AI).
- **Community Aspiration Explorer (`LiveData.tsx`):** Mode tampilan *Daftar* & *Ringkas*, badge warna kategori, filter lintas halaman dari URL, serta ruang kerja Master-Detail + Linimasa Penanganan.
- **Global Command Palette (`Ctrl+K` / `Cmd+K`):** Pencarian cepat halaman dan fitur di topbar.

---

## 5. Keterbatasan & Keputusan Menunggu Owner
- Fitur AI (`AI FactCheck`, `AI Assistant`, `AI Laboratory`) tetap berada di mode `Demo` hingga backend Python & model terlatih siap.
- Persetujuan pemilik diperlukan sebelum melakukan *Design Freeze* dan mengganti `DESIGN.md` v1.0.
