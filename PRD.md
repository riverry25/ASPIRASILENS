# ASPIRASILENS — Product Requirements Document

Versi blueprint 1.0 | 9 Desember 2026 | Rancangan target; implementasi aktual belum diaudit.

## 1. Identitas
**Judul:** ASPIRASILENS: Platform Partisipasi Masyarakat dan Informasi Publik Berbasis Artificial Intelligence untuk Mendukung Pemantauan dan Evaluasi Program Pemerintah.

**Slogan:** Dari Suara Masyarakat Menjadi Informasi, Bukti, dan Perbaikan.

**Visi:** platform civic technology independen yang mengubah aspirasi tidak terstruktur menjadi informasi kebutuhan, bukti dan evaluasi yang dapat ditelusuri. Bukan kanal resmi pemerintah kecuali ada kerja sama yang sah; bukan pengganti layanan darurat; bukan alat pemeringkatan politik.

## 2. Tujuan dan non-goals
- Masyarakat dapat menyampaikan kritik, keluhan, saran, kebutuhan, pertanyaan, dan apresiasi; mendapat nomor pelacakan dan status jelas.
- NLP/ML mengidentifikasi topik, kategori, sentimen, kebutuhan dan entitas dengan evaluasi nyata.
- Publik melihat agregat, sumber, batas data, dan perkembangan program tanpa membuka data pribadi.
- FactCheck memisahkan klaim, opini, bukti dan ketidakpastian; chatbot menjawab berdasarkan sumber.
- Instansi yang terverifikasi dapat merespons aspirasi sesuai yurisdiksi dan kerja sama.
- Non-goals MVP: migrasi stack penuh, microservices, chatbot yang melakukan aksi otonom, scoring tunggal kinerja pemerintah, klaim data mewakili populasi, publikasi otomatis hasil AI.

## 3. Aktor dan matriks hak akses target
| Aksi | Pengunjung | Warga | Instansi | Moderator | Admin |
|---|---|---|---|---|---|
| Baca konten publik yang disetujui | Ya | Ya | Ya | Ya | Ya |
| Kirim aspirasi / lihat status sendiri | Tidak | Ya | Tidak* | Tidak* | Tidak* |
| Tanggapan resmi | Tidak | Tidak | Hanya lingkup ditugaskan | Tidak | Tidak** |
| Tinjau dan moderasi | Tidak | Tidak | Tidak | Ya, sesuai tugas | Sesuai izin |
| Kelola akun/role/konfigurasi | Tidak | Tidak | Tidak | Tidak | Ya |
| Lihat AI Lab | Tidak | Tidak | Tidak | Sesuai izin | Ya |
| Akses data pribadi | Tidak | Milik sendiri | Minimal sesuai izin | Minimal sesuai kasus | Terbatas, tercatat |

* Jika juga memiliki peran warga yang sah. ** Admin bukan wakil resmi instansi. Semua pemeriksaan akses di server/service, bukan hanya sidebar. Default deny. Peran dan yurisdiksi tidak berasal dari klaim klien.

## 4. Ruang lingkup dan requirement (ID stabil)
| ID | Modul / kebutuhan | Fase | Acceptance minimum |
|---|---|---|---|
| F-01 | Akun dan role | 2 | Login/logout, session aman, akses lintas role/ID ditolak |
| F-02 | Form aspirasi dan tracking | 2 | Validasi, penyimpanan atomik, ID unik, status tetap setelah reload; hanya pemilik melihat detail pribadi |
| F-03 | Moderasi dan privasi | 2 | Publikasi hanya setelah review; redaksi PII, alasan keputusan, jalur koreksi/banding dan audit |
| F-04 | Preprocessing & anotasi | 3 | Data berizin, pipeline reproducible, negasi tidak hilang, dataset berversi |
| F-05 | Klasifikasi dan sentimen | 4 | Bandingkan baseline dan model pada split yang sama; simpan metrik, confusion matrix, versi; fallback jujur |
| F-06 | Topic/similarity/extraction | 5 | Topik ditinjau manusia, duplikat tidak menghapus asli, kebutuhan/entitas punya bukti teks |
| F-07 | Dashboard analitik | 5 | Filter sumber/wilayah/periode/kategori/status konsisten, agregat dari data sah, definisi metrik dan keterbatasan terlihat |
| F-08 | Transparansi data | 2–5 | Metodologi, periode, sumber, jumlah, coverage, keterbatasan, versi model; tidak mengungkap PII |
| F-09 | AI FactCheck | 6 | Klaim terpisah dari opini; sumber nyata, tanggal, kutipan relevan dan verdict beralasan; abstain bila bukti kurang |
| F-10 | AI Assistant | 6 | Jawaban dengan sumber, pembatasan akses, tidak mengarang dan tidak melakukan mutasi langsung |
| F-11 | Program pemerintah | 7 | Target dan realisasi terukur, unit/periode/sumber, aspirasi terkait terpisah dari bukti resmi |
| F-12 | Portal instansi | 7 | Verifikasi instansi, yurisdiksi, respons tercatat; tidak dapat menyensor aspirasi; tanpa kerja sama fitur tidak mengaku resmi |
| F-13 | Informasi publik | 8 | Artikel bersumber, tanggal, editor/review, koreksi, hak cipta |
| F-14 | Social listening | 0 audit, 8 perluasan | Data eksternal terpisah; izin, retensi, dan API policy diverifikasi; rate limit dan error ditangani |
| F-15 | AI Laboratory | 3–5 | Registry dataset/model, perbandingan, evaluasi per kelas, error analysis dan eksperimen dapat diulang |
| F-16 | Admin Center | 2+ | Role/config/moderasi dikelola aman; audit, kontrol akses, ekspor terbatas |
| F-17 | Profil dan privasi | 2 | Pengaturan identitas publik, akses/koreksi data sendiri dan permintaan privasi |
| F-18 | Landing page | 2 | Tujuan, CTA, independensi, informasi cara pakai, aksesibilitas |

MVP = fase 0–5: fondasi, sistem aspirasi, NLP/ML teruji, dashboard dan transparansi. FactCheck, assistant, portal instansi dan berita adalah perluasan setelah fondasi lulus gate.

## 5. Alur aspirasi
Draft lokal opsional → Diterima → Dalam peninjauan → Disetujui untuk publikasi atau Ditahan/Ditolak (alasan, koreksi). Status publikasi independen dari status layanan. Jalur layanan: Diterima → Dalam peninjauan → Diteruskan (hanya jika kanal sah) → Ditanggapi → Ditindaklanjuti → Diselesaikan (bukti atau konfirmasi yang beralasan). Ditanggapi tidak sama dengan selesai. Jika belum ada mitra, tampilkan "Belum diteruskan ke instansi". Pengguna dapat meminta koreksi; reopen tercatat. Semua perubahan status diverifikasi di service dan disimpan bersama actor, timestamp, alasan.

Form: judul, isi, jenis, wilayah yang diketahui (opsional/unknown), bukti opsional, preferensi penyembunyian identitas publik, pemberitahuan privasi. NLP memberi usulan kategori; warga/moderator dapat mengoreksi. Pengiriman harus berhasil meskipun AI tidak tersedia; analisis ditandai pending/failed dan dapat diulang tanpa membuat aspirasi ganda.

## 6. Taksonomi awal (konfirmasi setelah audit/dataset)
Jenis: keluhan, kritik, saran, kebutuhan, pertanyaan, apresiasi. Kategori: infrastruktur, pendidikan, kesehatan, ekonomi/ketenagakerjaan, lingkungan, pelayanan publik, sosial/perlindungan, lainnya/tidak diketahui. Sentimen: positif, netral, negatif; kasus campuran/ambigu masuk review atau label tambahan setelah definisi disetujui. Jenis dan kategori bukan sentimen; jangan samakan kritik dengan negatif secara otomatis. Untuk MVP pilih satu label utama per task dengan pedoman anotasi; label tambahan dapat disimpan terpisah. Jangan mengubah label data lama diam-diam.

## 7. Aturan produk lintas fitur
- Data agregat membedakan aspirasi, komentar sumber luar, item unik, dan pengguna jika memang tersedia; jangan menggabungkan denominator tanpa penjelasan. Wilayah tidak ditebak dari bahasa/nama.
- FactCheck: didukung, bertentangan, bukti sebagian, belum cukup bukti; opini/bukan klaim di luar verdict. Hasil sensitif wajib review; sumber resmi bukan otomatis benar.
- Program: indikator terukur, target/realisasi, periode, sumber, bukti dan kelengkapan; target kosong/0 atau unit tidak cocok tidak menghasilkan persentase. Tidak ada skor kinerja tunggal dari sentimen.
- News: pisahkan berita, opini, informasi resmi dan konten edukasi; hak koreksi dan provenance.
- Admin dan instansi tidak boleh mengubah data asli atau menghapus kritik karena pandangan; moderasi berdasarkan kebijakan konten transparan.

## 8. Persyaratan non-fungsional
Privasi, keamanan, auditability, aksesibilitas, penggunaan mobile, latensi wajar, graceful degradation, backup/restore teruji, reproducibility model. Target performa usulan awal: p95 halaman inti <= 2 detik pada lingkungan uji yang didefinisikan; operasi AI/eksternal memiliki indikator loading, timeout, dan retry terkontrol. Ukur baseline dahulu; target bukan hasil uji. Jangan tampilkan data simulasi seolah produksi. Lihat SECURITY.md, DESIGN.md dan TESTING.md.
