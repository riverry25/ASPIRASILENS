# Panduan Deployment ASPIRASILENS (Vercel Hobby + Render Free + Supabase)

Dokumen ini merangkum konfigurasi deployment lokal yang telah disiapkan untuk arsitektur free tier tanpa mengubah business logic, desain, atau database produksi.

## 1. Arsitektur Produksi

- **Frontend:** Vercel Hobby (`Root Directory: frontend-preview`, Vite SPA + Vercel Function proxy `/api/factcheck/[...path].ts`).
- **Backend AI FactCheck:** Render Free (`Docker`, `Root Directory: ai-factcheck-service`, 512 MB RAM, 1 worker `uvicorn`).
- **Database & Auth:** Supabase existing (`001_integrasi.sql` + opsi migrasi aditif `002_factcheck.sql`).
- **Geospasial:** DEM lokal NASA SRTM (`/ref-02-2/`) pada Beranda; AWS Terrarium DEM + EOX Sentinel-2 Cloudless (CC BY 4.0) pada Dashboard/Kebutuhan.

## 2. Environment Variables (Tanpa Nilai Rahasia)

### A. Render Free (`ai-factcheck-service`)
| Variabel | Wajib | Contoh / Keterangan |
|---|---|---|
| `SUPABASE_URL` | Ya | `https://<project-ref>.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | Ya | `sb_publishable_...` |
| `FACTCHECK_ALLOWED_ORIGINS` | Ya | `https://<domain-vercel>.vercel.app` |
| `FACTCHECK_ALLOW_AUTOTRAIN` | Ya | `false` (gunakan artefak terverifikasi di `models/`) |
| `GOOGLE_FACTCHECK_API_KEY` | Opsional | Kunci Google Fact Check Tools API |
| `YOUTUBE_API_KEY` | Opsional | Kunci YouTube Data API v3 |
| `GEMINI_API_KEY` | Opsional | Kunci Gemini API (grounded verification tambahan) |
| `GEMINI_MODEL` | Opsional | `gemini-2.0-flash` |

### B. Vercel Hobby (`frontend-preview`)
| Variabel | Scope | Wajib | Keterangan |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Publik (Client) | Ya | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publik (Client) | Ya | `sb_publishable_...` |
| `FACTCHECK_BACKEND_URL` | **Server-only** (tanpa `VITE_`) | Ya | URL publik Render (`https://<service>.onrender.com`), diisi setelah Render aktif |
| `VITE_ENABLE_DEVELOPER_ROUTES` | Publik | **Jangan di-set** di Production | Menjaga `/demo/*`, `/review/*`, `/uji/*` tetap tertutup |

**Larangan:** Jangan pernah menaruh `service_role` key, `GEMINI_API_KEY`, `YOUTUBE_API_KEY`, atau `GOOGLE_FACTCHECK_API_KEY` dengan awalan `VITE_`.

## 3. Langkah Deployment Render Free

1. Buka [Render Dashboard](https://dashboard.render.com/) → **New + → Blueprint** (pilih repo GitHub ini, otomatis membaca `render.yaml`) **atau** **New + → Web Service** dengan:
   - **Root Directory:** `ai-factcheck-service`
   - **Runtime:** `Docker` (`Dockerfile`)
   - **Instance Type:** `Free` (512 MB RAM)
   - **Region:** `Singapore`
   - **Health Check Path:** `/health`
2. Isi Environment Variables pada tab **Environment** sesuai tabel §2A.
3. Deploy dan verifikasi `GET https://<nama-service>.onrender.com/health` mengembalikan `200 OK` dengan `"status": "ok"`.

## 4. Langkah Deployment Vercel Hobby

1. Buka [Vercel Dashboard](https://vercel.com/) → **Add New Project** → impor repo GitHub ini.
2. Atur **Root Directory** = `frontend-preview`, **Framework Preset** = `Vite`, **Build Command** = `npm run build`, **Output Directory** = `dist`.
3. Isi Environment Variables pada **Settings → Environment Variables** sesuai tabel §2B (termasuk `FACTCHECK_BACKEND_URL` dari langkah §3).
4. Pastikan `VITE_ENABLE_DEVELOPER_ROUTES` **tidak** diset ke `true` pada environment Production.
5. Deploy Preview terlebih dahulu, uji seluruh rute dan alur, lalu promosikan ke Production.
6. Salin domain produksi Vercel (`https://<domain>.vercel.app`), lalu perbarui `FACTCHECK_ALLOWED_ORIGINS` di Render dengan domain tersebut.

## 5. Konfigurasi Supabase Auth

Di **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:** `https://<domain-vercel>.vercel.app`
- **Redirect URLs:** tambahkan:
  - `https://<domain-vercel>.vercel.app/terhubung/akun`
  - `https://<domain-vercel>.vercel.app/akun`
  - (Opsional untuk preview) `https://*.vercel.app/terhubung/akun`

## 6. Analisis Migrasi `002_factcheck.sql` (Belum Dijalankan)

- **Mengapa diperlukan:** Menyediakan tabel privat `al_core.factcheck_runs`, `al_core.factcheck_evidences`, `al_core.model_registry`, indeks Full-Text Search (FTS `simple`), dan 5 fungsi RPC (`al_factcheck_search_corpus`, `al_factcheck_save`, `al_factcheck_list`, `al_factcheck_detail`, `al_factcheck_review`).
- **Fitur yang bergantung:** Penyimpanan riwayat FactCheck, pencarian FTS korpus internal, antrean tinjauan & koreksi Moderator/Administrator. Tanpa migrasi ini, FactCheck tetap berjalan (memakai fallback pencarian korpus v1 + Wikipedia + Google News), tetapi riwayat tidak tersimpan (`migrationPending: true`).
- **Dampak terhadap `001_integrasi.sql`:** Aditif murni — tidak mengubah atau menghapus tabel/data/RPC dari `001_integrasi.sql`. Seluruh tabel baru memakai default-deny RLS di skema privat `al_core`.
- **Risiko:** `al_factcheck_save` diizinkan untuk `anon` (pengunjung publik) agar pemeriksaan tanpa login bisa tersimpan; tetap dilindungi rate limit 30 req/menit pada backend.
- **Prosedur Rollback (jika diperlukan setelah diterapkan):**
  ```sql
  begin;
  drop function if exists public.al_factcheck_review(uuid, text, text, text);
  drop function if exists public.al_factcheck_detail(uuid);
  drop function if exists public.al_factcheck_list(integer, boolean);
  drop function if exists public.al_factcheck_save(uuid, text, text, text, text, text, text, text, jsonb, jsonb, boolean);
  drop function if exists public.al_factcheck_search_corpus(text, integer);
  drop index if exists al_core.al_core_content_fts_idx;
  drop index if exists al_core.al_core_aspirations_fts_idx;
  drop table if exists al_core.factcheck_evidences;
  drop table if exists al_core.factcheck_runs;
  drop table if exists al_core.model_registry;
  notify pgrst, 'reload schema';
  commit;
  ```
