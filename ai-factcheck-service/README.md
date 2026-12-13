# AspirasiLens — AI FactCheck Service (Hybrid NLP + Evidence Verification)

Layanan backend Python FastAPI untuk fitur **AI FactCheck** dinamis pada AspirasiLens.

## Kemampuan Utama
1. **Preprocessing Bahasa Indonesia & Redaksi PII:** Menyamarkan email, NIK 16 digit, dan nomor HP Indonesia serta mempertahankan kata negasi (`tidak`, `bukan`, `belum`, `jangan`, `kurang`, `tanpa`).
2. **Model NLP Terlatih Reproducible (`TF-IDF + Calibrated Linear SVM`):** Memisahkan `factual_claim` / `opinion` / `ambiguous` dan mendeteksi pola bahasa clickbait/pesan berantai (`misinfo_pattern` vs `neutral_claim`). Artefak terverifikasi SHA-256 di `models/registry.json`.
3. **Ekstraktor Input Aman:** Mendukung teks bebas, artikel URL publik dengan validasi DNS/IP anti-SSRF, dan metadata video YouTube via YouTube Data API v3 (khusus sebagai input klaim yang diperiksa, bukan *ground truth*).
4. **Retrieval Multi-Sumber & Verifier Berbasis Bukti:** Mencari bukti pada korpus publik Supabase (`al_factcheck_search_corpus` dengan fallback aman ke RPC v1), Google Fact Check Tools API (opsional), serta verifikasi dengan aturan wajib *abstention* (`Belum Cukup Bukti`) saat bukti tidak memadai.

## Menjalankan Secara Lokal

```powershell
cd ai-factcheck-service
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Secara bawaan, backend otomatis membaca `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` dari `../frontend-preview/.env.local` jika `ai-factcheck-service/.env` belum dibuat. Untuk menambahkan kunci opsional (`YOUTUBE_API_KEY`, `GOOGLE_FACTCHECK_API_KEY`, `GEMINI_API_KEY`), salin `.env.example` menjadi `.env`.

## Melatih Ulang Model NLP dengan Dataset Berizin

```powershell
cd ai-factcheck-service
.\.venv\Scripts\python.exe -m app.nlp.train --dataset data/seed_claim_hoax_id.jsonl --output models --dataset-version seed-id-v1
```

## Menjalankan Pengujian

```powershell
cd ai-factcheck-service
.\.venv\Scripts\pytest.exe tests -v
```
