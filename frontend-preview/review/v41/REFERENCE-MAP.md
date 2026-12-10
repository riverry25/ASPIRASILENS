# Referensi dan rencana V4.1

Baseline berasal dari working tree V4 setelah hasil terverifikasi pada 11 Desember 2026. Chrome mengulang rute pada viewport dan fixture yang sama. Tujuan koreksi mencakup F-01/02/06/07/08/09/10/11/13/15/17/18 dalam preview. Implementasi menyentuh komposisi Shell dan Connected, dasbor publik dan terhubung, panel geografis, eksplorasi kebutuhan, beranda, katalog, dan CSS semantik. Rute, data, otorisasi, mesin peta, serta pembentukan relasi tetap menggunakan kontrak existing.

| Referensi | Temuan visual | Komponen dan keputusan V4.1 |
|---|---|---|
| R01 Mapbox jalan | Peta tetap memimpin saat penyaring terbuka | Panel filter kiri dan kanvas tanpa kartu luar |
| R02 Mapbox editor terang | Lapisan diurutkan seperti daftar, properti terpisah | Kelompok penyaring data dan sakelar lapisan |
| R03 Mapbox batas | Mode geometri punya keadaan terpilih dan legenda kecil | Pemilih 3D, 2D, Intensitas dan legenda peta |
| R04 Palantir Foundry | Headline dan keterangan lateral mengapit visual besar | Grid editorial beranda dan panel autentikasi |
| R05 Palantir poster | Bidang aksen hangat menetapkan ritme antarbagian | Aksen editorial pada panel beranda dan provenance |
| R06 Palantir beranda | Spasi luas dan bobot teks sedang mendahului visual | Masthead V4.1 dan atlas dominan |
| R07 Bloom beranotasi | Pencarian, legenda dan alat mengapit pusat graf | Toolbar pencarian dan inspektor jejaring |
| R08 Bloom menu | Pemilihan simpul membuka tindakan terkait simpul | Seleksi, tindakan yang sudah didukung, dan pembingkaian tampilan |
| R09 Aura | Kanvas utama terhubung dengan shell analitis | Eksplorasi jejaring satu ruang dengan daftar aksesibel |
| R10 Kepler ekstrusi | Batang hangat kontras pada batas geografis yang redup | Basemap MapLibre dan aksen peach untuk wilayah terpilih |
| R11 Kepler Barcelona | Sakelar dan warna menunjukkan status lapisan | Daftar sakelar ringkas dengan keadaan aktif |
| R12 Kepler aliran | Titik menonjol atas garis beropasitas rendah | Legenda relasi dan pemisahan visual garis dari simpul |
| R13 OWID Explorer | Filter lintas mode, legenda, periode, sumber dan tabel | Mode kebutuhan, angka berlabel dan alternatif tabel |
| R14 Linear | Rel navigasi punya dua permukaan netral dan inbox rapat | Shell editorial/analitik, rel ringkas, dan daftar aspirasi berbatas garis |
| R15 Foursquare | Kontrol kiri bersebelahan dengan kanvas luas | Panel analitis 248 px dan toolbar kamera mengambang |
| R16 Kepler Singapura | Geometri tema malam dan batas wilayah halus | Palet basemap dan garis batas yang mengikuti semantik peta |
| R17 Kepler waktu | Kontrol waktu melekat di bawah kanvas | Timeline dan grafik hanya saat tanggal mendukung |
| R18 Kepler mockup | Visual perangkat lunak terbentang di bidang editorial | Bingkai atlas dan preview graf beranda yang luas |
| R19 panel grafik | Ringkasan terintegrasi di kanan dan peta setinggi ruang kerja | Inspektor 312 px dengan panel status, kategori, dan aktivitas |
| R20 panel grafik | Berkas lokal identik dengan R19 | Referensi komposisi bersama, termasuk grafik ringkas dengan judul dan sumber |

Tema editorial meliputi partisipasi, katalog, jurnal, dan akun. Tema analitik meliputi seluruh shell dasbor dan kebutuhan. Desktop memakai tiga lajur dan komponen pengolah waktu di bawah peta. Tablet dan ponsel mengakses panel melalui kontrol lipat. Grafik harus menunjukkan angka yang bersumber serta alternatif pembacaan data.

Risiko utama meliputi fokus saat panel dibuka, terputusnya filter URL, penataan ulang kanvas MapLibre, keterbacaan tooltip dan nilai kosong. Penerimaan mencakup perbandingan BEFORE → REFERENCE → AFTER, browser, ukuran 1920 × 1080, 1440 × 900, 1280 × 800, tablet, ponsel, build, lint, typecheck, aksesibilitas, dan regresi. Pemulihan memakai salinan V4 sebelum perubahan dan pembalikan diff V4.1 secara terarah.
