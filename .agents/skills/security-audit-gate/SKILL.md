---
name: security-audit-gate
description: Comprehensive security audit gate covering OWASP Top 10 Web, OWASP MASVS Mobile, hardcoded secret scanning, dependency vulnerability checks, and Trail of Bits differential code review. Use before merging pull requests, prior to production deployment, or during security assessments.
---

# Security Audit Gate (Trail of Bits & OWASP Standards)

Panduan operasional dan *security gate* otomatis untuk coding agent dan tim pengembang. Menerapkan metodologi pembuktian berbasis bukti (*evidence-led verification*) dari Trail of Bits, OWASP Top 10 (Web), serta OWASP MASVS (Mobile Application Security Verification Standard).

---

## 1. Filosofi & Alur Kerja Security Gate (5-Phase Pipeline)

Semua kode yang akan dimerge ke branch utama atau dirilis ke produksi **WAJIB** melalui 5 tahap audit berurutan:

```
┌─────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│ 1. Secrets Scan │ ──► │ 2. Dependencies  │ ──► │ 3. SAST & Semgrep│
└─────────────────┘     └──────────────────┘     └──────────────────┘
                                                           │
                                                           ▼
┌─────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│  5. Gate Verdict│ ◄── │ 4B. MASVS Mobile │ ◄── │  4A. OWASP Web   │
│ (BLOCK / PASS)  │     │   (Jika Mobile)  │     │   (Jika Web/API) │
└─────────────────┘     └──────────────────┘     └──────────────────┘
```

> [!IMPORTANT]
> **Prinsip Trail of Bits:** *"Refute findings before reporting."*  
> Jangan laporkan temuan spekulatif tanpa bukti path eksekusi nyata (*exploit path*). Verifikasi apakah input yang tidak terpercaya benar-benar mencapai *sink* rentan tanpa sanitasi/validasi.

---

## 2. Fase 1: Hardcoded Secrets & Credentials Scan

Pastikan tidak ada kredensial, private key, database URI, atau personal access token yang tercatat dalam riwayat Git maupun file source code.

### A. Pola yang Wajib Diblokir
- AWS Access Key (`AKIA[0-9A-Z]{16}`)
- GitHub Personal Access Token (`ghp_[0-9a-zA-Z]{36}`)
- Private Key (`-----BEGIN (RSA|EC|OPENSSH|PRIVATE) KEY-----`)
- Database Connection String dengan password (`postgres://user:password@host/db`)
- JWT Secret atau Symmetric Encryption Key yang di-hardcode dalam kode
- Firebase Admin SDK Service Account JSON

### B. Perbedaan Kritis: Client Identifier vs Server Secret
| Tipe Kredensial | Lokasi yang Diizinkan | Boleh di Binary / Frontend? |
|---|---|---|
| **Private Backend API Secret** (Stripe Secret, DB Pass) | Environment Variable / Vault Server | ❌ **DILARANG KERAS** |
| **Client Identifiers** (Firebase Web API Key, Maps SDK) | Config / Environment Client | ✅ Diperbolehkan dengan App Check / Domain Restriction |
| **OAuth Client Secret** (Google / Apple Sign-in) | Backend Server / Cloud Function | ❌ **DILARANG di Client** |

### C. Perintah Scan Otomatis
```bash
# Scan dengan Gitleaks (jika terpasang)
gitleaks detect --source . --verbose --no-git

# Scan alternatif dengan ripgrep pola regex cepat
rg -n -i "(api[_-]?key|secret|password|access[_-]?token|private[_-]?key)\s*[:=]\s*['\"][^'\"]{8,}['\"]" \
  --glob "!*.lock" --glob "!*.csv" --glob "!*.json"
```

---

## 3. Fase 2: Dependency & Supply Chain Risk Audit

Pemeriksaan library pihak ketiga terhadap database CVE terbaru (NVD / GitHub Advisory).

| Ekosistem | Perintah Audit | Toleransi Maksimal |
|---|---|---|
| **Node.js / Web** | `npm audit --audit-level=high` | 0 Critical, 0 High |
| **Python** | `pip-audit -r requirements.txt` | 0 Critical, 0 High |
| **Dart / Flutter** | `flutter pub outdated` | Periksa CVE paket eksternal |
| **Container / FS** | `trivy fs --severity HIGH,CRITICAL .` | 0 Critical |

---

## 4. Fase 3: Static Analysis & Semgrep Rules

Gunakan aturan Semgrep untuk mendeteksi *insecure defaults* dan anti-pattern:

```yaml
# .semgrep/security-rules.yaml
rules:
  - id: hardcoded-jwt-secret
    pattern: jwt.sign(..., "...", ...)
    message: "Dilarang menggunakan string hardcoded sebagai JWT secret."
    languages: [javascript, typescript]
    severity: ERROR

  - id: disable-cors-wildcard
    patterns:
      - pattern: cors({origin: "*", credentials: true})
    message: "CORS wildcard '*' bersamaan dengan credentials: true membuka celah CSRF."
    languages: [javascript, typescript]
    severity: ERROR

  - id: flutter-insecure-storage
    pattern: SharedPreferences.getInstance()
    message: "Jangan simpan auth token atau data sensitif di SharedPreferences. Gunakan flutter_secure_storage (Keychain/Keystore)."
    languages: [dart]
    severity: WARNING
```

Jalankan audit:
```bash
semgrep scan --config auto .
```

---

## 5. Fase 4A: Checklist Audit OWASP Top 10 (Web & Backend)

Beri tanda centang sebelum rilis web/API:

- [ ] **A01: Broken Access Control:**
  - Setiap endpoint memeriksa otorisasi berbasis sesi/token server (bukan hanya trust pada ID di payload/URL).
  - CORS dikonfigurasi eksplisit (tidak menggunakan wildcard `*` dengan kredensial aktif).
- [ ] **A02: Cryptographic Failures:**
  - Semua traffic dipaksa HTTPS (HSTS header diaktifkan dengan `max-age=31536000`).
  - Password di-hash menggunakan algoritma modern: Argon2id atau bcrypt dengan work factor memadai.
- [ ] **A03: Injection:**
  - Query database wajib menggunakan parameterized queries / ORM prepared statements (bebas dari SQLi raw concatenation).
  - Sanitasi input dan escaping output untuk mencegah XSS.
- [ ] **A04: Insecure Design:**
  - Rate limiting diaktifkan pada endpoint autentikasi (`/api/login`, `/api/reset-password`).
  - Pencegahan brute force dan timing attack pada validasi kredensial.
- [ ] **A05: Security Misconfiguration:**
  - Security headers lengkap: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.
  - Stack trace dan pesan error internal backend tidak diekspos ke client publik.
- [ ] **A10: Server-Side Request Forgery (SSRF):**
  - URL eksternal yang diunduh backend divalidasi terhadap IP privat (blokir `127.0.0.1`, `169.254.169.254`, subnet internal `10.0.0.0/8`, `192.168.0.0/16`).

---

## 6. Fase 4B: Checklist Audit OWASP MASVS (Mobile: Flutter / iOS / Android)

Pemeriksaan khusus aplikasi mobile:

- [ ] **MASVS-STORAGE (Penyimpanan Aman):**
  - Token autentikasi, Refresh Token, dan kredensial pengguna disimpan via **Keychain** (iOS) dan **EncryptedSharedPreferences / Android Keystore** (Android).
  - Dilarang menyimpan data PII di SQLite mentah, SharedPreferences tanpa enkripsi, atau NSUserDefaults.
  - Backup OS dinonaktifkan untuk data sensitif (`android:allowBackup="false"`).
- [ ] **MASVS-CRYPTO (Kriptografi):**
  - Menggunakan algoritma standar industri (AES-256-GCM, RSA-2048+, SHA-256).
  - Tidak membuat cipher kustom atau menggunakan MD5/SHA1 untuk integritas data keamanan.
- [ ] **MASVS-AUTH (Autentikasi & Session):**
  - Session timeout diberlakukan di sisi server.
  - Fitur biometrik memvalidasi CryptoObject / Keychain access control (bukan sekadar boolean return).
- [ ] **MASVS-NETWORK (Keamanan Jaringan):**
  - Cleartext HTTP dinonaktifkan total (`NSAllowsArbitraryLoads = false`, `android:usesCleartextTraffic="false"`).
  - Terapkan SSL Pinning / Certificate Pinning untuk domain API utama aplikasi keuangan/kritis.
- [ ] **MASVS-PLATFORM (Interaksi Platform & Deep Link):**
  - Deep links & App Links / Universal Links memvalidasi skema dan parameter untuk mencegah intent injection.
  - WebView menonaktifkan `allowFileAccess`, `allowContentAccess`, dan membatasi `JavaScriptCanOpenWindowsAutomatically`.
- [ ] **MASVS-CODE (Obfuscation & Integrity):**
  - R8 / ProGuard diaktifkan pada build release Android (`minifyEnabled true`, `shrinkResources true`).
  - Simbol debug dilucuti (strip symbols) dari release binary.

---

## 7. Fase 5: Keputusan Gate (Verdict)

Kriteria **BLOCKING** (Rilis ditolak sampai diperbaiki):
1. Ditemukan secret/kredensial nyata pada git staging atau branch.
2. Terdapat kerentanan `CRITICAL` atau `HIGH` pada audit dependency.
3. SQL Injection atau Broken Access Control teridentifikasi tanpa mitigasi.
4. Token sesi mobile disimpan dalam format plaintext.
5. Cleartext HTTP diizinkan di aplikasi mobile produksi.
