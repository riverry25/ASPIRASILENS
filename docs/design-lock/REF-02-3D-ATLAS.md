# REF-02 DESIGN LOCK — AspirasiLens 3D Topographic Atlas

> **Status:** Menunggu persetujuan akhir pemilik proyek untuk penguncian permanen (*Final Verification Passed — 0 Errors*).  
> **Posisi Eksperimen:** Terisolasi pada branch `fix/design-quality-audit` di `frontend-preview/public/ref-02-3/`. Belum digabung ke produksi dan belum melangkah ke REF-03.

---

## 1. Approved Visual Baseline
Arah visual **REF-02.3** diterima sebagai baseline visual resmi atlas topografi 3D AspirasiLens dengan karakteristik yang dikunci:
- Atlas layar penuh imersif tanpa kotak kartu, gradien dekoratif, atau efek futuristik.
- Relief topografi plester gading matte hangat berbasis NASA SRTM di atas laut biru pucat yang tenang.
- Siluet kepulauan alami tanpa dinding ekstrusi vertikal buatan.
- Dua tingkat detail aktif (`LOD0` nasional & `LOD1` regional), judul 2 baris seimbang (`SUARA WARGA` / `DALAM SATU PETA`), mode Presentasi & Eksplorasi, Inspektor Geografis, penanda laporan kontekstual, preset kamera terpadu, serta dok kontrol tunggal.

## 2. Git Revision
- **Branch:** `fix/design-quality-audit`
- **Commit Baseline:** `ff540845522103aeb0875e1163b22db82dca75d3` (dengan perubahan terisolasi REF-02.3 belum di-commit agar menunggu persetujuan pemilik)

## 3. Relevant Source Files
### A. Lapisan Mesin Render 3D (Terkunci oleh REF-02)
- `frontend-preview/public/ref-02-3/terrain-ref023-engine.js` — Mesin WebGL heightfield, shader plester gading, bayangan pesisir 2D bebas garis diagonal, *dual-texture adaptive LOD*, proyeksi marker, dan kamera.
- `frontend-preview/public/ref-02-2/indonesia-dem-lod0.png` — Raster DEM 16-bit nasional (`1024×400`).
- `frontend-preview/public/ref-02-2/indonesia-dem-lod1.png` — Raster DEM 16-bit regional (`2048×800`).

### B. Lapisan Presentasi & UI (Boleh Disempurnakan di REF-03 Tanpa Mengubah Mesin 3D)
- `frontend-preview/public/ref-02-3/atlas.html` — Struktur halaman atlas interaktif & fallback 2D.
- `frontend-preview/public/ref-02-3/ref023-ui.css` — Tipografi, tata letak dok, inspektor geografis, dan aturan responsif.
- `frontend-preview/public/ref-02-3/ref023-app.js` — Koordinasi mode Presentasi/Eksplorasi, 5 lapisan data, legenda, dan fallback 2D.
- `frontend-preview/public/ref-02-3/index.html` — Galeri perbandingan REF-02.2 vs REF-02.3.

### C. Skrip & Baseline Verifikasi Regresi
- `frontend-preview/scripts/verify-ref02-lock.mjs` — Suite verifikasi otomatis Playwright/Chrome.
- `docs/design-lock/baselines/ref-02/` — Baseline screenshot stabil dan `verification-report.json`.

## 4. Geographic Data Sources & Licenses
- **Elevasi (DEM):** NASA SRTM melalui AWS Open Data Mapzen/Tilezen Terrarium (`z=6`, 50 tile publik `s3.amazonaws.com/elevation-tiles-prod/terrarium`), digabung menjadi PNG 16-bit self-hosted. Elevasi maksimum terukur pada raster: `4.420 m` (Jayawijaya).
  - `indonesia-dem-lod0.png`: `1024×400` px, `235.362` byte, SHA-256 `f807a208f26dde457d591c6f0b971292ccd6d5b788139fa124c08f6ee6263834`
  - `indonesia-dem-lod1.png`: `2048×800` px, `858.946` byte, SHA-256 `93cc466ff25d330ac8b859ce4c661cb2e411dddfd4fd183098a14c65d4800441`
- **Batas Pantai & Mask Administratif:** Natural Earth 1:10m (Domain Publik), dibatasi pada cakupan administratif Indonesia (`isIndonesia: true`).
- **Integritas Geografis:** Tidak ada noise gunung prosedural; wilayah pulau bersama (Kalimantan/Borneo vs Malaysia & Brunei; Papua/New Guinea vs Papua Nugini; Timor vs Timor Leste) dijelaskan secara eksplisit di Inspektor Geografis.

## 5. Terrain Generation Configuration
- Heightfield grid tunggal menyatu dengan bidang laut (tanpa dinding ekstrusi buatan):
  - **Desktop (`innerWidth >= 768`):** `380 × 160` segmen (`121.600` segitiga)
  - **Mobile (`innerWidth < 768`):** `220 × 96` segmen (`42.240` segitiga)
- **Eksagerasi Vertikal:** `1.25×` (`heightScale = 0.135 * exaggeration`), terpisah penuh dari jumlah laporan warga.
- **Normal Permukaan:** 8-tap Sobel dari heightmap LOD aktif dengan `normalGain = mix(1.05, 1.24, uZoomFactor)`.

## 6. Active LOD Strategy (Terverifikasi di Level GPU)
- Kedua tekstur GPU (`lod0.tex` dan `lod1.tex`) dimuat tanpa memblokir render awal; `gl.bindTexture` dan uniform `uTexel` berpindah dinamis sesuai jarak kamera (`cam.dist < 3.65`):
  - **LOD0 (Nasional, `dist >= 3.65`):** `1024×400`, `uTexel = (0.0009766, 0.0025)`
  - **LOD1 (Regional, `dist < 3.65`):** `2048×800`, `uTexel = (0.0004883, 0.00125)`
- Terbukti secara runtime (`lodSwitchCount: 0 → 1 → 2` saat Nasional → Kalimantan → Kembali ke Nasional).

## 7. Material Parameters
- Karakter: Plester gading matte arsitektural (tanpa kilap plastik/logam).
- Palet terkalibrasi:
  - `colHighlight`: `vec3(0.945, 0.922, 0.875)` (`#F1EBDF`)
  - `colBase`: `vec3(0.872, 0.828, 0.752)` (`#DFD3C0`)
  - `colMidtone`: `vec3(0.772, 0.718, 0.632)` (`#C5B7A1`)
  - `colShadow`: `vec3(0.576, 0.529, 0.463)` (`#938776`)
- *Cavity AO* lembah: `clamp(..., 0.78, 1.03)` + *warmMatteShoulder* pada ambang `0.86`.

## 8. Lighting Parameters
- Cahaya arah utama: `sunDir = normalize(vec3(0.56, 0.64, -0.52))`
- Pencahayaan difus hangat: `albedo * (0.72 + 0.32 * directLit)` dengan pantulan langit/laut lembut `oceanShallow * (0.04 + 0.04 * backSlope) * (1.0 - directLit)`.

## 9. Shadow Configuration (Termasuk Koreksi Artefak REF-02.3 Final)
- **Self-shadow lereng:** 20-langkah integral oklusi berbobot kontinu dengan *IGN dithering* dan jangkauan fisik `maxReach = mix(0.024, 0.015, uZoomFactor)`.
- **Bayangan kontak pesisir (koreksi akhir):** Kernel kerucut 2D 7-tap berarah (`shDir = (1.45*uTexel.x, -1.35*uTexel.y)` dengan sebaran tegak lurus `shPerp`) serta pembatasan `softShadow` laut pada pita pantai `coastalBand = smoothstep(0.02, 0.32, coastContact)`. Koreksi ini menghilangkan garis bayangan diagonal tipis di sekitar pulau-pulau kecil yang terkonfirmasi berasal dari kernel 1D sebelumnya.
- Tanpa CSS `drop-shadow` pada canvas.

## 10. Camera Configuration
- Proyeksi perspektif `fov = 0.54 rad`, `near = 0.1`, `far = 35`.
- Preset terkunci:
  - **Hero:** `yaw: -0.04, pitch: 0.90, dist: 5.10, tx: 0.0, tz: -0.24`
  - **Editorial:** `yaw: -0.02, pitch: 1.15, dist: 5.18, tx: 0.0, tz: -0.20`
  - **Geografis (Default):** `yaw: 0.00, pitch: 1.46, dist: 5.34, tx: 0.0, tz: -0.16`
- Batas zoom aman: `dist ∈ [1.55, 6.20]` (mencegah zoom melampaui resolusi sah SRTM `z=6`).
- Transisi halus yang dapat diinterupsi pengguna, menghormati `prefers-reduced-motion`, tanpa rotasi otomatis terus-menerus.

## 11. Ocean Configuration
- `oceanDeep`: `vec3(0.690, 0.835, 0.918)` (`#B0D5EA`)
- `oceanShallow`: `vec3(0.776, 0.884, 0.942)` (transisi lembut di sekitar garis pantai)
- `oceanShadow`: `vec3(0.525, 0.698, 0.808)`
- Bebas ombak animasi, partikel, maupun gradien buatan.

## 12. Presentation Mode Behavior
- Tampilan awal nasional (`LOD0`), menampilkan judul 2 baris `SUARA WARGA` / `DALAM SATU PETA`, subjudul ringkas, serta tombol `Sampaikan Aspirasi` dan `Masuk Mode Eksplorasi` pada ruang bersih di atas kepulauan.

## 13. Exploration Mode Behavior
- Aktif saat pengguna menekan `Masuk Mode Eksplorasi`, memilih kawasan, mencari kota/pulau, atau memperbesar di bawah `dist < 3.85`.
- Judul hero menyusut halus; Inspektor Geografis Regional muncul di kiri atas lengkap dengan tombol `← Kembali ke Tampilan Nasional` yang mengembalikan kamera ke preset nasional (`LOD0`).

## 14. Data-Layer Behavior
Lima lapisan diverifikasi menyaring dataset contoh (`n = 6`) secara akurat tanpa mengubah elevasi fisik SRTM:
- `Topografi`: `0` marker (legenda tersembunyi)
- `Aspirasi`: `6` marker (`Bandung`, `Semarang`, `Surabaya`, `Makassar`, `Medan`, `Jayapura`)
- `Infrastruktur`: `3` marker (`Bandung`, `Makassar`, `Medan`)
- `Kesehatan`: `3` marker (`Semarang`, `Surabaya`, `Jayapura`)
- `Tindak Lanjut`: `4` marker (`Semarang`, `Surabaya`, `Makassar`, `Medan`)

## 15. Marker Configuration
- Diproyeksikan dari koordinat `(lon, lat)` menggunakan matriks `mvp` aktif, dengan pengaman tepi layar (`padX = 60px`, `padY = 44px`) agar marker di ujung timur seperti Jayapura tidak terpotong batas kanan viewport.
- Seluruh marker pada 5 lapisan terverifikasi `inBounds: true` dan tidak menampilkan PII warga.

## 16. Geographic Inspector Functionality
- Menampilkan 3 bagian terpisah: **Bentang Alam Fisik**, **Cakupan Administratif**, dan **Laporan Contoh Tersedia** (`n = 6` transparan), disertai chip navigasi 5 kawasan (status aktif `aria-pressed="true"` tersinkronisasi) dan tombol kembali ke tampilan nasional.

## 17. Responsive Rules
- Terverifikasi `0 px` horizontal overflow pada `1920×1080`, `1440×900`, `390×844` (Presentasi & Eksplorasi), dan `360×800`.
- Pada layar `≤ 720px`: mesh turun ke `220×96` (`42.240` segitiga), inspektor dibatasi `max-height: 35vh; overflow-y: auto`, dan toolbar membungkus rapi.
- Fallback 2D (`/atlas.svg`) dapat diakses satu klik via tombol `2D` (`aria-pressed` aktif, canvas disembunyikan).

## 18. Performance Observations
Diukur pada Chrome Headless Windows dengan software renderer ANGLE/SwiftShader (CPU WebGL):
- **Desktop (`1440×900`, `121.600` segitiga):** `buildMs = 627 ms`, `avgFrameMs = 116.9–134.3 ms` (software CPU; akselerasi GPU hardware nyata berjalan jauh lebih cepat).
- **Mobile (`390×844`, `42.240` segitiga):** `buildMs = 165 ms`, `avgFrameMs = 67.4 ms`.
- **Total aset DEM self-hosted:** `1.094 KB` (LOD0 + LOD1), tanpa panggilan API peta eksternal saat runtime.

## 19. Native Browser Screenshots (Stable Visual Regression Baselines)
Tersimpan permanen di `docs/design-lock/baselines/ref-02/`:
- `presentation-national-1440.png`
- `wide-1920x1080-national.png`
- `explore-kalimantan-1440.png`
- `explore-papua-1440.png`
- `layer-infrastruktur-1440.png`
- `closeup-kalimantan-clean.png`
- `closeup-sumatra-clean.png`
- `closeup-coastline-shadows.png`
- `mobile-presentation-390.png`
- `mobile-exploration-390.png`

## 20. Verified Regression Tests
- **Perintah:** `node scripts/verify-ref02-lock.mjs` (dari `frontend-preview/`)
- **Exit status:** `0` (`ALL REF-02 DESIGN LOCK VERIFICATION CHECKS PASSED (0 ERRORS)`)
- **Laporan JSON:** `docs/design-lock/baselines/ref-02/verification-report.json`
- **Cakupan asersi:** Validasi header PNG & SHA-256 `LOD0`/`LOD1`, peralihan tekstur GPU runtime `LOD0 → LOD1 → LOD0` (`lodSwitchCount >= 2`), integritas batas administratif Kalimantan & Papua, transparansi ukuran sampel `n = 6`, akurasi & batas viewport 5 lapisan data, toggle fallback 2D, `0 px` overflow (`1920`, `1440`, `390`, `360`), dan `0` galat konsol.

## 21. Remaining Limitations
1. **Resolusi Zoom Ekstrem:** Sumber NASA SRTM `z=6` (~2,4 km/piksel di ekuator) memadai untuk skala nasional hingga pulau/regional, namun tidak memadai untuk skala kecamatan/jalan; karena itu zoom dibatasi jujur di `dist >= 1.55`. Streaming tile DEM resolusi tinggi (`z=9..12`) dicatat sebagai peningkatan opsional masa depan.
2. **Dataset Sampel:** Prototipe terisolasi memakai `n = 6` laporan contoh berlabel; koneksi ke data produksi Supabase baru dilakukan saat integrasi resmi disetujui.
3. **Perangkat Fisik & Audit Pembaca Layar:** Baru diverifikasi pada Chromium desktop/mobile terotomatisasi (SwiftShader); pengujian pada perangkat fisik iOS Safari, Android Chrome, dan screen reader (NVDA/VoiceOver) belum dijalankan.

---

## Pemisahan Arsitektur untuk Persiapan REF-03
Agar pengembangan editorial **REF-03** tidak pernah merusak kualitas 3D yang telah dikunci:
- **Zona Terkunci (REF-02 Core — Dilarang Diubah Tanpa Persetujuan Pemilik):** `terrain-ref023-engine.js`, raster `indonesia-dem-lod0.png` & `indonesia-dem-lod1.png`, parameter material/cahaya/bayangan/laut/kamera/LOD, serta aturan integritas geografis.
- **Zona Terbuka untuk REF-03 (Presentation Layer):** tipografi editorial, navigasi, gaya visual toolbar, panel informasi, inspektor, dan tata letak sekeliling yang berkomunikasi dengan mesin 3D hanya melalui antarmuka publik (`setCameraPreset`, `focusRegion`, `focusCity`, `enterExploration`, `returnToPresentation`, `setLayer`, `getStats`).
