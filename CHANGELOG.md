# Changelog — ASPIRASILENS

Catatan perubahan nyata. Milestone target ada di ROADMAP.md, bukan riwayat release ini. Gunakan Added / Changed / Fixed / Security / Deprecated / Removed, sesuai perubahan aktual.

## [Unreleased]
- 10 Desember 2026 · Mode Data terhubung memakai Supabase Auth dan fungsi PostgreSQL untuk alur warga, review publikasi, tindak lanjut instansi, dashboard, profil, notifikasi, artikel dan program. [Paket migrasi dan petunjuk](frontend-preview/supabase/README.md) disiapkan untuk review pemilik.
- 10 Desember 2026 · Aspirasi Publik memiliki pilihan baca tabel uji Supabase pada `/aspirasi?sumber=supabase`. Kontrol simulasi lokal tetap tersedia.
### Added — 2026-12-09 · UI-PREVIEW-01
- Preview React terisolasi untuk desain F-01 hingga F-18 tersedia di `frontend-preview/`. Sebanyak 18 kelompok halaman dan satu panduan reviewer dapat dibuka melalui 23 rute lokal.
- Simulasi mencakup pengiriman aspirasi, moderasi, tanggapan instansi, penelusuran bukti, percakapan, anotasi, evaluasi sintetis, serta reset sesi. Akun, data dan layanan berada di memori browser.
- Typecheck, lint, dan build lulus. Playwright lulus 24/24 di Chrome, termasuk pemeriksaan 23 rute pada lima lebar viewport. Bukti tersedia di [panduan frontend](frontend-preview/README.md) dan [screenshot](frontend-preview/review/screenshots/).
- Cakupan perubahan adalah preview desain. Status audit aplikasi lama dan persetujuan desain produksi tetap menunggu pemilik. Untuk menghentikan preview, hentikan Vite sebagaimana dijelaskan dalam panduan frontend.

### Documentation — 2026-12-09
- Paket blueprint dokumentasi v1.0 disiapkan berdasarkan penjelasan pemilik: PRD, desain, arsitektur, data, AI/ML, security, testing, roadmap, agent rules dan skills.
- Ditambahkan status handoff, prompt audit read-only, dan template keputusan/laporan.
- Belum dipasang atau diuji pada repository MacBook. Tidak ada perubahan kode, database, training, atau release aplikasi yang diklaim.

## Riwayat sebelum blueprint
Belum diinventarisasi. Setelah audit, catat riwayat yang dapat dibuktikan dari Git/dokumen/log dengan sumber; jangan membuat tanggal atau release historis fiktif.

## Format entri berikutnya
- Tanggal dan task/requirement ID.
- Apa yang benar-benar berubah dan alasan.
- File terdampak, migrasi (jika ada), kompatibilitas/rollback.
- Tes aktual dan keterbatasan; link ADR atau report bila ada.
- Release version hanya setelah persetujuan dan verifikasi.
