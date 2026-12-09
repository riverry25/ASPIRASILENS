# ASPIRASILENS

**Dari Suara Masyarakat Menjadi Informasi, Bukti, dan Perbaikan.**

Platform partisipasi masyarakat dan informasi publik berbasis AI untuk mendukung pemantauan dan evaluasi program pemerintah. Independen, objektif, transparan, berbasis bukti. Bukan kanal resmi pemerintah kecuali kemitraan terverifikasi.

## Status sekarang
Blueprint dokumentasi v1.0 (9 Desember 2026). Proyek dilaporkan sudah memakai Python, Streamlit, SQLite dan YouTube Data API v3. Rule-based/semantic lexicon masih baseline, bukan IndoBERT fine-tuned. Belum ada audit repo langsung, hasil uji atau metrik terverifikasi. Lihat [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Instalasi paket dokumentasi ini (MacBook)
1. Ekstrak ZIP ke folder terpisah. File ZIP berisi dokumentasi saja, bukan aplikasi.
2. Buka `~/Downloads/AspirasiLens` di Finder/Antigravity. Periksa apakah nama file yang sama atau folder `.agents` sudah ada. Pada Finder, Cmd+Shift+. menampilkan hidden files/folders. Di macOS nama file bisa case-insensitive.
3. Jika ada README/AGENTS atau dokumen/rule/skill existing, **jangan replace**. Simpan versi lama secara aman di luar repo publik dan bandingkan/merge manual setelah review; jangan otomatis menyalin semua. Khusus `.agents`, gabungkan hanya file baru yang tidak konflik. Jika tidak ada konflik, salin isi paket ke root (bukan folder bersarang). Jangan menyalin/menimpa DB atau kode (paket tidak memuat keduanya).
4. Buka workspace root yang tepat di Antigravity. Pastikan AGENTS.md dan skills terlihat/terbaca. Kirim prompt dari [docs/prompts/01-audit-read-only.md](docs/prompts/01-audit-read-only.md). Jangan izinkan agent memperbaiki temuan audit sebelum review.
5. Simpan laporan audit secara terkontrol setelah approval; perbarui status dan dokumen sesuai fakta. Jika paket bentrok dengan dokumentasi existing, minta owner menyelesaikan konflik sebelum implementasi.

## Menjalankan aplikasi (setelah audit)
Path yang dilaporkan: `~/Downloads/AspirasiLens`. Entry point, versi Python, dependency manifest, environment variables dan path DB aktual **belum diketahui**. Audit harus menemukan perintah asli, bukan menebak `app.py` atau membuat DB baru. Setelah verifikasi, dokumentasikan langkah setup virtualenv, dependency install sesuai manifest, konfigurasi secret melalui env, database path, launch command, test command dan troubleshooting. Jangan menjalankan installer/startup sebelum audit approval atau bila bisa memutasi DB asli. Contoh bentuk perintah setelah disetujui: `python -m streamlit run <entrypoint-terverifikasi>` (ganti placeholder, bukan perintah siap jalan). Test hanya pada DB terisolasi.

## Peta dokumentasi
- [PRD.md](PRD.md): tujuan, role, requirements dan acceptance.
- [DESIGN.md](DESIGN.md): token, UI, komponen, navigasi.
- [ARCHITECTURE.md](ARCHITECTURE.md): target modular monolith dan kontrak.
- [DATABASE.md](DATABASE.md): schema konseptual, backup dan migrasi aman.
- [AI_ML.md](AI_ML.md): NLP, dataset, eksperimen, FactCheck dan RAG.
- [SECURITY.md](SECURITY.md): privasi, auth, sumber, keamanan.
- [TESTING.md](TESTING.md): test matrix dan release gate.
- [ROADMAP.md](ROADMAP.md): fase, MVP dan prioritas.
- [AGENTS.md](AGENTS.md): aturan wajib AI agent.
- [SKILLS.md](SKILLS.md): skill reusable.
- [PROJECT_STATUS.md](PROJECT_STATUS.md): tugas aktif dan bukti.
- [CHANGELOG.md](CHANGELOG.md): perubahan yang benar-benar terjadi.

Folder `.agents/rules/` memuat aturan domain; `.agents/skills/` memuat prosedur skill. `docs/prompts/` memuat prompt siap salin, `docs/audits/` dan `docs/decisions/` memuat template. Format aturan/skill mengikuti dokumentasi resmi Antigravity (https://antigravity.google/docs/rules/, https://antigravity.google/docs/skills/); verifikasi discovery pada versi terpasang. Tidak ada file runtime, script executable, model, secret atau database dalam paket ini.

## Workflow
Audit → persetujuan → rencana kecil → implementasi → tes terisolasi → review diff → update status/changelog. Jangan mengubah kode tanpa audit, jangan menghapus data. Lisensi aplikasi belum ditetapkan; jangan menganggap repo open source. Data eksternal mengikuti izin sumber dan kebijakan masing-masing. Hubungi pemilik proyek untuk keputusan scope, data, dan publikasi.
