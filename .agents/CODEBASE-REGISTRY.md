# 🗂️ Katalog & Indeks Kode Terpusat (Codebase Registry: `/core`, `/common`, & `Services`)

> **PANDUAN HEMAT TOKEN UNTUK AI AGENT (MANDATORY WRITE-THROUGH INDEX):**
> 1. **BACA FILE INI DULU SEBELUM NGODING:** Cek tabel di bawah sebelum membuat helper, token, komponen UI, atau service baru.
> 2. **WAJIB UPDATE SAAT MENAMBAH / MENGUBAH / MENGHAPUS:** Sinkronkan baris 1-baris per item pada giliran yang sama.
> 3. **FORMAT HEMAT TOKEN:** 1 baris padat per item tanpa blok kode panjang.

---

## 1. Kategori `/core` — Infrastruktur, Token Desain & Pondasi Aplikasi

| Nama Class / Modul | Lokasi File (`Path`) | Signature Utama (`Method / Getter -> Return`) | Kegunaan Singkat (1 Kalimat) |
| :--- | :--- | :--- | :--- |
| `V3 Base Tokens` | `frontend-preview/src/styles/base.css` | CSS vars `--brand-navy`, `--action`, `--data-blue`, `--deep-navy`, `--mint`, `--canvas`, `--st-*` | Sumber kebenaran palet V3 Civic Intelligence (Calm Editorial Light + `#0B1521` map/graph canvas) dan tipografi global. |
| `Semantic Tokens` | `frontend-preview/src/styles/tokens.ts` | `PRIMARY_DATA_COLOR`, `CATEGORY_COLORS`, `STAGE_COLORS`, `STAGE_ORDER`, `getStageVisual(s)`, `getCategoryColor(c)` | Pemetaan warna semantik status V3, warna data satu hue, dan urutan tahap layanan. |
| `V3 Theme Layer` | `frontend-preview/src/styles/theme-v3.css` | Harmonisasi `.cmd-deck`, `.research`, `.op-workspace`, `.cm` | Menyelaraskan seluruh modul preview dan terhubung ke permukaan tenang terang V3 (gelap khusus peta & graph). |
| `Light App Shell` | `frontend-preview/src/styles/shell.css`, `responsive.css` | `.shell`, `.sidebar`, `.topbar`, `.workspace` | Shell navigasi terang bergaya Linear (`236px`) responsif tanpa overflow pada 320px–1920px. |
| `Supabase API Client` | `frontend-preview/src/connected/api.ts` | `database() -> SupabaseClient`, `rpc<T>(name, args) -> Promise<T>`, `message(err) -> string` | Klien tunggal Supabase Auth + pemanggil fungsi RPC `al_*` dengan sanitasi error. |
| `Preview State` | `frontend-preview/src/state.tsx` | `PreviewProvider`, `usePreview()`, `useMemory<T>(key, init)` | State sesi in-memory untuk mode preview simulasi, role switcher, toast, dan reset. |
| `App Navigation` | `frontend-preview/src/navigation.ts` | `nav`, `authRoutes`, `allowed(entry, role) -> boolean` | Daftar rute, ikon, deskripsi, dan hak akses menu mode preview. |

---

## 2. Kategori `/common/widgets` — Komponen UI Pakai Ulang (Shared UI)

| Nama Komponen / Widget | Lokasi File (`Path`) | Parameter Utama (`Props / Args`) | Kegunaan Singkat (1 Kalimat) |
| :--- | :--- | :--- | :--- |
| `DataPrimitives` | `frontend-preview/src/components/DataPrimitives.tsx` | `StatusBadge({ value })`, `ChartFrame({ title, source, tableRows, ... })`, `CalmEmptyState`, `DataModePill` | Primitif V3 pakai ulang: lencana status berikon, bingkai grafik OWID/ONS dengan tabel aksesibel, dan empty state tenang. |
| `Brand`, `PreviewNotice`, `Overlay` | `frontend-preview/src/components/shared.tsx` | `Overlay({ title, open, onClose, drawer?, children })` | Logo merek, lencana simulasi, dan modal/drawer aksesibel berbasis Radix Dialog. |
| `Button` | `frontend-preview/src/components/ui/button.tsx` | `Button({ asChild?, variant?, size?, ...props })` | Tombol shadcn/ui berbasis CVA + Radix Slot dengan varian primary/outline/ghost. |
| `Atlas` | `frontend-preview/src/landing/Atlas.tsx` | `Atlas()` | Hero Atlas 3D WebGL MapLibre Nusantara (`#0B1521` + `#38B9C5`) dengan fallback SVG & tab Alur NLP. |
| `GeoIntelligenceMap` | `frontend-preview/src/connected/GeoIntelligenceMap.tsx` | `GeoIntelligenceMap({ items, selectedRegion, onSelectRegion, ... })` | Command Deck peta 3D ekstrusi WebGL Indonesia lengkap dengan kontrol layer & time machine. |
| `TopicNetwork` | `frontend-preview/src/connected/TopicNetwork.tsx` | `TopicNetwork({ items, selectedCategory, onSelectCategory, onSelectRegion, ... })` | Jejaring topik semantik (`#0B1521`) 3 mode layout, filter stopword ID diperluas, inspektor, & tabel aksesibilitas. |
| `DatedTrend` | `frontend-preview/src/connected/DatedTrend.tsx` | `DatedTrend({ rows, sourceLabel? })` | Tren harian adaptif: AreaChart satu hue bila >= 2 tanggal, atau strip ringkas 1 baris bila <= 1 tanggal. |

---

## 3. Kategori `/common/utils` — Helper, Formatter, Validator, & Geo Utilities

| Nama Fungsi / Helper | Lokasi File (`Path`) | Signature (`Input Params -> Return Type`) | Kegunaan Singkat (1 Kalimat) |
| :--- | :--- | :--- | :--- |
| `Community Helpers` | `frontend-preview/src/community/data.ts` | `formatDate(d)`, `hasPersonalData(t)`, `suggestedCategory(b)`, `publicItems(items)`, `counts(items, key)` | Formatter tanggal lokal, deteksi pola PII dasar, saran kategori, dan agregasi data preview. |
| `Geo Data & Sources` | `frontend-preview/src/connected/geoData.ts`, `geoSources.ts` | `CITIES`, `rowDate(r)`, `inSnapshot(r, day)`, `exploreUrl(...)`, `aggregateCities()`, `buildGeoSources()` | Utilitas agregasi spasial kota Indonesia dan pembentuk GeoJSON 3D untuk MapLibre. |

---

## 4. Kategori `Services & Repositories` — Layanan Data & Integrasi

| Nama Service / Repo | Lokasi File (`Path`) | Method Utama (`Signature -> Return Type`) | Kegunaan Singkat (1 Kalimat) |
| :--- | :--- | :--- | :--- |
| `Live Data Hooks` | `frontend-preview/src/connected/LiveData.tsx` | `useRead<T>(name, args, version, collection?)`, `useAllPublic(version)`, `stageTone(val)` | Hook pembacaan RPC Supabase (termasuk paginasi koleksi penuh) dan helper tone status. |
| `Collection Reader` | `frontend-preview/src/connected/readCollection.ts` | `readCollection(name, args, isActive) -> Promise<unknown[]>` | Pembaca batch berhalaman untuk mengambil koleksi data publik Supabase secara aman. |
| `Assistant Service` | `frontend-preview/src/research/assistant-service.ts` | `prompts`, `answer(prompt, items) -> Reply` | Layanan jawaban terprogram untuk mode demonstrasi AI Assistant. |
| `NLP Lab Service` | `frontend-preview/src/operations/services.ts` | `analyzeText(input, candidates)`, `modelRegistry`, `nextComment(source, rows)` | Simulator 12 tahap pipeline NLP bahasa Indonesia dan registri model untuk AI Laboratory. |
