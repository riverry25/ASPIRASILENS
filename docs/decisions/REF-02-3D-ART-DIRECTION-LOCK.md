# REF-02 DESIGN LOCK — AspirasiLens 3D Art Direction (Permanent Contract)

- **Status:** `LOCKED & APPROVED` (Disetujui Pemilik Proyek · 13 Desember 2026)
- **Kombinasi Aktif:** Komposisi Hero **REF-01 Variasi A** + Arah Seni 3D **REF-02 (Cartographic Hypsometric Matte Relief)**
- **Visual Source of Truth (Render Browser Aktual):**
  - Desktop `1440×900`: [approved-desktop-1440.png](../design-quality/ref-02/approved-desktop-1440.png)
  - Mobile `390×844`: [approved-mobile-390.png](../design-quality/ref-02/approved-mobile-390.png)
  - Referensi sumber REF-02: [ref-02-source.jpg](../design-quality/ref-02/ref-02-source.jpg)
- **Implementasi Otoritatif:**
  - Mesin 3D WebGL: `frontend-preview/src/landing-lab/terrainWebgl.ts`
  - Komponen Hero: `frontend-preview/src/landing-lab/Ref01Hero.tsx`
  - Gaya Terisolasi: `frontend-preview/src/landing-lab/ref01-hero.css`

> [!IMPORTANT]
> **Aturan Kunci Permanen (Governance Lock):**
> Seluruh karakteristik visual dan teknis yang tercantum dalam dokumen ini **wajib dipertahankan** pada setiap pengembangan lanjutan (REF-03 dan seterusnya). Referensi berikutnya **dilarang mengubah, melemahkan, atau mengganti** adegan 3D yang telah disetujui ini secara diam-diam dengan SVG datar, poligon ekstrusi sederhana, atau gambar statis. Jika kebutuhan referensi mendatang bertentangan dengan DESIGN LOCK ini, **dokumentasikan konfliknya dan minta persetujuan eksplisit pemilik terlebih dahulu**.

---

## 1. Geographic Data Sources and Licenses
- **Sumber Geometri Kepulauan:** `/indonesia-geo.json` (`frontend-preview/public/indonesia-geo.json`, `383.4 KB`), diekstrak dari `world-atlas` / **Natural Earth** (`id: "360"`, `isIndonesia: true`, tipe `MultiPolygon`).
- **Lisensi:** **ISC License** — Copyright 2013–2019 Michael Bostock (tercatat pada `frontend-preview/public/atlas-LICENSE.txt`); data Natural Earth berada pada domain publik.
- **Batas Geografis Terkunci:** `lon ∈ [94.6°, 141.4°]`, `lat ∈ [-11.4°, 6.4°]` (seluruh wilayah kepulauan Indonesia dari Sumatra hingga Papua).
- **Profil Elevasi:** Model orografis parametrik berdasarkan koordinat pegunungan nyata Indonesia (Bukit Barisan Sumatra, poros vulkanik Jawa, busur Bali–Nusa Tenggara, Muller–Schwaner Kalimantan, Latimojong Sulawesi, dan Jayawijaya/Sudirman Papua) dipadukan dengan *ridged multifractal* 4 oktaf. *(Catatan transparan: bukan raster DEM satelit SRTM mentah; jika di masa depan ditingkatkan ke DEM satelit, palet dan pencahayaan di bawah tetap wajib dipertahankan.)*

## 2. Approved Terrain Geometry
- **Skala Dunia (World Space):** Lebar `4.4` unit (`X ∈ [-2.2, +2.2]`), Kedalaman `1.72` unit (`Z ∈ [-0.86, +0.86]`), rasio aspek `2.56:1`.
- **Topologi Mesh:** Grid segitiga terindeks yang hanya memancarkan segitiga pada sel daratan (`land[i00] || land[i10] || land[i01] || land[i11]`) sehingga wilayah laut 100% transparan dan menyatu langsung dengan kanvas samudra di bawahnya.
- **Dataran Dasar (Base Plateau):** `0.036` unit agar setiap pulau—termasuk pulau kecil di Maluku dan Nusa Tenggara—memiliki ketebalan fisik yang jelas.

## 3. Terrain Resolution and Level-of-Detail (LOD) Strategy
- **Desktop (`window.innerWidth >= 768`):** Grid `420 × 168` (`~70.560` sel, detail lereng gunung dan pantai tajam).
- **Mobile / Layar Sempit (`window.innerWidth < 768`):** Grid `280 × 112` (`~31.360` sel) untuk menjaga kelancaran frame dan konsumsi memori GPU seluler.
- **Device Pixel Ratio (DPR) Cap:** `Math.min(window.devicePixelRatio || 1, 2)` untuk mencegah beban *fill-rate* berlebih pada layar 3×/4×.

## 4. Elevation Exaggeration
- **Skala Elevasi Terkunci (`elevScale`):** `0.21` (terkalibrasi agar lereng vulkanik dan puncak Jayawijaya terlihat dramatis dan terpahat tanpa menjadi duri vertikal artifisial).
- **Modulasi Lapisan Data Interaktif:** Saat lapisan non-topografi dipilih (`aspirasi`, `infrastruktur`, `kesehatan`, `tindaklanjut`), kota dengan laporan aktif mendapat tambahan elevasi terukur `min(0.8, 0.25 + count * 0.14)` dengan peluruhan Gaussian (`r² = 1.9`) agar tetap organik.

## 5. Coastline Treatment
- **Rasterisasi Poligon Presisi:** Poligon `MultiPolygon` dirasterisasi menggunakan `evenodd` fill pada grid resolusi aktif.
- **Distance-Field Bevel:** 4 pass smoothing tepi (`edgeDist`) dengan faktor `bevel = min(1, edgeDist * 2.1)` menghasilkan transisi tebing pantai yang tajam namun tidak bergerigi (*anti-jagged*).
- **Alpha Skirt:** `smoothstep(0.0, 0.012, vWorld.y)` menghilangkan artefak tepi bawah pada perbatasan darat-laut.

## 6. Material Configuration
- **Tipe Material:** *Ultra-matte cartographic plaster / travertine stone* (roughness efektif tinggi `~0.92`, zero plastic glare).
- **Blending Normal:** `mix(normalize(vNorm), normalize(cross(dFdx(vWorld), dFdy(vWorld))), 0.64)` — memadukan 64% normal segitiga *faceted* dengan 36% normal halus untuk karakter relief terpahat khas REF-02.
- **Specular Puncak:** Dibatasi sangat halus (`pow(..., 18.0) * 0.08`) hanya pada puncak tinggi tersinari (`smoothstep(0.45, 0.9, hNorm)`).

## 7. Color Palette (Terkunci)
| Peran | HEX | RGB Normalisasi (Shader) |
|---|---|---|
| Dataran rendah (Travertine Parchment) | `#DDD2C0` | `vec3(0.865, 0.824, 0.753)` |
| Lereng tengah (Warm Umber-Sandstone) | `#AA947A` | `vec3(0.665, 0.580, 0.478)` |
| Puncak gunung (Chalk-White Peak) | `#F9F7F3` | `vec3(0.975, 0.968, 0.952)` |
| Bayangan lembah (Deep Crisp Umber) | `#46392D` | `vec3(0.275, 0.225, 0.175)` |
| Pantulan langit/laut (Sky Cerulean Fill) | `#ADD1E8` | `vec3(0.680, 0.820, 0.910)` |
| Teks utama hero (Deep Maritime Slate) | `#112432` | — |
| Aksen interaksi & berlian aktif (Civic Pine) | `#0D5C55` | — |

## 8. Ocean Treatment
- **Latar Samudra:** Gradien radial cerah *powder-sky / pale cerulean* yang menyatu mulus di seluruh viewport:
  `radial-gradient(ellipse 78% 72% at 52% 44%, #d3eaf6 0%, #b5d9ee 52%, #96c3df 100%)`
- **Tanpa Wadah / Tanpa Garis Tepi:** Tidak ada kartu membulat, tidak ada bingkai kotak peta, tidak ada grid koordinat yang mengganggu kemurnian atmosfer maritim.

## 9. Lighting Configuration
- **Cahaya Utama (*Raking Key Sun*):** Dari kanan-atas-belakang `normalize(vec3(0.66, 0.56, -0.48))` — menciptakan lereng terang hangat di sisi kanan-atas dan bayangan terpahat tegas di sisi kiri-bawah, konsisten dengan REF-02.
- **Cahaya Pengisi Langit (*Sky Fill*):** `normalize(vec3(-0.45, 0.72, 0.52))` dengan kontribusi `oceanBounce * 0.16` agar sisi bayangan tetap kaya detail.
- **Ambient Occlusion Lembah:** `mix(0.76, 1.06, clamp(vAo, 0.0, 1.0))` berbasis elevasi lokal.

## 10. Shadow Settings
- **Bayangan Kontak Arah Laut (*Directional Ocean Drop-Shadow*):** Quad terpisah pada `y = -0.02` (lebar `±2.26`, kedalaman `±0.90`) yang digambar sebelum mesh daratan tanpa *depth write*.
- **Tekstur Bayangan (`512×256`):** Dua lapis blur (`8px` + `3.5px` pada `globalAlpha 0.72`) digeser ringan ke kiri-bawah (`dx`, `dy`) mengikuti arah matahari kanan-atas.
- **Warna Bayangan:** Biru-sabak lembut `vec4(0.30, 0.47, 0.60, a * 0.48)` — bukan hitam pekat, menjaga kesan atmosfer siang hari yang bersih.

## 11. Camera Projection
- **Tipe Proyeksi:** Perspektif (`mat4Perspective`), `fov = 0.62 rad` (`~35.5°`), `near = 0.1`, `far = 30.0`.
- **Sudut Oblique Default:** `pitch = 0.88 rad` (`~50.4°`), `yaw = -0.09 rad` (`~-5.2°`), `dist = 5.15`, `target = [0.0, 0.08, 0.02]`.

## 12. Camera Presets
- **Default (`Nusantara`):** `{ yaw: -0.09, pitch: 0.88, dist: 5.15, tx: 0.0, tz: 0.02 }` — membingkai 100% Sumatra hingga Papua dengan margin laut seimbang.
- **Fokus Wilayah (`focusRegion`):** Memindahkan `tx, tz` ke koordinat kota/pulau Indonesia yang dicari (20 titik kota & pulau utama) dengan `dist: 2.65`, `pitch: 0.68`.
- **Batas Orbit Aman:** `yaw ∈ [-0.85, +0.85]`, `pitch ∈ [0.42, 1.28]`.

## 13. Camera Transition Behavior
- **Interpolasi:** Lerp halus `0.09` per frame pada `yaw`, `pitch`, `dist`, `tx`, `tz`.
- **Interruptible:** Interaksi *pointer drag* pengguna langsung mengambil alih `targetCam` tanpa terkunci animasi.
- **Reduced Motion:** Mematuhi `prefers-reduced-motion: reduce` (set `lerp = 1.0`, lompat langsung tanpa gerak buka-tutup kamera).

## 14. Report Marker Treatment
- **Prinsip Non-Clutter pada Hero Awal:** Tidak ada pin mengambang yang menabrak tipografi terpusat di atas kepulauan saat halaman pertama kali dibuka.
- **Integrasi Data Langsung:** Laporan publik terbaru ditampilkan melalui pil ringkas aksesibel tepat di bawah CTA (`Terbaru (wilayah): judul ↗`), sementara kepadatan laporan divisualisasikan langsung melalui elevasi 5 lapisan berlian di bagian bawah dan pencarian fokus wilayah.

## 15. Responsive Rendering Strategy
- **Kompensasi Aspek Potret:** Pada layar sempit (`aspect < 1`), jarak kamera diskalakan otomatis: `responsiveDist = cam.dist * (1.18 / max(0.55, aspect))`.
- **Tata Letak UI Mobile (`<= 760px`):** `0px` horizontal overflow terverifikasi pada `390px`, `360px`, dan `320px`; kontrol vertikal kiri dan tombol sekunder bawah diringkas ke laci menu `=`; 5 berlian lapis tetap terbaca rapi.
- **Fallback 2D Fungsional:** Jika WebGL tidak tersedia atau pengguna menekan **Mode 2D**, aplikasi otomatis beralih ke peta 2D `/atlas.svg` tanpa memutus navigasi.

## 16. Performance Configuration
- **Zero External 3D Dependencies:** WebGL murni tanpa Three.js/Babylon.js — ukuran chunk `LivingAtlas` hanya `15.33 kB` gzip.
- **Lifecycle & Cleanup:** `AbortController` membatalkan fetch `/indonesia-geo.json` saat unmount; `cancelAnimationFrame` dan pelepasan *pointer listeners* dijalankan bersih pada `destroy()`.
- **Kinerja Terukur:** Render awal stabil di Chrome headless SwiftShader tanpa *layout shift* (`height: 100dvh; min-height: 620px;`).

## 17. Approved Desktop and Mobile Screenshots
- **Desktop (`1440×900`):** [docs/design-quality/ref-02/approved-desktop-1440.png](../design-quality/ref-02/approved-desktop-1440.png)
- **Mobile (`390×844`):** [docs/design-quality/ref-02/approved-mobile-390.png](../design-quality/ref-02/approved-mobile-390.png)
- **Preview Langsung:** `http://127.0.0.1:5173/` (selama server dev aktif)
