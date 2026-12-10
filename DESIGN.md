# ASPIRASILENS — Design System v1.0

Untuk preview React, standar yang berlaku adalah [AspirasiLens V4.1](frontend-preview/DESIGN.md). Lingkup persetujuan frontend tercatat di [ADR-002](docs/decisions/ADR-002-preview-v4.md). Koreksi desain dan pemetaan referensi tercatat di [review V4.1](frontend-preview/review/v41/REFERENCE-MAP.md).

Standar target; audit UI lama dahulu. Tidak mengubah tampilan pada fase 0. Gaya modern, institusional, human-centered, independen; tidak menyerupai portal resmi pemerintah. Hindari AI slop: gradient berlebihan, neon, glassmorphism, ikon dekoratif, kartu bertumpuk dan hero abstrak.

## 1. Token desain (satu sumber kebenaran)
| Token | Nilai | Fungsi |
|---|---|---|
| brand-navy | #101F30 | Header, teks judul, identitas |
| brand-teal | #0D9488 | Aksen/visualisasi |
| action-primary | #0F766E | Tombol utama dengan teks putih |
| action-hover | #115E59 | Hover |
| info | #2563EB | Tautan dan info |
| canvas | #F4F6F9 | Background utama |
| surface | #FFFFFF | Panel/permukaan |
| text-primary | #101F30 | Teks utama |
| text-secondary | #475569 | Teks pendukung |
| border | #CBD5E1 | Batas panel/input |
| success | #166534 | Status sukses, latar #DCFCE7 |
| warning | #92400E | Peringatan, latar #FEF3C7 |
| danger | #B91C1C | Error, latar #FEE2E2 |
| neutral | #475569 | Status belum diketahui, latar #F1F5F9 |
| focus | #2563EB | Outline focus |

Teal aksen tidak otomatis cocok sebagai warna teks kecil di putih. Periksa kontras WCAG AA (4.5:1 teks normal, 3:1 teks besar dan elemen UI relevan). Gunakan label/icon bersama warna. Jangan mengubah palet tanpa persetujuan dan ADR.

Typography: Inter, fallback system-ui/sans-serif. H1 32/40 desktop, 26/34 mobile; H2 24/32; H3 18/26; body 15/24; small 13/20; caption 12/18. Berat 400/500/600/700. Angka tabular untuk metrik. Spacing 4/8/12/16/24/32/48/64 px. Radius 8 input/tombol, 12 panel. Shadow ringan hanya jika perlu. Ikon Lucide 16/20/24 px; jika integrasi Streamlit belum mendukung, gunakan padanan konsisten tanpa menambah dependency tanpa izin. Jangan pakai emoji sebagai navigasi utama.

## 2. Layout global
- Public landing: header brand, navigasi ringkas, CTA Sampaikan Aspirasi, penjelasan manfaat, transparansi, footer kontak/privasi/disclaimer. Jangan meniru logo negara/instansi.
- App shell: sidebar desktop usulan 248 px, header 64 px, konten max 1280 px, padding 24–32 px. Sidebar aktif dengan latar teal muda dan teks gelap; kelompok menu publik/pengelola berdasarkan role.
- Breakpoint target: mobile < 640, tablet 640–1023, desktop >= 1024 px. Mobile sidebar menjadi drawer atau navigasi ringkas; grid satu kolom, tabel scroll terkontrol, padding 16 px, tombol sentuh min 44 px. Streamlit dapat membutuhkan adaptasi; jangan memakai selector DOM internal rapuh tanpa alasan dan tes.
- Light mode utama; dark mode opsional setelah semua komponen dan kontras diuji. Seluruh halaman menggunakan shell, token dan komponen yang sama. Gunakan satu file theme/config atau layer style bersama sesuai arsitektur aktual. Jangan menyebar inline CSS per halaman.

## 3. Peta halaman dan pola konten
| Halaman | Pola utama |
|---|---|
| Landing | Hero informatif, CTA, proses, transparansi |
| Ringkasan | Header+CTA, KPI, tren, topik, daftar terbaru |
| Aspirasi publik | Search/filter, list, pagination, detail dengan status |
| Aspirasi saya | Tracking timeline, detail pribadi, koreksi |
| Analisis kebutuhan | Filter global, tren, kategori, wilayah, topik, definisi data |
| FactCheck | Input klaim, status pemeriksaan, evidence list, verdict dan keterbatasan |
| AI Assistant | Percakapan, sumber jawaban, prompt contoh, disclaimer |
| Program pemerintah | Daftar/detail, target/realisasi, indikator, bukti, aspirasi terkait |
| Informasi publik | Editorial list, artikel, sumber dan tanggal |
| Transparansi | Sumber, metodologi, AI performance, keterbatasan, privasi |
| Portal instansi | Antrian lingkup instansi, respons resmi dan timeline |
| Admin Center / AI Lab | Antrian review, tabel, dataset/model registry, metrik dan audit |
| Profil | Akun, preferensi, privasi |

Label menu konsisten: Ringkasan, Aspirasi Publik, Aspirasi Saya, Analisis Kebutuhan, AI FactCheck, AI Assistant, Program Pemerintah, Informasi Publik, Transparansi Data. Halaman belum diimplementasi tidak mengandung fungsi palsu: sembunyikan atau beri label "Belum tersedia" tanpa CTA mati. Menu role tidak menggantikan server authorization.

## 4. Kontrak komponen reusable
Button primary (satu CTA utama per bagian), secondary outline, text link; destructive dengan konfirmasi. Input punya label, helper, error di dekat field; jangan hanya placeholder. Status badge memakai label resmi, bukan warna saja. KPI card: label, angka, unit, periode, definisi, sumber/empty. Data table: header, filter, sorting/pagination, empty; jangan muat seluruh DB. Chart: judul, legend, satuan, periode, denominator, sumber, alternatif tabel, warna stabil. Evidence card: judul sumber, penerbit, tanggal, kutipan, URL, relevansi/keterbatasan. Timeline: status, waktu, actor yang aman, alasan. App alert: ringkas dan tindakan pemulihan. Reuse komponen sebelum membuat yang baru.

## 5. State dan interaksi
Setiap layar memiliki loading, empty, error, success, unauthorized dan disabled (jika relevan). Data 0 berbeda dari tidak tersedia. Jangan gunakan spinner tanpa timeout; berikan retry yang aman. Form tidak kehilangan input ketika validasi gagal; submit dinonaktifkan ketika sedang memproses, idempotency di backend. Grafik dan filter menjaga state konsisten. Animasi 150–250 ms untuk feedback; tidak menghalangi tugas; hormati prefers-reduced-motion. Keyboard, focus terlihat, heading semantik, alt text, label aksesibel.

## 6. Konsistensi bahasa dan data
Bahasa Indonesia jelas; istilah AI dijelaskan. Tanggal tampil lokal Indonesia, sumber waktu eksplisit; format angka Indonesia. Status aspirasi dan verdict mengikuti PRD. Jangan menampilkan probabilitas model sebagai kebenaran. Data dummy harus berlabel "Simulasi" dan terpisah dari produksi. Kartu kosong tidak boleh memunculkan angka palsu. Grafik tidak boleh memotong konteks sehingga menyesatkan.

## 7. Review UI sebelum merge
Bandingkan halaman lama dengan baru; cek token, komponen, navigation, mobile/tablet/desktop, keyboard, kontras, long text, state, role dan error. Gunakan screenshot sintetis tanpa PII; laporkan hasil nyata. Logo saat ini belum disetujui sebagai final; jangan mengganti aset existing tanpa izin.
