# ASPIRASILENS — Security, Privacy & Data Governance

Target kontrol; belum merupakan sertifikasi keamanan atau kepatuhan hukum. Audit dan verifikasi regulasi/kebijakan terkini sebelum produksi.

## 1. Threat model
Aset: data aspirasi, identitas, lampiran, credentials, API key, bukti, model, audit log. Risiko: unauthorized access/IDOR, SQL injection, XSS, CSRF/session hijack, kebocoran PII, upload berbahaya, prompt injection, abuse/spam, dependency/model supply chain, API quota/cost, insider censorship, kebocoran via cache/export. Mitigasi diuji; gunakan least privilege dan deny by default.

## 2. Secrets dan auth
Gunakan environment/secrets manager sesuai runtime; `.env.example` hanya nama variabel dan placeholder; ignore `.env`, secrets Streamlit, credential files dan backup privat pada Git. Jangan membaca nilai secret untuk audit; cek nama/presence tanpa echo. Jika secret pernah ter-commit, laporkan tanpa menampilkan nilainya; rotasi dan penanganan riwayat dengan izin. Jangan hardcode key atau menaruh pada frontend/log. Auth existing diaudit dulu; jika lokal, password hash adaptif (Argon2id/bcrypt sesuai dependency yang disetujui), bukan plaintext. Gunakan TLS untuk produksi, session expiration/logout, rate limits, secure cookie/CSRF sesuai stack, reset token terbatas. Admin dan instansi perlu verifikasi dan MFA bila memungkinkan. Setiap akses detail, ekspor, mutation, role dan yurisdiksi diperiksa di service; UI hiding tidak cukup.

## 3. Privasi dan data lifecycle
- Minimalkan PII; jangan minta NIK atau lokasi presisi bila tidak perlu. Jelaskan tujuan, dasar pemrosesan, sumber, siapa yang dapat melihat, dan retensi. Anonim publik bukan anonim absolut; jelaskan kepada pengguna.
- Pisahkan data asli restricted, redacted public, dan hasil model; redaksi nomor telepon, email, ID, alamat, nama/entitas sensitif dengan rules/model + review. Jangan menjanjikan anonimisasi sempurna. Tinjau lampiran dan metadata EXIF, nama file, OCR/transkrip sebelum publikasi.
- Enkripsi transport dan storage sesuai risiko, akses DB/backup terbatas. Tidak gunakan PII asli untuk demo/test/training tanpa dasar dan kontrol yang disetujui. Cache session/scope aman; public data tidak memuat private IDs.
- Tetapkan jadwal retensi per sumber dan tujuan, expiry, penghapusan/pseudonimisasi terotorisasi, permintaan akses/koreksi/privasi, dan incident response. Backup dan vector index mengikuti lifecycle; jangan menghapus DB ad hoc. Audit log minimisasi, bukan salinan konten pribadi.
- Review kewajiban UU Pelindungan Data Pribadi Indonesia, aturan sektor, persetujuan, dan perjanjian mitra dengan pihak kompeten sebelum launch; dokumen ini tidak membuktikan kepatuhan.

## 4. Input, upload, dan keamanan aplikasi
Parameterized SQL; validasi panjang/jenis/enum/ID dan authorization; escape HTML, jangan render raw untrusted HTML atau unsafe_allow_html untuk konten pengguna. File upload whitelist jenis/ukuran, cek magic bytes, nama acak, simpan di luar public path, scan malware dan akses per object; hindari path traversal. Tidak fetch URL arbitrer tanpa SSRF protection: hanya HTTP(S), validasi host/IP dan redirect, blok loopback/private/link-local/metadata, batas ukuran/waktu, allowlist bila mungkin. Rate limit submit, auth dan AI; idempotency; pesan error aman.

## 5. Moderasi objektif
Kebijakan konten berdasarkan spam, doxxing, ancaman, pelecehan, konten ilegal dan bukti privasi; bukan dukungan atau kritik politik. Publikasi memerlukan review; keputusan beralasan, role terotorisasi, jalur koreksi/banding dan log. Instansi tidak boleh menghapus kritik atau memodifikasi hasil AI. Klaim sensitif tidak otomatis dipublikasikan. Audit perubahan status dengan actor, item, action, time dan result tanpa PII mentah.

## 6. AI dan sumber eksternal
Treat retrieval/user text as untrusted data. Jangan eksekusi perintah dari sumber atau memberikan secret/system prompt/private records. Filter dokumen sebelum retrieval/generation; evidence link nyata; jawab tidak cukup bukti. Tool chatbot read-only dengan allowlist. Verifikasi provider data handling, lokasi, retensi, dan opt-out sebelum mengirim data. Model artifact hanya dari sumber tepercaya, cek hash/license.

YouTube API existing: audit API key scope, penggunaan endpoint, pagination, quota, errors, source metadata dan retensi. Sebelum refresh, ingestion, training, derived analytics atau publikasi, periksa kebijakan YouTube API terkini dan izin terkait; jangan menganggap data publik bebas dilatih/ditahan. Sumber: https://developers.google.com/youtube/terms/developer-policies dan https://developers.google.com/youtube/terms/api-services-terms-of-service . Jika izin tidak jelas, hentikan penggunaan tersebut dan pisahkan dari aspirasi langsung. Audit awal tidak melakukan live request.

## 7. Incident dan release gate
Jika menemukan kebocoran/akses tidak sah: hentikan aksi berisiko, jangan sebar PII, dokumentasikan bukti tersanitasi, informasikan pemilik, rencanakan containment/rotasi/recovery serta kewajiban pemberitahuan yang berlaku. Jangan memperbaiki destruktif tanpa izin. Sebelum release: auth/IDOR tests, secret scan yang redacted, dependency review, backup restore, upload/SSRF/prompt injection tests, privacy/retention review, monitoring dan rollback. Lihat TESTING.md.
