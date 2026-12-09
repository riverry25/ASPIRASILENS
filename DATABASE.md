# ASPIRASILENS — Data contract dan SQLite safety

Status: skema nyata belum diperiksa. Semua nama di bawah konseptual; bukan SQL migration. Database yang sudah ada wajib dipertahankan. Privasi/retensi yang sah tetap berlaku; penghapusan yang diwajibkan harus lewat prosedur resmi, bukan ad hoc.

## 1. Audit read-only
Temukan path DB dari konfigurasi tanpa menampilkan rahasia; catat file, ukuran, schema version, mode WAL, sidecar dan entrypoint yang mengaksesnya. Jangan menebak path, membuat file DB kosong, melakukan checkpoint, VACUUM, schema change atau seed. Gunakan koneksi SQLite URI `mode=ro` + `PRAGMA query_only=ON` bila dapat dipastikan aman; jika DB aktif/WAL, read-only bisa membutuhkan sidecar atau kondisi tambahan. Jika tidak dapat dijamin tanpa write, stop dan laporkan; jangan gunakan immutable terhadap live DB. Jangan membuka DB asli dengan GUI yang mungkin memodifikasi.

Inspect metadata: `sqlite_master` / `sqlite_schema`, `PRAGMA table_info`, `foreign_key_list`, `index_list`, `user_version`, `foreign_key_check`, `quick_check` bila aman/layak, aggregate count dan null/duplicate count tanpa baris personal. Untuk identifier dinamis gunakan whitelist hasil schema dan quoting yang benar. Jangan tampilkan contoh isi mentah. Jangan menjalankan aplikasi pada DB asli sebelum side effect startup diketahui.

## 2. Entitas target
| Entitas | Field logis / relasi inti |
|---|---|
| users, roles | ID, role/scope, credential hash jika auth lokal, status |
| aspirations | ID, owner (jika ada), source_id, title/body restricted, type, region, publication/workflow status, timestamps |
| aspiration_status_history | aspiration_id, from/to, actor, reason, time |
| categories, regions | stable code, display name, active flag |
| attachments | aspiration_id, opaque storage ref, type, size, scan status, access scope |
| nlp_results | aspiration_id, task, model_version, prediction, score semantics, run ID, review status, time |
| data_sources | origin, retrieval time, license/permission, retention/expiry, source type |
| datasets | version, manifest/hash, provenance, labels, split definition, permission |
| model_versions | task, artifact ref/hash, training config, dataset version, status |
| model_evaluations | model_version, split, metrics, confusion matrix/artifact ref |
| factcheck_claims | source item, normalized claim, checkability, time/context |
| factcheck_evidence | claim_id, URL, publisher/date, retrieved_at, evidence excerpt/ref |
| factcheck_results | claim_id, evidence set, verdict, reason, limitations, reviewer/version |
| government_programs | program ID, institution, scope, period, source |
| program_indicators | program ID, unit, definition, target, baseline, period |
| program_progress | indicator ID, actual, observed_at, evidence/source, reviewer |
| institutions | ID, verification status, jurisdiction, cooperation status |
| institution_responses | institution ID, aspiration ID, official response, actor/time |
| news_articles | author/editor, source refs, status, publish/revision date |
| moderation_logs | item ID, decision, reason, actor, timestamp, appeal link |
| audit_logs | correlation ID, action, actor ref, item ref, outcome/time; no secrets |

Original content, public redacted projection and model outputs are separate logical representations. Retain source lineage, not duplicated unrestricted raw PII. Rerun model creates a new result version; correction is attributed; one approved active result per task if needed. Define FK/index/unique constraints after audit; status history append-only subject to privacy rules. Public aggregate suppresses small cells according to approved policy.

## 3. Migration protocol (only after separate approval)
1. Map old→new fields, FK, defaults, compatibility, data counts, and downstream consumers. Prefer additive changes, not destructive rename/drop.
2. Plan backup path outside public/Git; use SQLite online backup API or approved consistent snapshot (do not copy only main file of live WAL DB). Restrict permissions; record checksum and counts.
3. Verify restore on isolated path. Test migration on backup/synthetic copy, run integrity and FK checks, row counts and business invariants; test repeat-run and failure rollback. Never test restore by overwriting live DB.
4. Present diff SQL, impact, expected duration/lock, rollback/forward repair, and results; obtain explicit approval for actual migration. If irreversible, separate approval and risk plan required.
5. Execute transaction where supported, check integrity/counts and service regression. On error stop, preserve evidence, use approved recovery. Don't automatically restore over newer writes; consider data since snapshot.
6. Record migration version, actual results, rollback, and update DATABASE.md/CHANGELOG. Backups follow retention and access controls.

## 4. Data lifecycle
No production PII in fixtures, logs, exports or Git. Parameterize queries, validate authorization at repository/service boundary, set FK enforcement for write connections after compatibility review. Retention policy per data source; externally sourced data may require refresh/delete/consent. Unknown permissions block ingestion/training/publication, not just mark as optional. Do not assume existing data can be retained indefinitely. Handle legal privacy requests using approved documented workflow with safe deletion/pseudonymization and audit minimization.
