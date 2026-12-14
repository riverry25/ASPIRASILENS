// AspirasiLens — Locked REF-02.3 NASA SRTM Adaptive-LOD WebGL Engine (Production Integration)
// Spec: docs/design-lock/REF-02-3D-ATLAS.md
// Locked visual characteristics:
// - Real NASA SRTM 16-bit DEM (LOD0 1024x400 national <-> LOD1 2048x800 regional)
// - Streak-free 2D 7-tap directional coastal contact shadow + 20-step weighted-integral self-shadow
// - Warm ivory architectural plaster (#F1EBDF / #DFD3C0 / #C5B7A1 / #938776) over calm pale blue ocean (#B0D5EA)
// - Honest zoom limit (dist >= 1.55) matching z=6 SRTM resolution

import type { AtlasRecord } from './LivingAtlas'

export type TerrainLayer = 'topography' | 'aspirasi' | 'infrastruktur' | 'kesehatan' | 'tindaklanjut'
export type CameraPresetKey = 'hero' | 'editorial' | 'overview'
export type RegionKey = 'sumatra' | 'jawa' | 'kalimantan' | 'sulawesi' | 'papua'

export interface RegionInfo {
  key: RegionKey | 'custom'
  name: string
  islandGeo: string
  adminNote: string
  lon: number
  lat: number
  dist: number
  pitch: number
  matchTerms: string[]
}

export interface ProjectedMarker {
  city: string
  count: number
  category: string
  sx: number
  sy: number
}

export interface TerrainStateEvent {
  mode: 'presentation' | 'exploration'
  region: RegionInfo | null
  headingDeg: number
  dist: number
  lod: 'LOD0' | 'LOD1'
}

export interface TerrainStats {
  buildMs: number
  avgFrameMs: number
  estFps: number
  triangles: number
  meshSegments: string
  activeLod: 'LOD0' | 'LOD1'
  textureRes: string
  boundTextureWidth: number
  boundTextureHeight: number
  texelU: number
  texelV: number
  lod0Ready: boolean
  lod1Ready: boolean
  lodSwitchCount: number
  cameraDist: number
  activeLayer: TerrainLayer
  matchedReports: number
}

export interface TerrainController {
  playIntro: () => void
  stopIntro: () => void
  setCameraPreset: (key: CameraPresetKey) => void
  focusRegion: (key: string) => boolean
  focusCity: (query: string) => boolean
  enterExploration: () => void
  returnToPresentation: (presetKey?: CameraPresetKey) => void
  reset: () => void
  setLayer: (layer: TerrainLayer) => void
  setRows: (rows: AtlasRecord[]) => void
  getStats: () => TerrainStats
  destroy: () => void
}

export const DATA_LAYERS: Record<
  TerrainLayer,
  { label: string; encoding: string; filter: (rows: AtlasRecord[]) => AtlasRecord[] }
> = {
  topography: {
    label: 'Topografi',
    encoding: 'Relief topografi fisik NASA SRTM tanpa penanda analitik.',
    filter: () => [],
  },
  aspirasi: {
    label: 'Aspirasi',
    encoding: 'Seluruh laporan publik terverifikasi pada dataset aktif (elevasi SRTM tidak diubah).',
    filter: (rows) => rows,
  },
  infrastruktur: {
    label: 'Infrastruktur',
    encoding: 'Menyaring laporan kategori Infrastruktur & fasilitas umum.',
    filter: (rows) => rows.filter((r) => /infrastruktur|jalan|drainase|energi|air/i.test(r.category)),
  },
  kesehatan: {
    label: 'Kesehatan',
    encoding: 'Menyaring laporan kategori Kesehatan, Pendidikan & Transportasi publik.',
    filter: (rows) => rows.filter((r) => /kesehatan|pendidikan|transportasi|layanan/i.test(r.category)),
  },
  tindaklanjut: {
    label: 'Tindak Lanjut',
    encoding: 'Menyaring laporan berstatus Ditanggapi, Ditindaklanjuti, atau Diselesaikan.',
    filter: (rows) => rows.filter((r) => /ditanggapi|ditindaklanjuti|diselesaikan|proses/i.test(r.status)),
  },
}

export const CAMERA_PRESETS: Record<
  CameraPresetKey,
  { label: string; yaw: number; pitch: number; dist: number; tx: number; tz: number }
> = {
  hero: { label: 'Hero', yaw: -0.04, pitch: 0.9, dist: 5.1, tx: 0.0, tz: -0.24 },
  editorial: { label: 'Editorial', yaw: -0.02, pitch: 1.15, dist: 5.18, tx: 0.0, tz: -0.2 },
  overview: { label: 'Geografis', yaw: 0.0, pitch: 1.46, dist: 5.34, tx: 0.0, tz: -0.16 },
}

export const REGIONS: Record<RegionKey, RegionInfo> = {
  sumatra: {
    key: 'sumatra',
    name: 'Sumatra',
    islandGeo: 'Pulau Sumatra (Bukit Barisan, Kaldera Toba & dataran rendah pesisir timur)',
    adminNote: 'Seluruh wilayah pulau merupakan bagian dari wilayah administratif Indonesia.',
    lon: 100.8,
    lat: -0.6,
    dist: 2.15,
    pitch: 1.24,
    matchTerms: ['sumatra', 'medan', 'padang', 'palembang', 'aceh', 'pekanbaru', 'lampung', 'batam', 'bengkulu', 'jambi'],
  },
  jawa: {
    key: 'jawa',
    name: 'Jawa & Bali',
    islandGeo: 'Pulau Jawa, Madura & Bali (poros vulkanik Parahyangan–Merapi–Semeru–Agung)',
    adminNote: 'Cakupan administratif Indonesia; Pulau Timor di timur terbagi antara Indonesia (NTT) dan Timor Leste.',
    lon: 110.2,
    lat: -7.4,
    dist: 1.85,
    pitch: 1.22,
    matchTerms: ['jawa', 'jakarta', 'bandung', 'semarang', 'surabaya', 'yogyakarta', 'jogja', 'solo', 'malang', 'bogor', 'bekasi', 'depok', 'tangerang', 'bali', 'denpasar', 'kupang', 'mataram'],
  },
  kalimantan: {
    key: 'kalimantan',
    name: 'Kalimantan (Wilayah RI)',
    islandGeo: 'Pulau Kalimantan/Borneo (Muller–Schwaner, Meratus & cekungan Kapuas–Mahakam)',
    adminNote: 'Tampilan dibatasi pada wilayah administratif Indonesia; bagian utara pulau Borneo merupakan wilayah Malaysia dan Brunei Darussalam.',
    lon: 114.6,
    lat: -0.1,
    dist: 2.05,
    pitch: 1.28,
    matchTerms: ['kalimantan', 'pontianak', 'banjarmasin', 'balikpapan', 'samarinda', 'palangkaraya', 'tarakan'],
  },
  sulawesi: {
    key: 'sulawesi',
    name: 'Sulawesi',
    islandGeo: 'Pulau Sulawesi (Pegunungan Latimojong, Danau Poso–Matano & Minahasa)',
    adminNote: 'Seluruh wilayah pulau termasuk cakupan administratif Indonesia.',
    lon: 120.6,
    lat: -1.6,
    dist: 1.85,
    pitch: 1.26,
    matchTerms: ['sulawesi', 'makassar', 'manado', 'palu', 'kendari', 'gorontalo', 'mamuju', 'ambon', 'ternate'],
  },
  papua: {
    key: 'papua',
    name: 'Papua (Wilayah RI)',
    islandGeo: 'Pulau Papua / New Guinea bagian barat (Pegunungan Jayawijaya, Sudirman & dataran selatan)',
    adminNote: 'Tampilan dibatasi pada wilayah administratif Indonesia; belahan timur pulau merupakan negara Papua Nugini.',
    lon: 137.4,
    lat: -3.9,
    dist: 2.05,
    pitch: 1.24,
    matchTerms: ['papua', 'jayapura', 'sorong', 'manokwari', 'merauke', 'timika', 'biak', 'nabire'],
  },
}

const CITY_COORDS: Array<{ match: string; lon: number; lat: number }> = [
  { match: 'banda aceh', lon: 95.32, lat: 5.55 },
  { match: 'aceh', lon: 96.75, lat: 4.69 },
  { match: 'medan', lon: 98.67, lat: 3.59 },
  { match: 'padang', lon: 100.35, lat: -0.95 },
  { match: 'pekanbaru', lon: 101.45, lat: 0.51 },
  { match: 'batam', lon: 104.03, lat: 1.05 },
  { match: 'jambi', lon: 103.61, lat: -1.61 },
  { match: 'palembang', lon: 104.76, lat: -2.99 },
  { match: 'bengkulu', lon: 102.26, lat: -3.8 },
  { match: 'lampung', lon: 105.26, lat: -5.43 },
  { match: 'jakarta', lon: 106.85, lat: -6.21 },
  { match: 'bogor', lon: 106.8, lat: -6.6 },
  { match: 'depok', lon: 106.82, lat: -6.4 },
  { match: 'tangerang', lon: 106.63, lat: -6.18 },
  { match: 'bekasi', lon: 107.0, lat: -6.24 },
  { match: 'bandung', lon: 107.61, lat: -6.91 },
  { match: 'semarang', lon: 110.42, lat: -6.97 },
  { match: 'yogyakarta', lon: 110.36, lat: -7.8 },
  { match: 'jogja', lon: 110.36, lat: -7.8 },
  { match: 'solo', lon: 110.83, lat: -7.56 },
  { match: 'surabaya', lon: 112.75, lat: -7.25 },
  { match: 'malang', lon: 112.63, lat: -7.98 },
  { match: 'denpasar', lon: 115.22, lat: -8.67 },
  { match: 'bali', lon: 115.18, lat: -8.41 },
  { match: 'mataram', lon: 116.12, lat: -8.58 },
  { match: 'kupang', lon: 123.6, lat: -10.17 },
  { match: 'pontianak', lon: 109.34, lat: -0.02 },
  { match: 'palangkaraya', lon: 113.92, lat: -2.21 },
  { match: 'banjarmasin', lon: 114.59, lat: -3.32 },
  { match: 'balikpapan', lon: 116.85, lat: -1.24 },
  { match: 'samarinda', lon: 117.15, lat: -0.5 },
  { match: 'tarakan', lon: 117.6, lat: 3.3 },
  { match: 'makassar', lon: 119.43, lat: -5.14 },
  { match: 'palu', lon: 119.87, lat: -0.9 },
  { match: 'kendari', lon: 122.52, lat: -3.98 },
  { match: 'gorontalo', lon: 123.06, lat: 0.54 },
  { match: 'manado', lon: 124.84, lat: 1.47 },
  { match: 'ambon', lon: 128.18, lat: -3.7 },
  { match: 'ternate', lon: 127.38, lat: 0.79 },
  { match: 'sorong', lon: 131.25, lat: -0.88 },
  { match: 'manokwari', lon: 134.06, lat: -0.86 },
  { match: 'jayapura', lon: 140.71, lat: -2.54 },
  { match: 'merauke', lon: 140.4, lat: -8.49 },
]

function resolveCoords(regionName: string): [number, number] | null {
  const lower = regionName.toLowerCase()
  const hit = CITY_COORDS.find((c) => lower.includes(c.match))
  if (hit) return [hit.lon, hit.lat]
  const regHit = Object.values(REGIONS).find((r) => r.matchTerms.some((t) => lower.includes(t)))
  return regHit ? [regHit.lon, regHit.lat] : null
}

const MIN_LON = 94.6
const MAX_LON = 141.6
const MIN_LAT = -11.4
const MAX_LAT = 6.4
const WORLD_W = 5.4
const WORLD_H = WORLD_W * ((MAX_LAT - MIN_LAT) / (MAX_LON - MIN_LON))

function lonLatToWorld(lon: number, lat: number): [number, number] {
  const u = (lon - MIN_LON) / (MAX_LON - MIN_LON)
  const v = (MAX_LAT - lat) / (MAX_LAT - MIN_LAT)
  return [(u - 0.5) * WORLD_W, (v - 0.5) * WORLD_H]
}

function inferRegionFromWorld(wx: number, wz: number): RegionInfo {
  const lon = (wx / WORLD_W + 0.5) * (MAX_LON - MIN_LON) + MIN_LON
  const lat = MAX_LAT - (wz / WORLD_H + 0.5) * (MAX_LAT - MIN_LAT)
  if (lon < 105.6) return REGIONS.sumatra
  if (lon < 118.2 && lat < -4.4) return REGIONS.jawa
  if (lon < 118.8) return REGIONS.kalimantan
  if (lon < 126.5) return REGIONS.sulawesi
  return REGIONS.papua
}

function mat4Perspective(fov: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fov / 2)
  const nf = 1 / (near - far)
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0])
}

function mat4LookAt(eye: number[], target: number[], up: number[]): Float32Array {
  let zx = eye[0] - target[0]
  let zy = eye[1] - target[1]
  let zz = eye[2] - target[2]
  let len = Math.hypot(zx, zy, zz) || 1
  zx /= len; zy /= len; zz /= len
  let xx = up[1] * zz - up[2] * zy
  let xy = up[2] * zx - up[0] * zz
  let xz = up[0] * zy - up[1] * zx
  len = Math.hypot(xx, xy, xz) || 1
  xx /= len; xy /= len; xz /= len
  const yx = zy * xz - zz * xy
  const yy = zz * xx - zx * xz
  const yz = zx * xy - zy * xx
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ])
}

function mat4Mul(a: Float32Array, b: Float32Array): Float32Array {
  const o = new Float32Array(16)
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      o[j * 4 + i] =
        a[i] * b[j * 4] +
        a[4 + i] * b[j * 4 + 1] +
        a[8 + i] * b[j * 4 + 2] +
        a[12 + i] * b[j * 4 + 3]
    }
  }
  return o
}

function projectPoint(world: [number, number, number], mvp: Float32Array, w: number, h: number) {
  const [x, y, z] = world
  const cx = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12]
  const cy = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13]
  const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15]
  if (cw <= 0.05) return null
  return { x: (cx / cw * 0.5 + 0.5) * w, y: (1 - (cy / cw * 0.5 + 0.5)) * h }
}

function loadImage(src: string, signal?: AbortSignal): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const onAbort = () => reject(new Error('Aborted'))
    signal?.addEventListener('abort', onAbort, { once: true })
    img.onload = () => {
      signal?.removeEventListener('abort', onAbort)
      resolve(img)
    }
    img.onerror = (e) => {
      signal?.removeEventListener('abort', onAbort)
      reject(e)
    }
    img.src = src
  })
}

export async function mountIndonesiaTerrain(
  canvas: HTMLCanvasElement,
  initialRows: AtlasRecord[],
  signal?: AbortSignal,
  callbacks?: {
    palette?: 'a' | 'b' | 'c' | 'd' | 'e' | 'f'
    initialPreset?: CameraPresetKey
    onStateChange?: (state: TerrainStateEvent) => void
    onLodChange?: (label: string) => void
    onIslands?: (points: {name: string; x: number; y: number}[]) => void
    onProjectMarkers?: (markers: ProjectedMarker[]) => void
  },
): Promise<TerrainController | null> {
  const t0 = performance.now()
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, preserveDrawingBuffer: true })
  if (!gl) return null

  const palette = callbacks?.palette && {
    d: { sea: '.79,.892,.895', land: '.37,.58,.45', hills: '.91,.82,.64' },
    e: { sea: '.912,.918,.85', land: '.33,.53,.45', hills: '.77,.74,.53' },
    f: { sea: '.73,.86,.86', land: '.24,.52,.43', hills: '.88,.81,.63' },
    a: { sea: '.87,.93,.92', land: '.44,.64,.53', hills: '.88,.83,.67' },
    b: { sea: '.66,.82,.88', land: '.24,.53,.39', hills: '.78,.75,.52' },
    c: { sea: '.966,.966,.95', land: '.65,.72,.70', hills: '.92,.92,.89' },
  }[callbacks.palette]
  const initialPreset: CameraPresetKey = callbacks?.initialPreset ?? 'overview'
  const exaggeration = 1.25
  let currentRows = initialRows

  interface GpuTex {
    tex: WebGLTexture
    w: number
    h: number
  }

  function createTexFromImg(img: HTMLImageElement): GpuTex {
    const tex = gl!.createTexture()!
    gl!.bindTexture(gl!.TEXTURE_2D, tex)
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, false)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, img)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
    return { tex, w: img.naturalWidth, h: img.naturalHeight }
  }

  const lod0Img = await loadImage('/ref-02-2/indonesia-dem-lod0.png', signal)
  if (signal?.aborted) return null
  const lod0 = createTexFromImg(lod0Img)
  let lod1: GpuTex | null = null
  let activeLodKey: 'LOD0' | 'LOD1' = 'LOD0'
  let lodSwitchCount = 0

  loadImage('/ref-02-2/indonesia-dem-lod1.png', signal)
    .then((img) => {
      if (!signal?.aborted) {
        lod1 = createTexFromImg(img)
        if (targetCam.dist < 3.65) requestDraw()
      }
    })
    .catch(() => {})

  const isMobile = window.innerWidth < 768
  const MESH_X = isMobile ? 220 : 380
  const MESH_Z = isMobile ? 96 : 160
  const PAD_X = 2.6
  const PAD_Z = 3.8
  const vx = MESH_X + 1
  const vz = MESH_Z + 1
  const verts = new Float32Array(vx * vz * 4)
  let p = 0
  for (let iz = 0; iz <= MESH_Z; iz++) {
    const wz = (iz / MESH_Z - 0.5) * WORLD_H * PAD_Z
    const v = wz / WORLD_H + 0.5
    for (let ix = 0; ix <= MESH_X; ix++) {
      const wx = (ix / MESH_X - 0.5) * WORLD_W * PAD_X
      const u = wx / WORLD_W + 0.5
      verts[p++] = wx; verts[p++] = wz; verts[p++] = u; verts[p++] = v
    }
  }
  const indices = new Uint32Array(MESH_X * MESH_Z * 6)
  const extUint32 = gl.getExtension('OES_element_index_uint')
  let ip = 0
  for (let iz = 0; iz < MESH_Z; iz++) {
    for (let ix = 0; ix < MESH_X; ix++) {
      const a = iz * vx + ix
      const b = a + 1
      const c = a + vx
      const d = c + 1
      indices[ip++] = a; indices[ip++] = c; indices[ip++] = b
      indices[ip++] = b; indices[ip++] = c; indices[ip++] = d
    }
  }
  const vbo = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW)
  const ibo = gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, extUint32 ? indices : new Uint16Array(indices), gl.STATIC_DRAW)
  const indexType = extUint32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT

  function compile(type: number, src: string) {
    const sh = gl!.createShader(type)!
    gl!.shaderSource(sh, src)
    gl!.compileShader(sh)
    if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) throw new Error(gl!.getShaderInfoLog(sh) || 'Shader error')
    return sh
  }
  const prog = gl.createProgram()!
  gl.attachShader(
    prog,
    compile(
      gl.VERTEX_SHADER,
      `
    attribute vec4 aVert;
    uniform mat4 uMvp;
    uniform sampler2D uHeightTex;
    uniform float uHeightScale;
    varying vec2 vUv;
    varying vec3 vWorld;
    float sampleH(vec2 uv) {
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
      vec4 t = texture2D(uHeightTex, uv);
      return (t.r + t.g / 255.0) * uHeightScale;
    }
    void main() {
      vUv = aVert.zw;
      float h = sampleH(vUv);
      vWorld = vec3(aVert.x, h, aVert.y);
      gl_Position = uMvp * vec4(vWorld, 1.0);
    }
  `,
    ),
  )
  gl.attachShader(
    prog,
    compile(
      gl.FRAGMENT_SHADER,
      `
    precision highp float;
    uniform sampler2D uHeightTex;
    uniform vec2 uTexel;
    uniform float uHeightScale;
    uniform float uZoomFactor;
    varying vec2 vUv;
    varying vec3 vWorld;

    float getH(vec2 uv) {
      if (uv.x <= 0.0005 || uv.x >= 0.9995 || uv.y <= 0.0005 || uv.y >= 0.9995) return 0.0;
      vec4 t = texture2D(uHeightTex, uv);
      return (t.r + t.g / 255.0) * uHeightScale;
    }
    float getMask(vec2 uv) {
      if (uv.x <= 0.0005 || uv.x >= 0.9995 || uv.y <= 0.0005 || uv.y >= 0.9995) return 0.0;
      return texture2D(uHeightTex, uv).b;
    }
    float ign(vec2 p) {
      return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
    }
    vec3 warmMatteShoulder(vec3 c) {
      vec3 over = max(c - vec3(0.86), vec3(0.0));
      return min(c, vec3(0.86)) + over / (1.0 + over * 2.8);
    }

    void main() {
      vec4 raw = (vUv.x > 0.0005 && vUv.x < 0.9995 && vUv.y > 0.0005 && vUv.y < 0.9995)
        ? texture2D(uHeightTex, vUv)
        : vec4(0.0);
      float h = (raw.r + raw.g / 255.0) * uHeightScale;
      float mask = raw.b;

      vec3 sunDir = normalize(vec3(0.56, 0.64, -0.52));
      vec2 sunStepUv = vec2(sunDir.x / ${WORLD_W.toFixed(2)}, sunDir.z / ${WORLD_H.toFixed(2)});

      float jitter = ign(gl_FragCoord.xy);
      float maxReach = mix(0.024, 0.015, uZoomFactor);
      float occSum = 0.0;
      float weightSum = 0.0;
      for (int s = 1; s <= 20; s++) {
        float u = (float(s) - 0.5 + (jitter - 0.5) * 0.85) / 20.0;
        float t = maxReach * u;
        vec2 suv = vUv + sunStepUv * (t * 1.45);
        float sh = getH(suv);
        float rayY = h + sunDir.y * t * 0.72;
        float w = (1.0 - u * 0.65);
        float hit = smoothstep(0.0, 0.006 + t * 0.28, sh - rayY);
        occSum += hit * w;
        weightSum += w;
      }
      float softShadow = clamp((occSum / max(0.001, weightSum)) * 2.15, 0.0, 0.85);

      vec3 oceanDeep    = vec3(0.690, 0.835, 0.918);
      vec3 oceanShallow = vec3(0.776, 0.884, 0.942);
      vec3 oceanShadow  = vec3(0.525, 0.698, 0.808);

      vec2 shDir = vec2(uTexel.x * 1.45, -uTexel.y * 1.35);
      vec2 shPerp = vec2(uTexel.x * 0.95, uTexel.y * 0.95);
      float coastContact = (
        getMask(vUv + shDir * 0.9) * 0.28 +
        getMask(vUv + shDir * 1.8 + shPerp * 0.55) * 0.16 +
        getMask(vUv + shDir * 1.8 - shPerp * 0.55) * 0.16 +
        getMask(vUv + shDir * 3.0 + shPerp * 1.05) * 0.11 +
        getMask(vUv + shDir * 3.0 - shPerp * 1.05) * 0.11 +
        getMask(vUv + shDir * 4.4 + shPerp * 1.55) * 0.09 +
        getMask(vUv + shDir * 4.4 - shPerp * 1.55) * 0.09
      );
      float shelf = (
        getMask(vUv + vec2(uTexel.x * 16.0, 0.0)) + getMask(vUv - vec2(uTexel.x * 16.0, 0.0)) +
        getMask(vUv + vec2(0.0, uTexel.y * 16.0)) + getMask(vUv - vec2(0.0, uTexel.y * 16.0))
      ) * 0.25;

      ${palette ? `oceanDeep = vec3(${palette.sea}); oceanShallow = mix(oceanDeep, vec3(1.), .6); oceanShadow = oceanDeep * .75;` : ''}
      vec3 oceanCol = mix(oceanDeep, oceanShallow, shelf * 0.36);
      float coastalBand = smoothstep(0.02, 0.32, coastContact);
      float waterShadow = clamp((coastContact * 0.58 + softShadow * coastalBand * 0.22) * (1.0 - mask * 0.7), 0.0, 0.52);
      oceanCol = mix(oceanCol, oceanShadow, waterShadow);

      if (mask < 0.04) {
        gl_FragColor = vec4(oceanCol, 1.0);
        return;
      }

      float dx = uTexel.x;
      float dy = uTexel.y;
      float hL = getH(vUv - vec2(dx, 0.0));
      float hR = getH(vUv + vec2(dx, 0.0));
      float hU = getH(vUv - vec2(0.0, dy));
      float hD = getH(vUv + vec2(0.0, dy));
      float hUL = getH(vUv + vec2(-dx, -dy));
      float hUR = getH(vUv + vec2(dx, -dy));
      float hDL = getH(vUv + vec2(-dx, dy));
      float hDR = getH(vUv + vec2(dx, dy));

      float gx = (hUL + 2.0 * hL + hDL) - (hUR + 2.0 * hR + hDR);
      float gz = (hUL + 2.0 * hU + hUR) - (hDL + 2.0 * hD + hDR);
      float wxStep = 8.0 * dx * ${WORLD_W.toFixed(2)};
      float wzStep = 8.0 * dy * ${WORLD_H.toFixed(2)};
      float normalGain = mix(1.05, 1.24, uZoomFactor);
      vec3 n = normalize(vec3((gx / wxStep) * normalGain, 1.0, (gz / wzStep) * normalGain));

      float hAvgNear = (hL + hR + hU + hD) * 0.25;
      float hAvgMid = (
        getH(vUv + vec2(dx * 3.0, 0.0)) + getH(vUv - vec2(dx * 3.0, 0.0)) +
        getH(vUv + vec2(0.0, dy * 3.0)) + getH(vUv - vec2(0.0, dy * 3.0))
      ) * 0.25;
      float cavity = clamp(1.0 - max(0.0, (hAvgNear - h) * 26.0 + (hAvgMid - h) * 11.0), 0.78, 1.03);

      float ndotl = max(dot(n, sunDir), 0.0);
      float backSlope = clamp(-dot(n, sunDir), 0.0, 1.0);
      float slope = clamp(1.0 - n.y, 0.0, 1.0);
      float hRel = clamp(h / max(0.001, uHeightScale * 0.72), 0.0, 1.0);

      vec3 colHighlight = vec3(0.945, 0.922, 0.875);
      vec3 colBase      = vec3(0.872, 0.828, 0.752);
      vec3 colMidtone   = vec3(0.772, 0.718, 0.632);
      vec3 colShadow    = vec3(0.576, 0.529, 0.463);

      ${palette ? `colBase = vec3(${palette.land}); colMidtone = vec3(${palette.hills});` : ''}
      vec3 albedo = mix(colBase, colMidtone, smoothstep(0.08, 0.58, slope * 0.95 + hRel * 0.35));
      albedo = mix(albedo, colHighlight, smoothstep(0.42, 0.92, hRel) * (0.45 + 0.55 * ndotl));

      float directLit = ndotl * (1.0 - softShadow * 0.65);
      vec3 terrainCol = albedo * (0.72 + 0.32 * directLit);
      terrainCol = mix(terrainCol, colShadow, clamp((backSlope * 0.42 + softShadow * 0.38) * (0.28 + 0.72 * slope), 0.0, 0.52));
      terrainCol *= cavity;
      terrainCol += oceanShallow * (0.04 + 0.04 * backSlope) * (1.0 - directLit);
      terrainCol = warmMatteShoulder(terrainCol);

      vec3 finalCol = mix(oceanCol, terrainCol, smoothstep(0.16, 0.84, mask));
      gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
    }
  `,
    ),
  )
  gl.linkProgram(prog)

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const initCam = CAMERA_PRESETS[initialPreset]
  const cam = { yaw: initCam.yaw, pitch: initCam.pitch, dist: initCam.dist, tx: initCam.tx, tz: initCam.tz }
  const targetCam = { ...cam }
  let introStart: number | undefined

  let activeLayer: TerrainLayer = 'topography'
  let explicitExploration = false
  let lastReportedMode: 'presentation' | 'exploration' = 'presentation'
  let lastReportedRegion = ''
  let lastHeading = 0

  let dragging = false
  let dragButton = 0
  let lx = 0
  let ly = 0

  const onPointerDown = (e: PointerEvent) => {
    dragging = true
    dragButton = e.button
    lx = e.clientX
    ly = e.clientY
    canvas.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return
    requestDraw()
    const dx = e.clientX - lx
    const dy = e.clientY - ly
    lx = e.clientX
    ly = e.clientY
    if (dragButton === 2 || e.shiftKey) {
      const panScale = cam.dist * 0.0014
      targetCam.tx = Math.max(-2.4, Math.min(2.4, targetCam.tx - dx * panScale))
      targetCam.tz = Math.max(-1.05, Math.min(1.05, targetCam.tz - dy * panScale))
    } else {
      targetCam.yaw = Math.max(-0.55, Math.min(0.55, targetCam.yaw + dx * 0.0045))
      targetCam.pitch = Math.max(0.55, Math.min(1.48, targetCam.pitch + dy * 0.004))
    }
  }
  const onPointerUp = () => {
    dragging = false
  }
  const onContextMenu = (e: MouseEvent) => e.preventDefault()
  const onWheel = (e: WheelEvent) => {
    // Keep native scrolling through the narrative, including city close-ups.
    if (callbacks?.palette === 'f' || ((!explicitExploration || callbacks?.palette === 'd') && !e.ctrlKey)) return
    requestDraw()
    e.preventDefault()
    targetCam.dist = Math.max(1.55, Math.min(6.2, targetCam.dist + e.deltaY * 0.0022))
    if (targetCam.dist < 3.85) explicitExploration = true
  }

  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerUp)
  canvas.addEventListener('contextmenu', onContextMenu)
  canvas.addEventListener('wheel', onWheel, { passive: false })

  const buildMs = Math.round(performance.now() - t0)
  const frameTimes: number[] = []
  let lastNow = 0
  let rafId = 0
  let disposed = false

  callbacks?.onLodChange?.('LOD0 · Nasional (1024×400 SRTM)')

  let visible = true
  function requestDraw() {
    if (visible && !disposed && !rafId) rafId = requestAnimationFrame(renderFrame)
  }

  function renderFrame(now: number) {
    rafId = 0
    if (disposed) return
    const dt = Math.min(100, now - lastNow)
    if (lastNow) frameTimes.push(dt)
    lastNow = now
    if (frameTimes.length > 45) frameTimes.shift()

    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2)
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr))
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    gl!.viewport(0, 0, canvas.width, canvas.height)

    const lerp = reducedMotion ? 1 : 0.11
    cam.yaw += (targetCam.yaw - cam.yaw) * lerp
    cam.pitch += (targetCam.pitch - cam.pitch) * lerp
    cam.dist += (targetCam.dist - cam.dist) * lerp
    cam.tx += (targetCam.tx - cam.tx) * lerp
    cam.tz += (targetCam.tz - cam.tz) * lerp

    if (introStart !== undefined) {
      const t = Math.min(1, (now - introStart) / 1400)
      const offset = (1 - t) ** 3
      cam.dist = targetCam.dist + 2.7 * offset
      cam.pitch = targetCam.pitch - .42 * offset
      cam.yaw = targetCam.yaw + .14 * offset
      if (t >= 1) introStart = undefined
    }
    const wantLod1 = Boolean(lod1 && cam.dist < 3.65)
    const activeTex = wantLod1 && lod1 ? lod1 : lod0
    const nextLodKey: 'LOD0' | 'LOD1' = wantLod1 ? 'LOD1' : 'LOD0'
    if (nextLodKey !== activeLodKey) {
      activeLodKey = nextLodKey
      lodSwitchCount++
      callbacks?.onLodChange?.(wantLod1 ? 'LOD1 · Regional (2048×800 SRTM)' : 'LOD0 · Nasional (1024×400 SRTM)')
    }

    const isExploring = explicitExploration || targetCam.dist < 3.85
    const mode: 'presentation' | 'exploration' = isExploring ? 'exploration' : 'presentation'
    const regionInfo = isExploring ? inferRegionFromWorld(targetCam.tx, targetCam.tz) : null
    const regionKey = regionInfo ? regionInfo.name : ''
    const headingDeg = Math.round((-cam.yaw * 180) / Math.PI)
    if (callbacks?.onStateChange && (mode !== lastReportedMode || regionKey !== lastReportedRegion || headingDeg !== lastHeading)) {
      lastHeading = headingDeg
      lastReportedMode = mode
      lastReportedRegion = regionKey
      callbacks.onStateChange({ mode, region: regionInfo, headingDeg, dist: Number(cam.dist.toFixed(2)), lod: activeLodKey })
    }

    const aspect = canvas.width / Math.max(1, canvas.height)
    const responsiveDist = palette ? cam.dist * Math.max(.95, 2.04 / aspect) : aspect < 1 ? cam.dist * (1.22 / Math.max(0.56, aspect)) : cam.dist
    const ex = cam.tx + Math.sin(cam.yaw) * Math.cos(cam.pitch) * responsiveDist
    const ey = Math.sin(cam.pitch) * responsiveDist
    const ez = cam.tz + Math.cos(cam.yaw) * Math.cos(cam.pitch) * responsiveDist

    const mvp = mat4Mul(mat4Perspective(0.54, aspect, 0.1, 35), mat4LookAt([ex, ey, ez], [cam.tx, 0.015, cam.tz], [0, 1, 0]))

    gl!.clearColor(0, 0, 0, 0)
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT)
    gl!.enable(gl!.DEPTH_TEST)

    const zoomFactor = Math.max(0, Math.min(1, (5.2 - cam.dist) / 3.5))
    const heightScale = 0.135 * exaggeration

    gl!.useProgram(prog)
    gl!.uniformMatrix4fv(gl!.getUniformLocation(prog, 'uMvp'), false, mvp)
    gl!.uniform2f(gl!.getUniformLocation(prog, 'uTexel'), 1 / activeTex.w, 1 / activeTex.h)
    gl!.uniform1f(gl!.getUniformLocation(prog, 'uHeightScale'), heightScale)
    gl!.uniform1f(gl!.getUniformLocation(prog, 'uZoomFactor'), zoomFactor)
    gl!.activeTexture(gl!.TEXTURE0)
    gl!.bindTexture(gl!.TEXTURE_2D, activeTex.tex)
    gl!.uniform1i(gl!.getUniformLocation(prog, 'uHeightTex'), 0)

    gl!.bindBuffer(gl!.ARRAY_BUFFER, vbo)
    const aVert = gl!.getAttribLocation(prog, 'aVert')
    gl!.enableVertexAttribArray(aVert)
    gl!.vertexAttribPointer(aVert, 4, gl!.FLOAT, false, 0, 0)
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, ibo)
    gl!.drawElements(gl!.TRIANGLES, indices.length, indexType, 0)

    if (callbacks?.onProjectMarkers) {
      const def = DATA_LAYERS[activeLayer]
      const matched = def.filter(currentRows)
      const cw = canvas.clientWidth || window.innerWidth
      const ch = canvas.clientHeight || window.innerHeight
      if (callbacks.onIslands && !isExploring) {
        callbacks.onIslands(Object.values(REGIONS).flatMap(({name, lon, lat}) => {
          const [x, z] = lonLatToWorld(lon, lat)
          const pt = projectPoint([x, .035, z], mvp, cw, ch)
          return pt ? [{ name, x: pt.x, y: pt.y }] : []
        }))
      }
      const padX = 60
      const padY = 44
      const byCity = new Map<string, ProjectedMarker>()
      for (const r of matched) {
        const coords = resolveCoords(r.region)
        if (!coords) continue
        const [wx, wz] = lonLatToWorld(coords[0], coords[1])
        const pt = projectPoint([wx, 0.035, wz], mvp, cw, ch)
        if (!pt || (palette && (pt.x < 0 || pt.x > cw || pt.y < 0 || pt.y > ch))) continue
        const sx = Math.max(padX, Math.min(Math.max(padX, cw - padX), pt.x))
        const sy = Math.max(padY, Math.min(Math.max(padY, ch - padY), pt.y))
        const existing = byCity.get(r.region)
        if (existing) {
          existing.count++
        } else {
          byCity.set(r.region, { city: r.region, count: 1, category: r.category, sx, sy })
        }
      }
      callbacks.onProjectMarkers(Array.from(byCity.values()))
    }

    const moving = Math.max(
      Math.abs(cam.dist - targetCam.dist), Math.abs(cam.pitch - targetCam.pitch),
      Math.abs(cam.yaw - targetCam.yaw), Math.abs(cam.tx - targetCam.tx),
      Math.abs(cam.tz - targetCam.tz),
    ) > 0.00001
    if (moving) requestDraw()
    else lastNow = 0
  }

  const sizeObserver = new ResizeObserver(requestDraw)
  sizeObserver.observe(canvas)
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) requestDraw()
    else {
      cancelAnimationFrame(rafId)
      rafId = 0
      lastNow = 0
    }
  })
  visibilityObserver.observe(canvas)
  requestDraw()

  const controller: TerrainController = {
    playIntro() {
      if (reducedMotion) return
      introStart = performance.now()
      requestDraw()
    },
    stopIntro() {
      if (introStart === undefined) return
      introStart = undefined
      Object.assign(cam, targetCam)
      requestDraw()
    },
    setCameraPreset(key) {
      const pPreset = CAMERA_PRESETS[key] || CAMERA_PRESETS.overview
      explicitExploration = false
      requestDraw()
      Object.assign(targetCam, pPreset)
      callbacks?.onStateChange?.({ mode: 'presentation', region: null, headingDeg: 0, dist: pPreset.dist, lod: 'LOD0' })
    },
    focusRegion(key) {
      const lower = key.toLowerCase()
      const r =
        (REGIONS as Record<string, RegionInfo>)[lower] ||
        Object.values(REGIONS).find((reg) => reg.name.toLowerCase().includes(lower) || reg.matchTerms.some((t) => lower.includes(t)))
      if (!r) return false
      const [wx, wz] = lonLatToWorld(r.lon, r.lat)
      requestDraw()
      explicitExploration = true
      targetCam.tx = wx
      targetCam.tz = wz
      targetCam.dist = r.dist
      targetCam.pitch = r.pitch
      targetCam.yaw = 0.0
      callbacks?.onStateChange?.({ mode: 'exploration', region: r, headingDeg: 0, dist: r.dist, lod: lod1 ? 'LOD1' : 'LOD0' })
      return true
    },
    focusCity(query) {
      const q = query.trim().toLowerCase()
      if (!q) return false
      const coords = resolveCoords(q)
      if (!coords) return this.focusRegion(q)
      const [wx, wz] = lonLatToWorld(coords[0], coords[1])
      const inferred = inferRegionFromWorld(wx, wz)
      requestDraw()
      explicitExploration = true
      targetCam.tx = wx
      targetCam.tz = wz
      targetCam.dist = 1.75
      targetCam.pitch = 1.24
      targetCam.yaw = 0.0
      callbacks?.onStateChange?.({
        mode: 'exploration',
        region: {
          ...inferred,
          name: `${query.trim()} · ${inferred.name}`,
        },
        headingDeg: 0,
        dist: 1.75,
        lod: lod1 ? 'LOD1' : 'LOD0',
      })
      return true
    },
    enterExploration() {
      requestDraw()
      explicitExploration = true
      if (targetCam.dist > 3.4) targetCam.dist = 3.1
      targetCam.pitch = 1.26
      targetCam.tz = 0.0
      callbacks?.onStateChange?.({
        mode: 'exploration',
        region: inferRegionFromWorld(targetCam.tx, targetCam.tz),
        headingDeg: Math.round((-cam.yaw * 180) / Math.PI),
        dist: targetCam.dist,
        lod: lod1 ? 'LOD1' : 'LOD0',
      })
    },
    returnToPresentation(presetKey = initialPreset) {
      explicitExploration = false
      const pPreset = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.overview
      requestDraw()
      Object.assign(targetCam, pPreset)
      callbacks?.onStateChange?.({ mode: 'presentation', region: null, headingDeg: 0, dist: pPreset.dist, lod: 'LOD0' })
    },
    reset() {
      this.returnToPresentation(initialPreset)
    },
    setLayer(layer) {
      requestDraw()
      activeLayer = DATA_LAYERS[layer] ? layer : 'topography'
    },
    setRows(rows) {
      requestDraw()
      currentRows = rows
    },
    getStats() {
      const avgDt = frameTimes.length ? frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length : 16.7
      const curTex = activeLodKey === 'LOD1' && lod1 ? lod1 : lod0
      return {
        buildMs,
        avgFrameMs: Number(avgDt.toFixed(1)),
        estFps: Math.round(1000 / Math.max(1, avgDt)),
        triangles: MESH_X * MESH_Z * 2,
        meshSegments: `${MESH_X}×${MESH_Z}`,
        activeLod: activeLodKey,
        textureRes: `${curTex.w}×${curTex.h}`,
        boundTextureWidth: curTex.w,
        boundTextureHeight: curTex.h,
        texelU: Number((1 / curTex.w).toFixed(7)),
        texelV: Number((1 / curTex.h).toFixed(7)),
        lod0Ready: Boolean(lod0),
        lod1Ready: Boolean(lod1),
        lodSwitchCount,
        cameraDist: Number(cam.dist.toFixed(2)),
        activeLayer,
        matchedReports: DATA_LAYERS[activeLayer].filter(currentRows).length,
      }
    },
    destroy() {
      disposed = true
      visibilityObserver.disconnect()
      sizeObserver.disconnect()
      cancelAnimationFrame(rafId)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      canvas.removeEventListener('contextmenu', onContextMenu)
      canvas.removeEventListener('wheel', onWheel)
    },
  }

  return controller
}
