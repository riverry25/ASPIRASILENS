# ASPIRASILENS — Arsitektur dan kontrak modul

Status: target konseptual, bukan struktur repo yang terverifikasi. Fase 0 harus memetakan file nyata ke modul logis. Pertahankan Streamlit/Python/SQLite sampai kebutuhan migrasi terbukti dan disetujui.

## 1. Arsitektur
Modular monolith: UI → application service → repository/domain/integration → penyimpanan. AI engine dipanggil melalui interface service; UI tidak mengimplementasikan SQL, preprocessing, atau API client langsung untuk fitur baru. Jangan memaksa refactor global untuk mencapai diagram. Ekstraksi seam kecil saat tugas disetujui.

```mermaid
flowchart TD
  UI[Streamlit UI: publik, instansi, admin] --> S[Application services + authorization]
  S --> R[Repositories]
  R --> DB[(SQLite existing)]
  S --> AI[NLP / ML adapters]
  AI --> M[Model registry]
  S --> E[Evidence retrieval / YouTube adapter]
  S --> A[Audit and moderation]
```

## 2. Struktur target logis (nama file tidak dipaksakan)
```
app/            # pages, components, layouts, assets
core/           # config, errors, security, logging
modules/        # auth, aspirations, analytics, factcheck, chatbot,
                # government, institutions, news, moderation
ai/             # preprocessing, classification, sentiment, topic_modeling,
                # extraction, similarity, claim_detection, evaluation
integrations/   # youtube dan sumber bukti
database/      # repositories, migrations, schemas
data/           # dataset berizin, tidak otomatis di-Git
models/         # artefak + metadata
notebooks/      # eksperimen, bukan runtime dependency UI
scripts/        # operasi yang dapat direview
tests/         # unit, integration, e2e
docs/           # audits, decisions, prompts
```

## 3. Kontrak konseptual
| Service | Input | Output dan batas |
|---|---|---|
| Auth | credential/session | principal + role/scope; deny by default |
| Aspiration | principal, payload, idempotency key | ID, status; simpan meskipun NLP gagal |
| NLP | text yang diizinkan, task, model_version | structured result, status, evidence span jika ada |
| Analytics | authorized filter + source/time | aggregate, denominator, freshness, coverage |
| FactCheck | claim + allowed source scope | evidence IDs, verdict, reason, limitations |
| Assistant | authorized question | cited response atau abstain; read-only |
| Program | program ID, authorized update | indikator dan riwayat, provenance |
| Moderation | principal, item, action, reason | keputusan dan audit; tidak overwrite isi asli |
| YouTube adapter | authorized request config | provenance, status/quota, sanitized errors; tidak bypass policy |

Kontrak aktual yang sudah ada ditemukan saat audit. Gunakan DTO/dataclass/typed schema yang sesuai proyek; field, error, timestamp dan ID stabil; dokumentasikan perubahan sebelum implementasi. Standard error: validation, unauthorized, forbidden, not_found, conflict, external_unavailable, internal_error; pesan UI aman, detail teknis tersanitasi. Jangan mengubah API existing tanpa compatibility plan.

## 4. Data flow dan reliability
Validasi + authorization → persist data asli secara atomik → proses redaksi dan NLP yang diizinkan → simpan hasil versioned → moderator review → public projection → dashboard. Penyimpanan payload pribadi harus dibatasi; redaksi sebelum data publik/AI eksternal. Hindari transaksi panjang saat inferensi/HTTP. Jika belum ada worker, gunakan mekanisme sederhana yang dapat diulang dan diuji; pending/failed jelas, tidak membuat antrean palsu. Streamlit rerun tidak boleh memicu pengiriman ulang, training, atau API otomatis tanpa kontrol. Cache per scope, TTL dan versi; tidak cache PII lintas user.

## 5. Konfigurasi dan dependency
Identifikasi entrypoint dan manifest existing. Pin versi berdasarkan hasil audit; dependency baru memerlukan alasan, lisensi, keamanan, ukuran, kompatibilitas dan approval. Konfigurasi lewat environment/secrets yang dikelola; tidak hardcode. Pisahkan dev/test/prod dan DB; test default tidak boleh mengarah ke DB live. Log terstruktur dengan correlation ID tanpa PII. Simpan waktu UTC atau kontrak existing yang terdokumentasi; tampilkan Asia/Jakarta bila sesuai.

## 6. Evolusi teknologi
FastAPI + Next.js/React + PostgreSQL adalah opsi masa depan, bukan persyaratan saat ini. Pertimbangkan bila concurrency, multi-user authorization, deployment atau fleksibilitas UI terhambat dan ada bukti pengukuran. ADR membandingkan manfaat, biaya, risiko migrasi, compatibility, backup dan rollback. Tidak ada microservices pada MVP.
