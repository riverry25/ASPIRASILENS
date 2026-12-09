# ASPIRASILENS — Testing dan Definition of Done

Status: belum ada tes yang dijalankan terhadap repo. Fase 0 hanya audit read-only; perintah berikut adalah standar target setelah izin, bukan instruksi eksekusi langsung.

## 1. Strategi
Unit: preprocessing, normalisasi, redaksi, status transitions, validator, authorization, aggregate math. Integration: service+repository pada SQLite temporary, migrations pada backup terisolasi, mock API/ML failures. UI/E2E: flow utama dan role, keyboard/mobile, empty/loading/error. ML evaluation terpisah dari test aplikasi. Security negative cases wajib. Gunakan framework existing bila layak (pytest/Streamlit AppTest jika sesuai). Jangan instal dependency tanpa approval.

Fixture: sintetis, fixed seed, DB temp per test, fake keys dan mocked network; tidak ada PII atau API live. Test harus gagal cepat bila path DB sama dengan live, bukan hanya percaya env var. Pastikan startup tidak menulis ke DB asli. Jika repo belum memiliki test, usulkan minimal harness setelah audit.

## 2. Matriks acceptance / regression
| ID | Test case utama | Expected |
|---|---|---|
| F-01/16/17 | login/logout, expired session, role bypass, foreign ID, export | deny unauthorized; tidak ada data lintas scope |
| F-02 | submit valid/invalid, reload, double submit, AI unavailable | ID unik, validasi, persist, tidak duplikat, pending analisis |
| F-03 | PII, lampiran, approval/reject/appeal | hanya redacted+approved publik; alasan dan audit |
| F-04 | slang, Unicode, negasi, kosong, PII, deterministic transform | makna negasi dipertahankan; input aman; versioned |
| F-05 | baseline vs model, artifact hilang, labels mapping | metrik nyata, fallback berlabel, tidak crash |
| F-06 | near duplicate, mixed topic, unknown region | tidak hapus data asli; confidence/review jelas |
| F-07/08 | filter, zero/missing, denominator, external source mix | agregat cocok query, tidak mislead, provenance |
| F-09 | supported/contradicted/partial/insufficient, stale source, injected instructions | citations valid, abstain, no fabricated verdict |
| F-10 | question unanswerable, private ID, injection | read-only, no secret, cited answer/abstain |
| F-11 | unit mismatch, target 0/null, progress update | no invalid percent, provenance/history |
| F-12 | unverified institution, jurisdiction mismatch, resolve transition | deny, no false official response, not resolved merely responded |
| F-13 | draft/publish/revise, source missing | review and citation, correction history |
| F-14 | mocked 403/429/timeout, pagination, policy gate | bounded retry, safe errors, no unauthorized processing |
| F-15 | missing evaluation, artifact hash mismatch | no fabricated metrics; reject incompatible model |
| F-18 | navigation mobile/keyboard, CTA, disclaimer | accessible, no dead/fake action |

## 3. Cross-cutting checklist
- DB: before/after row counts and invariants, FK/integrity, transactions, rollback and restore on isolated copy; verify originals unchanged for tests.
- Security: SQL injection, XSS, IDOR, auth scope, upload traversal/malware policy, SSRF, secret leak, PII redaction, cache cross-user, prompt injection.
- UI: token match, 375/768/1440 px viewport examples, keyboard focus, contrast, status labels, long text, mobile tables, real empty/error state. Screenshots sanitized.
- ML: group/duplicate leakage checks, train-only fit, fixed split, metrics per class, error analysis and artifact reproducibility. See AI_ML.md.
- Reliability: mock external fail, retry limits, timeout, no duplicate requests on rerun; measure p50/p95 on defined setup. No fake performance claims.

## 4. Menjalankan dan mencatat tes
Setelah audit konfirmasi command proyek. Contoh kondisional: `python -m pytest -q` bila pytest tersedia dan konfigurasi test terisolasi; lint/type check mengikuti manifest existing. Jangan mengeksekusi perintah yang mungkin menulis ke repo asli/DB saat fase 0. Catat commit/diff context, environment, fixture, command, exit code, passed/failed/skipped, alasan skip, bukti dan known limitations. Jangan mengubah tes untuk menutupi bug tanpa menjelaskan perubahan requirement.

## 5. Release gate
Sebuah requirement berstatus VERIFIED hanya jika acceptance relevan dibuktikan; blocker ditulis sebagai BLOCKED, tes belum dijalankan sebagai NOT RUN. Tidak boleh deploy jika critical/high security issue yang tidak dimitigasi, integritas DB gagal, atau fitur inti gagal. Review owner, migration/backup/rollback, regression, docs, changelog, privacy and monitoring. Status production-ready hanya setelah bukti dan persetujuan. Tidak ada jaminan bebas bug.
