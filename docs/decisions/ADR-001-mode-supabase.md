# ADR-001 — Mode Supabase pada website AspirasiLens

Tanggal 10 Desember 2026. Pemilik menyetujui implementasi lokal dan persiapan migrasi untuk ditinjau. Penerapan pada proyek Supabase dikelola terpisah.

Mode `/terhubung` memakai Supabase Auth dan PostgreSQL untuk akun, aspirasi, keputusan publikasi, penanganan, profil, notifikasi, artikel, program dan agregat. Mode preview tetap memakai fixture. Tabel `aspirasi_uji` dan aplikasi SQLite lama berada di luar migrasi.

Klien memakai publishable key dan identitas dari Supabase Auth. Fungsi PostgreSQL memeriksa identitas, penugasan wilayah dan peran sebelum mengakses tabel privat. Pemilik menetapkan peran khusus pada UID yang telah diperiksa. Status publikasi berdiri terpisah dari status penanganan. Penambahan status dan riwayat berjalan dalam transaksi yang sama.

Pemilik dapat meninjau [skrip SQL](../../frontend-preview/supabase/001_integrasi.sql), [panduan penerapan](../../frontend-preview/supabase/README.md), dan [pengujian izin dengan PostgreSQL sementara](../../frontend-preview/tests/database.mjs). Pemeriksaan Auth, email dan akses end-to-end di proyek tujuan dilakukan setelah penerapan.
