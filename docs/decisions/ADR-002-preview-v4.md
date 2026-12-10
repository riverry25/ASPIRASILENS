# ADR-002 — Komposisi dan sistem desain V4 untuk preview React

Pada 11 Desember 2026, pemilik menyetujui hasil audit baca-saja frontend dan implementasi V4 di `frontend-preview/`. Referensi resmi desain paket tersebut adalah [AspirasiLens V4](../../frontend-preview/DESIGN.md). Audit aplikasi Python dan SQLite yang lama tetap tercatat terpisah.

V4 memakai kertas hangat dan tinta biru untuk halaman editorial. Peta, dasbor, dan jejaring memakai permukaan gelap dengan penanda sian dan peach. Peta, lapisan, inspektor, serta kontrol waktu disusun bersama. Analisis Kebutuhan berbagi filter wilayah, kategori, tahap dan waktu dalam tiga tampilan. Parameter `tampilan` hanya menentukan presentasi pada rute kebutuhan. Ringkasan berlaku sebagai nilai bawaan.

Rute existing, perhitungan, kontrak Supabase, izin peran, RLS dan penyimpanan dipertahankan. Perubahan MapLibre mencakup palet dan framing atlas. Pengelompokan simpul dan relasi menggunakan algoritma existing. Modul AI mempertahankan penanda simulasi. Bukti browser memakai koleksi demo dan respons uji lokal. [Verifikasi dan pemulihan](../../frontend-preview/review/v4/README.md)
