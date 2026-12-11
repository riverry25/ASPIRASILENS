<div align="center">

<img src="frontend-preview/public/lens.svg" alt="Logo AspirasiLens" width="76" height="76" />

# ASPIRASILENS

### *Dari Suara Masyarakat Menjadi Informasi, Bukti, dan Perbaikan.*

**Platform partisipasi publik dan informasi terbuka berbasis AI untuk membantu masyarakat, peneliti, dan instansi memantau kebutuhan warga serta evaluasi program pemerintah secara transparan.**

![Status](https://img.shields.io/badge/Status-Blueprint_v1.0_%2B_Preview_Web-0F766E?style=flat-square)
![Frontend Preview](https://img.shields.io/badge/Frontend_Preview-React_19_%2B_TypeScript_%2B_Vite-142B3B?style=flat-square)
![Integrasi Data](https://img.shields.io/badge/Mode_Terhubung-Supabase_PostgreSQL-3868C9?style=flat-square)
![Target Backend](https://img.shields.io/badge/Backend_Utama-Python_%2B_Streamlit_%2B_SQLite_(Menunggu_Audit)-64748B?style=flat-square)

[Tentang Proyek](#-1-apa-itu-aspirasilens) ·
[Hasil yang Dituju](#-2-hasil-dan-output-yang-ingin-dicapai) ·
[Tampilan Antarmuka](#-3-cuplikan-tampilan-antarmuka) ·
[Cara Kerja](#-4-cara-kerja-sistem-step-by-step) ·
[Fitur Utama](#-5-fitur-utama-dan-peran-pengguna) ·
[Cara Menjalankan](#-7-cara-menjalankan-pratinjau-secara-lokal) ·
[Dokumentasi](#-9-peta-dokumentasi-dan-tahapan-pengembangan)

</div>

---

> [!IMPORTANT]
> **Independensi & Status Transparan:** AspirasiLens adalah platform *civic technology* independen—**bukan** kanal resmi pemerintah kecuali terdapat kerja sama yang terverifikasi, **bukan** layanan darurat, dan **bukan** alat pemeringkatan politik. Repositori ini memuat **dokumentasi blueprint lengkap (v1.0)** dan **pratinjau antarmuka web interaktif (`frontend-preview/`)**. Fitur AI (`FactCheck`, `Assistant`, `AI Lab`) saat ini masih berjalan dalam mode simulasi lokal, sedangkan aplikasi backend utama (Python/Streamlit/SQLite) dan pelatihan model IndoBERT menunggu tahap audit.

---

## 1. Apa itu AspirasiLens?

Setiap hari, masyarakat menyampaikan keluhan, saran, pertanyaan, maupun apresiasi mengenai layanan publik—mulai dari jalan rusak, antrean puskesmas, hingga efektivitas program bantuan. Masalahnya, suara-suara tersebut sering kali:

- **Tersebar dan tidak terstruktur**, sehingga sulit melihat masalah mana yang paling mendesak di suatu wilayah.
- **Sulit dilacak tindak lanjutnya**, membuat warga tidak tahu apakah laporannya sudah dibaca, diteruskan, atau sekadar menumpuk.
- **Rentan tercampur dengan opini, hoaks, atau kebocoran data pribadi**, sehingga sulit dijadikan dasar diskusi dan evaluasi yang sehat.

**AspirasiLens** hadir untuk menjembatani kesenjangan tersebut. Platform ini mengumpulkan aspirasi warga dalam satu alur yang teratur, melindungi data pribadi sebelum dipublikasikan, mengelompokkan pola kebutuhan menggunakan pemrosesan bahasa alami (*Natural Language Processing* / NLP), lalu menyajikannya sebagai informasi publik yang dapat ditelusuri sumber dan keterbatasannya.

---

## 2. Hasil dan Output yang Ingin Dicapai

Secara sederhana, AspirasiLens dibangun untuk menghasilkan empat keluaran nyata bagi penggunanya:

| Penerima Manfaat | Output / Hasil yang Ingin Dicapai |
| :--- | :--- |
| **Masyarakat / Warga** | Memiliki ruang aman untuk mengirim keluhan, kritik, saran, kebutuhan, pertanyaan, atau apresiasi—lengkap dengan **nomor pelacakan unik** dan linimasa status yang jelas dari awal hingga tindak lanjut. |
| **Publik & Peneliti** | Mendapat **peta kebutuhan wilayah, tren topik, dan ringkasan data terbuka** yang rapi, mudah dibaca, bebas data pribadi (PII), serta jujur mencantumkan sumber dan batasan datanya. |
| **Instansi Mitra** | Menerima antrean laporan sesuai wilayah tugasnya untuk memberikan **tanggapan resmi yang tercatat**, tanpa bisa mengubah isi laporan asli atau menghapus kritik warga. |
| **Ekosistem Informasi Publik** | Memisahkan **klaim faktual, opini, dan bukti rujukan** melalui fitur cek fakta (*FactCheck*) serta pemantauan capaian program pemerintah berbasis indikator terukur—bukan sekadar skor sentimen tunggal. |

---

## 3. Cuplikan Tampilan Antarmuka

Antarmuka web AspirasiLens saat ini sudah dapat dijelajahi melalui aplikasi pratinjau interaktif (`frontend-preview/`) menggunakan data simulasi lokal maupun mode terhubung Supabase.

<p align="center">
  <img src="frontend-preview/review/living-atlas/shots/a-1440.webp" alt="Beranda Atlas Nusantara AspirasiLens" width="100%" />
  <br />
  <sub><b>Beranda Atlas Nusantara (<code>/</code>)</b> — Peta sebaran aspirasi simulasi lintas wilayah, pengenalan alur pengolahan bahasa alami, dan akses cepat ke layanan.</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="frontend-preview/review/v41/after/1280-dashboard.jpg" alt="Dasbor Analitik AspirasiLens" width="100%" />
      <p align="center"><sub><b>Dasbor Analitik (<code>/dashboard</code>)</b><br />Ruang kerja analitik yang memadukan peta wilayah, filter kategori/waktu, dan inspektor ringkasan data.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="frontend-preview/review/v41/after/1280-jejaring.jpg" alt="Jejaring Topik dan Analisis Kebutuhan" width="100%" />
      <p align="center"><sub><b>Analisis Kebutuhan & Jejaring Topik (<code>/kebutuhan</code>)</b><br />Pemetaan keterkaitan topik, klaster kebutuhan warga, dan perbandingan antarwilayah.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="frontend-preview/review/v41/after/1280-aspirasi.jpg" alt="Eksplorasi Aspirasi Publik" width="100%" />
      <p align="center"><sub><b>Aspirasi Publik (<code>/aspirasi</code>)</b><br />Daftar laporan yang telah lolos moderasi lengkap dengan pencarian, filter, dan panel baca detail.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="frontend-preview/review/v41/after/1280-factcheck.jpg" alt="AI FactCheck Berbasis Bukti" width="100%" />
      <p align="center"><sub><b>AI FactCheck (<code>/factcheck</code> — Mode Simulasi)</b><br />Pemeriksaan klaim dengan pemisahan bukti, kutipan sumber, status putusan, dan keterbatasan data.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="frontend-preview/review/v41/after/1280-program.jpg" alt="Pemantauan Program Pemerintah" width="100%" />
      <p align="center"><sub><b>Register Program Pemerintah (<code>/program</code>)</b><br />Menampilkan target, realisasi indikator terukur, sumber resmi, dan aspirasi warga yang terkait.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="frontend-preview/review/v41/after/1280-moderasi.jpg" alt="Pusat Moderasi dan Privasi" width="100%" />
      <p align="center"><sub><b>Moderation Center (<code>/moderasi</code>)</b><br />Alur peninjauan publikasi dan redaksi data pribadi (PII) disertai alasan keputusan yang tercatat.</sub></p>
    </td>
  </tr>
</table>

> [!NOTE]
> Tangkapan layar di atas berasal dari pratinjau desain V4.1 & Atlas Nusantara dengan **data simulasi sintetis**. Koleksi tangkapan layar desktop dan mobile selengkapnya tersedia di [`frontend-preview/README.md`](frontend-preview/README.md) dan [`frontend-preview/review/v41/index.html`](frontend-preview/review/v41/index.html).

---

## 4. Cara Kerja Sistem (Step-by-Step)

Agar mudah dipahami, perjalanan satu suara warga di dalam AspirasiLens dirancang mengikuti alur berurutan yang jelas dan dapat diaudit:

```mermaid
flowchart LR
    A["1. Warga Mengirim<br/>Aspirasi"] --> B["2. Validasi & Simpan<br/>Nomor Pelacakan"]
    B --> C["3. Redaksi PII &<br/>Moderasi Manusia"]
    C --> D["4. Analisis NLP<br/>Topik, Kategori, Sentimen"]
    D --> E["5. Publikasi Terbuka &<br/>Dasbor Analitik"]
    C --> F["6. Diteruskan ke Instansi<br/>(Jika Ada Mitra Sah)"]
    F --> G["7. Tanggapan, Tindak Lanjut<br/>& Pelacakan Warga"]
```

### Penjelasan Tiap Langkah

1. **Pengiriman Laporan:** Warga menulis judul, isi aspirasi, memilih jenis (*keluhan, kritik, saran, kebutuhan, pertanyaan,* atau *apresiasi*), wilayah (opsional), dan pengaturan privasi identitas.
2. **Penyimpanan Aman & Nomor Pelacakan:** Sistem menyimpan laporan secara utuh dan langsung memberikan ID pelacakan. Pengiriman tetap berhasil meskipun layanan AI sedang tidak aktif.
3. **Perlindungan Privasi & Moderasi:** Sebelum tampil di ruang publik, moderator meninjau laporan dan menyamarkan informasi pribadi sensitif (seperti nomor telepon, alamat rinci, atau identitas pribadi). Moderasi hanya menilai keamanan konten (spam, doxxing, ancaman), **bukan** pandangan politik.
4. **Pengelompokan & Analisis NLP:** Teks yang telah disaring diproses untuk mengenali kategori (*infrastruktur, pendidikan, kesehatan, ekonomi, lingkungan, pelayanan publik, sosial*), sentimen, topik berulang, dan kebutuhan utama.
5. **Visualisasi & Transparansi Publik:** Data gabungan (*agregat*) tampil di dasbor dan peta kebutuhan lengkap dengan periode waktu, sumber data, dan batasannya.
6. **Tindak Lanjut Instansi (Independen dari Publikasi):** Status publikasi dan status layanan dipisahkan. Jika instansi mitra tersedia, laporan diteruskan untuk ditanggapi dan ditindaklanjuti; jika belum bermitra, sistem menampilkannya secara jujur sebagai *"Belum diteruskan ke instansi"*.

---

## 5. Fitur Utama dan Peran Pengguna

### A. Peran Pengguna & Batasan Akses

Setiap peran memiliki ruang kerja dan batas akses yang diverifikasi di sisi layanan (*deny by default*):

| Peran | Hak Akses Utama |
| :--- | :--- |
| **Pengunjung** | Membaca aspirasi publik yang disetujui, menjelajahi dasbor analitik, melihat program pemerintah, jurnal informasi publik, dan halaman transparansi data. |
| **Warga** | Semua akses pengunjung, ditambah mengirim aspirasi baru, mengatur privasi identitas publik, dan memantau riwayat status laporan miliknya sendiri. |
| **Instansi Mitra** | Melihat antrean aspirasi sesuai wilayah tugasnya dan mencatat tanggapan resmi. Tidak dapat mengubah isi laporan warga atau menghapus kritik. |
| **Moderator** | Meninjau kelayakan publikasi, menyamarkan data pribadi (PII), mencatat alasan keputusan moderasi, dan meninjau hasil evaluasi AI. |
| **Administrator** | Mengelola peran pengguna, konfigurasi sistem, direktori sumber data, dan meninjau log audit secara terbatas serta tercatat. |

### B. Peta Fitur Utama (F-01 s.d. F-18)

| Kelompok Fitur | Modul Utama | Penjelasan Singkat | Status di Repo Ini |
| :--- | :--- | :--- | :--- |
| **Partisipasi & Akun** | Beranda (`F-18`), Akun & Profil (`F-01`, `F-17`), Form & Tracking (`F-02`) | Pengiriman aspirasi 5 langkah, pelacakan status pribadi, dan pengaturan privasi. | Tersedia di Preview & Mode Supabase |
| **Moderasi & Tata Kelola** | Moderation Center (`F-03`), Admin Center (`F-16`), Portal Instansi (`F-12`) | Alur persetujuan publikasi, redaksi PII, tanggapan resmi instansi, dan jejak audit. | Tersedia di Preview & Mode Supabase |
| **Analitik & Kebutuhan** | Dasbor Analitik (`F-07`), Analisis Kebutuhan (`F-06`), Transparansi (`F-08`) | Peta wilayah, tren waktu, jejaring topik, serta penjelasan metodologi dan batas data. | Tersedia di Preview & Mode Supabase |
| **Pemantauan & Informasi** | Program Pemerintah (`F-11`), Informasi Publik (`F-13`), Social Listening (`F-14`) | Pemantauan indikator target/realisasi program, jurnal bersumber, dan pemisahan data eksternal. | Tersedia di Preview (Program & Jurnal juga di Mode Supabase) |
| **AI Berbasis Bukti & NLP** | Preprocessing & Klasifikasi (`F-04`, `F-05`), FactCheck (`F-09`), AI Assistant (`F-10`), AI Lab (`F-15`) | Pipeline teks Indonesia, perbandingan model, cek fakta dengan kutipan bukti, dan asisten tanya-jawab *read-only*. | **Simulasi Lokal / Blueprint** (Menunggu backend AI & pelatihan model) |

---

## 6. Status Proyek Saat Ini

Agar pembaca dan kontributor mendapat gambaran yang jujur tanpa melebih-lebihkan progres, kondisi repositori ini terbagi menjadi tiga lapisan:

1. **Blueprint Dokumentasi v1.0 (Lengkap):** Seluruh spesifikasi produk (`PRD.md`), desain (`DESIGN.md`), arsitektur (`ARCHITECTURE.md`), kontrak data (`DATABASE.md`), rencana AI/ML (`AI_ML.md`), keamanan (`SECURITY.md`), dan pengujian (`TESTING.md`) tersedia di root repositori.
2. **Pratinjau Antarmuka Web & Integrasi Supabase (`frontend-preview/` — Terverifikasi Lokal):**
   - Mencakup 18 kelompok halaman (F-01 s.d. F-18) dengan desain **Atlas Nusantara** dan **V4.1**.
   - Mendukung dua mode: **Simulasi Lokal** (168 data aspirasi sintetis di memori browser untuk uji coba cepat) dan **Mode Terhubung** (skema PostgreSQL/Supabase di `frontend-preview/supabase/001_integrasi.sql` untuk fitur non-AI).
   - Terverifikasi lokal melalui `typecheck`, `lint`, `build`, pengujian kontrak database PGlite, dan pengujian otomatis Playwright lintas ukuran layar.
3. **Aplikasi Utama Backend & Model AI (Fase 0 — Menunggu Audit):**
   - Aplikasi lama berbasis Python, Streamlit, SQLite, dan integrasi YouTube Data API v3 dilaporkan pemilik berada di lingkungan terpisah (`~/Downloads/AspirasiLens`) dan **belum diaudit** di repositori ini.
   - Klasifikasi teks saat ini baru berupa *rule-based* / *semantic lexicon* (baseline). Model **IndoBERT fine-tuned belum dilatih** dan belum memiliki metrik evaluasi produksi.

---

## 7. Cara Menjalankan Pratinjau Secara Lokal

Anda dapat langsung menjalankan dan mencoba antarmuka web interaktif AspirasiLens di komputer lokal tanpa memerlukan kunci API atau database eksternal.

### Prasyarat
- **Node.js** versi 22+ (dikembangkan pada Node.js 22.15.0 & npm 10.9.2)
- Browser modern (Chrome, Edge, Firefox, atau Safari)

### Langkah 1 — Masuk ke Folder Pratinjau dan Instal Dependensi

```bash
cd frontend-preview
npm ci
```

*(Di Windows PowerShell, gunakan `npm.cmd ci` jika diperlukan.)*

### Langkah 2 — Jalankan Server Pengembangan

```bash
npm run dev
```

Buka alamat yang muncul di terminal, biasanya `http://localhost:5173`.

### Langkah 3 — Coba Satu Perjalanan Aspirasi (Uji Coba Cepat)

1. Buka beranda di `http://localhost:5173/` atau lihat daftar seluruh halaman di `http://localhost:5173/preview-guide`.
2. Masuk ke **`/aspirasi/baru`**, pilih peran **Masyarakat**, pilih wilayah **Bandung**, lalu kirim contoh laporan fiktif hingga mendapatkan **nomor pelacakan**.
3. Pindah ke **Moderation Center** (`/moderasi`) melalui kontrol preview, masukkan alasan, lalu setujui publikasi laporan tersebut.
4. Buka **Aspirasi Publik** (`/aspirasi`) untuk melihat laporan tampil, lalu buka **Dashboard Instansi** (`/instansi`) untuk mencatat tanggapan simulasi.
5. Kembali ke **Aspirasi Saya** (`/aspirasi/saya`) untuk melihat perubahan status langkah demi langkah. Gunakan tombol **Reset Preview Data** kapan saja untuk mengembalikan data simulasi ke kondisi awal.

<details>
<summary><b>Menjalankan Pengujian Otomatis & Mode Terhubung Supabase</b></summary>

#### Verifikasi Lokal (Typecheck, Lint, Build, Database Contract, dan Playwright)
```bash
cd frontend-preview
npm run typecheck
npm run lint
npm run build
npm run test:database
npm test
```

#### Mengaktifkan Mode Terhubung Supabase
Panduan penerapan skema SQL (`001_integrasi.sql`) dan konfigurasi lingkungan tersedia di [`frontend-preview/supabase/README.md`](frontend-preview/supabase/README.md). Setelah dikonfigurasi, buka rute `/terhubung/dashboard`.

#### Audit Aplikasi Utama Python/Streamlit (Khusus Pemilik Proyek)
Paket dokumentasi ini dirancang untuk digabungkan secara aman ke repo aplikasi Python utama tanpa menimpa kode atau database lama. Ikuti panduan audit baca-saja (*read-only*) di [`docs/prompts/01-audit-read-only.md`](docs/prompts/01-audit-read-only.md) sebelum menjalankan migrasi atau perubahan kode apa pun.

</details>

---

## 8. Arsitektur, Teknologi, dan Struktur Repositori

### Ringkasan Teknologi

| Komponen | Teknologi yang Digunakan | Keterangan |
| :--- | :--- | :--- |
| **Pratinjau Web (`frontend-preview/`)** | React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router 7 | Antarmuka interaktif & responsif lintas desktop/mobile |
| **Visualisasi & Peta** | MapLibre GL, Recharts, Natural Earth SVG (`world-atlas`, `topojson-client`), Motion | Peta wilayah lokal, grafik adaptif, dan jejaring topik |
| **Integrasi Data & Pengujian** | Supabase JS, PostgreSQL (`001_integrasi.sql`), PGlite, Playwright, ESLint | Uji kontrak database terisolasi dan pengujian E2E browser |
| **Target Aplikasi Utama (Blueprint)** | Python, Streamlit, SQLite, YouTube Data API v3, NLP/ML Pipeline | Modular monolith (menunggu audit Fase 0 pada repo lama) |

### Struktur Repositori

```text
.
├── README.md                 # Dokumen pengantar utama ini
├── PRD.md                    # Kebutuhan produk, peran pengguna, dan kriteria penerimaan
├── DESIGN.md                 # Sistem desain, warna, tipografi, dan komponen UI
├── ARCHITECTURE.md           # Arsitektur modular monolith dan kontrak antarlayanan
├── DATABASE.md               # Skema konseptual dan protokol migrasi database aman
├── AI_ML.md                  # Rencana NLP, evaluasi model, FactCheck, dan RAG
├── SECURITY.md               # Kebijakan privasi, redaksi PII, dan ancaman keamanan
├── TESTING.md                # Matriks pengujian dan syarat rilis (release gate)
├── ROADMAP.md                # Tahapan pengembangan (Fase 0 s.d. Fase 9)
├── PROJECT_STATUS.md         # Sumber kebenaran progres aktual dan bukti pengujian
├── CHANGELOG.md              # Catatan perubahan nyata di repositori
├── AGENTS.md                 # Aturan kerja wajib untuk pendamping AI
├── docs/                     # ADR (keputusan arsitektur), laporan redesign, dan prompt audit
├── .agents/                  # Aturan domain dan skill reusable untuk pengembangan
└── frontend-preview/         # Aplikasi web pratinjau interaktif (React + Vite + Supabase SQL)
    ├── src/                  # Kode sumber (landing, community, research, operations, connected)
    ├── supabase/             # Skema migrasi PostgreSQL dan panduan mode terhubung
    ├── tests/                # Tes Playwright E2E dan tes kontrak PGlite
    └── review/               # Galeri dan tangkapan layar verifikasi visual
```

---

## 9. Peta Dokumentasi dan Tahapan Pengembangan

### Dokumen Sumber Kebenaran

Jika Anda ingin mendalami bagian tertentu dari proyek ini, setiap topik memiliki satu dokumen otoritatif:

| Fokus Pembahasan | Dokumen |
| :--- | :--- |
| Tujuan produk, peran, dan daftar kebutuhan (F-01 s.d. F-18) | [`PRD.md`](PRD.md) |
| Panduan antarmuka, token warna, dan aksesibilitas | [`DESIGN.md`](DESIGN.md) · [`frontend-preview/DESIGN.md`](frontend-preview/DESIGN.md) |
| Batas modul, aliran data, dan kontrak layanan | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| Entitas data, perlindungan SQLite, dan protokol migrasi | [`DATABASE.md`](DATABASE.md) |
| Strategi NLP bahasa Indonesia, evaluasi model, dan FactCheck | [`AI_ML.md`](AI_ML.md) |
| Privasi, redaksi PII, autentikasi, dan kepatuhan sumber eksternal | [`SECURITY.md`](SECURITY.md) |
| Strategi pengujian, regresi, dan gerbang rilis | [`TESTING.md`](TESTING.md) |
| Progres aktual dan riwayat perubahan nyata | [`PROJECT_STATUS.md`](PROJECT_STATUS.md) · [`CHANGELOG.md`](CHANGELOG.md) |

### Tahapan Pengembangan (Roadmap Target)

Pengembangan dilakukan bertahap dengan pendekatan *vertical slice* kecil—satu fase baru dapat dilanjutkan setelah fase sebelumnya lolos verifikasi:

1. **Fase 0–1 (Audit & Fondasi):** Audit baca-saja repo Python/SQLite lama, pemetaan struktur nyata, prosedur *backup/restore*, dan isolasi pengujian.
2. **Fase 2 (Inti Aspirasi):** Alur utuh pengiriman aspirasi → penyimpanan aman → moderasi & redaksi PII → pelacakan status oleh warga.
3. **Fase 3–4 (Dataset, NLP & Evaluasi ML):** Kurasi dataset berizin, pedoman anotasi, perbandingan model baseline vs kandidat (TF-IDF/SVM hingga IndoBERT) secara adil dan dapat diulang.
4. **Fase 5 (Analitik Kebutuhan — Target MVP):** Dasbor analitik terverifikasi, pemetaan topik, ekstraksi kebutuhan, dan halaman transparansi data.
5. **Fase 6–8 (Perluasan Berbasis Bukti):** AI FactCheck, AI Assistant berbasis rujukan (*RAG*), pemantauan program pemerintah, portal instansi mitra, informasi publik, dan *social listening* patuh kebijakan sumber.
6. **Fase 9 (Kesiapan Produksi):** Pengujian beban, aksesibilitas, keamanan menyeluruh, simulasi pemulihan data, dan rencana peluncuran.

Detail lengkap urutan kerja dan prioritas risiko tersedia di [`ROADMAP.md`](ROADMAP.md).

---

## 10. Prinsip Keamanan, Privasi, dan Lisensi

- **Privasi Sejak Awal:** Data pribadi warga diminimalkan sejak formulir input, dipisahkan dari tampilan publik, dan disamarkan sebelum analisis atau publikasi. Tidak ada kunci rahasia (*API key*), kata sandi, atau PII asli yang disimpan di repositori Git.
- **Moderasi Netral & Berbasis Kebijakan:** Aspirasi tidak disensor berdasarkan dukungan atau kritik politik. Setiap keputusan moderasi wajib mencantumkan alasan yang tercatat dan menyediakan jalur koreksi.
- **Kejujuran Data & AI:** Sistem tidak mengarang kutipan, tidak menyamarkan data simulasi sebagai data produksi, dan wajib menyatakan *"belum cukup bukti"* jika sumber rujukan tidak memadai.
- **Lisensi:** Lisensi aplikasi utama belum ditetapkan secara terbuka; repositori ini tidak secara otomatis berlisensi *open source*. Atribusi peta geografis Natural Earth tersedia di [`frontend-preview/public/atlas-LICENSE.txt`](frontend-preview/public/atlas-LICENSE.txt). Silakan hubungi pemilik proyek untuk keputusan penggunaan, kerja sama data, maupun publikasi.
