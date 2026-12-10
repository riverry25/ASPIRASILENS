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
- **Aset Geografis Lokal:** [indonesia-geo.json](../../frontend-preview/public/indonesia-geo.json) yang diekstrak dari `world-atlas/countries-50m.json` (data Natural Earth berada di domain publik, paket world-atlas berlisensi ISC — atribusi pada [atlas-LICENSE.txt](../../frontend-preview/public/atlas-LICENSE.txt)).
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

## 6. Kelanjutan setelah baseline Gemini · 10 Desember 2026

Peta menggunakan siluet Indonesia dan titik pusat kota. Referensi visual diterapkan pada susunan lapisan di kiri, peta gelap di tengah, panel wilayah di kanan dan kontrol waktu di bawah. Tampilan terang untuk membaca laporan, kutipan, dan artikel tetap dipertahankan. Inter lokal digunakan untuk antarmuka, angka memakai perataan yang konsisten, dan judul editorial memiliki hierarki tersendiri.

| Temuan dari baseline | Perubahan yang dapat diperiksa |
|---|---|
| Grafik awal mengambil ruang sebelum peta di dashboard simulasi | Urutan desktop menjadi filter, angka ringkas, peta, lalu tren. Pilihan wilayah dan periode dapat dibawa ke daftar aspirasi. |
| Label kota berdekatan dan panel sempit menyulitkan pembacaan | Kamera menyesuaikan batas Indonesia, tingkat detail label mengikuti ruang, dan panel menampilkan persentase utuh. Perangkat tanpa WebGL mendapat peta alternatif dan daftar wilayah. |
| Pencarian cepat lebih banyak mengarahkan ke halaman | Hasil meliputi wilayah, kategori, laporan, program, dan artikel. Pencarian data terhubung menggunakan RPC publik dan membaca seluruh halaman hasil. |
| Tampilan daftar menyulitkan penelusuran konteks | Pilihan tampilan, filter dalam URL, riwayat, dan tautan ke rekaman mempersingkat alur peta → laporan. |
| Pengguna harus menafsirkan kutipan, hasil program, dan keluaran NLP secara terpisah | Pengelompokan bukti, perbandingan capaian menurut unit, dan perubahan token per tahap membuat dasar setiap tampilan dapat diperiksa. |
| Direktori reviewer berupa daftar teks | Panduan memakai thumbnail Chrome aktual dan pencarian menurut halaman atau peran. |

Navigasi seluler memakai drawer. Panel dan kontrol menyesuaikan lebar ruang. Transisi shell, detail, dan kamera mengikuti pengaturan pengurangan gerakan. Playwright memeriksa navigasi dan lebar dokumen di enam viewport. Uji peta dan grafik mencakup kontrol pilihan, tampilan tekstual, dan interaksi peramban.

Pemilik masih perlu memutuskan kepadatan peta pada laptop dan keseimbangan panel dengan ruang baca. Pembekuan desain menunggu review pemilik. [Galeri perbandingan](../../frontend-preview/review/redesign/index.html) · [Laporan dan hasil pengujian](../../frontend-preview/review/redesign/REVIEW.md)
