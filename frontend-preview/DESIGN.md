---
name: AspirasiLens V4.1
version: 4.1.0
platform: web
colors:
  editorial:
    canvas: "#F4F3EF"
    surface: "#FFFFFF"
    elevated: "#EEEDE8"
    foreground: "#20262D"
    secondary: "#53616E"
    border: "#CBD0D4"
    action: "#235665"
    accent: "#D76D43"
  analysis:
    canvas: "#0C121B"
    surface: "#171F2B"
    elevated: "#232D3B"
    foreground: "#E8EDF3"
    secondary: "#A8B7C8"
    border: "#354150"
    action: "#79C6D0"
    on_action: "#0C121B"
    focus: "#A6D1C0"
  analysis_data:
    mint: "#A6D1C0"
    peach: "#E8B794"
    blue: "#7599D2"
    violet: "#9384C6"
typography:
  family: Inter Variable
  editorial_display_px: [42, 126]
  body_px: [14, 18]
  data_numerals: tabular
spacing_px: [4, 8, 12, 16, 24, 32, 48, 64, 96]
---

# Sistem desain AspirasiLens V4.1

Preview React menetapkan tema editorial pada ruang publik, katalog, dan akun. Dasbor dan Analisis Kebutuhan menggunakan tema analitik dari navigasi hingga kanvas. `src/styles/workspace-theme.css` menetapkan peran warna untuk latar, permukaan, teks, batas, pilihan, fokus, input, tooltip, status, dan grafik. CSS lama menggunakan alias peran yang sama di dalam tema aktif. Warna kategori dan status layanan mengikuti makna yang dipakai dataset, disertai label teks.

| Layar | Komposisi V4.1 |
|---|---|
| Beranda, F-18 | Atlas Nusantara. Judul, CTA dan peta berbagi satu bidang. Pilihan kota menyaring arsip warga. Statistik, jejaring kata, perjalanan naskah, bukti dan sumber mengikuti peta. |
| Shell analitik | Rel 64 px pada keadaan ringkas dan 228 px ketika diperluas. Toolbar 56 px pada desktop. Label tautan tetap tersedia untuk teknologi bantu saat rel ringkas. |
| Dasbor dan peta, F-07 | Dasbor desktop setinggi viewport. Panel filter/lapisan 248 px, MapLibre fleksibel, inspektor 312 px. Di bawah peta ada kendali waktu jika tanggal mendukung. Panel tutup/buka dengan tombol yang bernama dan berpindah menjadi laci pada layar sempit. |
| Grafik dan inspektor | Ringkasan metrik, grafik tanggal, distribusi kategori, tahapan, dan aktivitas ditempatkan menurut konteks. Gunakan label angka langsung atau tabel dan tulis cakupan sumber. Satu kategori tampil sebagai angka. |
| Kebutuhan dan jejaring, F-06/07/08 | Ringkasan, Peta, dan Jejaring berbagi filter URL. Jejaring menyediakan pencarian, fokus simpul, legenda, inspektor, zoom, Pas kanvas, dan alternatif tabel. |
| Aspirasi, F-02/03/12/16 | Mode daftar memakai baris berbatas tipis dan panel bacaan. Ponsel membuka detail melalui daftar. Status, riwayat, dan identitas tetap dekat dengan laporan. |
| Program dan Informasi, F-11/13 | Program memakai register periode, target, dan realisasi. Informasi memakai masthead jurnal, tanggal publikasi, dan naskah. Tampilan kosong mengikuti kebutuhan masing-masing. |
| Transparansi, F-08 | Indeks tahap membuka detail sumber, status proses, dan batas pembacaan data. |
| Akun, F-01/17 | Formulir terhubung berdampingan dengan bantuan hak akses pada desktop. Ponsel menempatkan formulir lebih dahulu. |
| FactCheck, Asisten dan Lab, F-09/10/15 | Simulasi memiliki label dan ruang kerja sesuai tujuan. FactCheck menampilkan sumber, Asisten memusatkan percakapan, Lab memisahkan input, tahapan, dan output. |

## Acuan visual yang diperiksa

[Mapping 20 gambar referensi](review/v41/REFERENCE-MAP.md) menjelaskan keputusan per komponen. [Galeri V4.1](review/v41/index.html) memperlihatkan BEFORE ? REFERENCE ? AFTER untuk setiap layar yang direkam. [Bukti pengujian dan langkah pemulihan](review/v41/README.md) mencatat konfigurasi lokal dan keterbatasannya.
