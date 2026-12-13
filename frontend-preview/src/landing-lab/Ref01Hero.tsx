import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Search, SlidersHorizontal, ArrowDown, ChevronUp } from 'lucide-react'
import type { AtlasRecord } from './LivingAtlas'
import {
  CAMERA_PRESETS,
  DATA_LAYERS,
  REGIONS,
  mountIndonesiaTerrain,
  type CameraPresetKey,
  type ProjectedMarker,
  type RegionInfo,
  type RegionKey,
  type TerrainController,
  type TerrainLayer,
  type TerrainStats,
} from './terrainWebgl'
import './ref01-hero.css'

declare global {
  interface Window {
    __REF023_STATS__?: () => TerrainStats | null
  }
}

const CAMERA_ORDER: CameraPresetKey[] = ['hero', 'editorial', 'overview']
const LAYER_ORDER: TerrainLayer[] = ['topography', 'aspirasi', 'infrastruktur', 'kesehatan', 'tindaklanjut']
const REGION_ORDER: RegionKey[] = ['sumatra', 'jawa', 'kalimantan', 'sulawesi', 'papua']

export default function Ref01Hero({
  rows,
  status,
  onPickCity,
}: {
  rows: AtlasRecord[]
  status?: ReactNode
  onPickCity: (city: string) => void
}) {
  const controls = useRef<HTMLDetailsElement>(null)
  const latest = useRef({ rows, layer: 'topography' as TerrainLayer })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const markerLayerRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<TerrainController | null>(null)

  const [camPreset, setCamPreset] = useState<CameraPresetKey>('overview')
  const [layer, setLayer] = useState<TerrainLayer>('topography')
  const [mode, setMode] = useState<'presentation' | 'exploration'>('presentation')
  const [activeRegion, setActiveRegion] = useState<RegionInfo | null>(null)
  const [headingDeg, setHeadingDeg] = useState(0)
  const [lodLabel, setLodLabel] = useState('NASA SRTM · Natural Earth · LOD0 · Nasional (1024×400 SRTM)')
  const [mode2D, setMode2D] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [mapError, setMapError] = useState(false)

  const activeLayerDef = DATA_LAYERS[layer]
  const matchedLayerRows = useMemo(() => activeLayerDef.filter(rows), [activeLayerDef, rows])

  const regionalMatches = useMemo(() => {
    if (!activeRegion) return []
    const terms = activeRegion.matchTerms
    const nameLower = activeRegion.name.toLowerCase()
    return rows.filter((r) => {
      const reg = r.region.toLowerCase()
      return nameLower.includes(reg) || terms.some((t) => reg.includes(t))
    })
  }, [activeRegion, rows])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || mode2D) {
      if (markerLayerRef.current) markerLayerRef.current.innerHTML = ''
      return
    }
    const abort = new AbortController()
    let disposed = false

    mountIndonesiaTerrain(canvas, rows, abort.signal, {
      initialPreset: 'overview',
      onLodChange: (label) => {
        if (!disposed) setLodLabel(`NASA SRTM · Natural Earth · ${label}`)
      },
      onStateChange: (ev) => {
        if (disposed) return
        setMode(ev.mode)
        setActiveRegion(ev.region)
        setHeadingDeg(ev.headingDeg)
      },
      onProjectMarkers: (markers: ProjectedMarker[]) => {
        const container = markerLayerRef.current
        if (!container) return
        markers.forEach(({ city, count, sx, sy }, index) => {
          let button = container.children[index] as HTMLButtonElement | undefined
          if (!button) {
            button = document.createElement('button')
            button.type = 'button'
            button.className = 'ref02-marker'
            button.append(document.createElement('span'), document.createElement('b'))
            container.append(button)
          }
          if (button.dataset.city !== city || button.children[1].textContent !== String(count)) {
            button.dataset.city = city
            button.setAttribute('aria-label', city + ': ' + count + ' laporan')
            button.children[0].textContent = city
            button.children[1].textContent = String(count)
          }
          button.style.left = sx.toFixed(1) + 'px'
          button.style.top = sy.toFixed(1) + 'px'
        })
        while (container.childElementCount > markers.length) container.lastElementChild?.remove()
      },
    })
      .then((ctrl) => {
        if (disposed) {
          ctrl?.destroy()
          return
        }
        if (!ctrl) {
          setMode2D(true)
          return
        }
        controllerRef.current = ctrl
        ctrl.setRows(latest.current.rows)
        ctrl.setLayer(latest.current.layer)
        window.__REF023_STATS__ = () => ctrl.getStats()
      })
      .catch(() => {
        if (!disposed) {
          setMapError(true)
          setMode2D(true)
        }
      })

    return () => {
      disposed = true
      abort.abort()
      controllerRef.current?.destroy()
      controllerRef.current = null
      delete window.__REF023_STATS__
    }
    // Mount WebGL context once per 2D/3D toggle; live rows & layers update without rebuilding GPU buffers
  }, [mode2D])

  useEffect(() => {
    latest.current.rows = rows
    controllerRef.current?.setRows(rows)
  }, [rows])

  useEffect(() => {
    latest.current.layer = layer
    controllerRef.current?.setLayer(layer)
    if (layer === 'topography' && markerLayerRef.current) {
      markerLayerRef.current.innerHTML = ''
    }
  }, [layer])

  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (controls.current && !controls.current.contains(event.target as Node)) controls.current.open = false
    }
    window.addEventListener('pointerdown', dismiss)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMenuOpen(false)
      if (controls.current?.open) {
        controls.current.open = false
        controls.current.querySelector('summary')?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  function handleSearch(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return
    const q = query.trim()
    if (!q) return
    controllerRef.current?.focusCity(q)
    const matchedRow = rows.find((r) => r.region.toLowerCase().includes(q.toLowerCase()))
    if (matchedRow) onPickCity(matchedRow.region)
  }

  function handleMarkerClick(e: React.MouseEvent<HTMLDivElement>) {
    const target = (e.target as HTMLElement).closest<HTMLButtonElement>('.ref02-marker')
    const city = target?.getAttribute('data-city')
    if (city) {
      onPickCity(city)
      controllerRef.current?.focusCity(city)
    }
  }

  return (
    <section id="atlas" className="ref01-stage" aria-label="Atlas Topografi 3D NASA SRTM AspirasiLens">
      <div className="ref01-canvas-wrap">
        {!mode2D && (
          <canvas
            ref={canvasRef}
            className="ref01-canvas"
            aria-label="Peta topografi 3D NASA SRTM Indonesia interaktif"
          />
        )}
        <div
          ref={markerLayerRef}
          className="ref02-marker-layer"
          aria-label="Penanda laporan publik"
          onClick={handleMarkerClick}
        />
        {mode2D && (
          <div className="ref01-fallback">
            <img src="/atlas.svg" alt="Peta 2D kepulauan Indonesia" />
          </div>
        )}
      </div>

      <header className="ref01-top">
        <div className="ref01-top-left">
          <Link className="ref01-brand" to="/" aria-label="AspirasiLens Beranda">
            <img src="/lens.svg" width="28" height="28" alt="" />
            <span className="ref01-brand-stack">
              <span>ASPIRASI</span>
              <span>LENS</span>
            </span>
          </Link>
        </div>

        <div className="ref01-top-center">
          <label className="ref01-search">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearch}
              placeholder="Cari pulau atau kota (Kalimantan, Sulawesi, Bandung…)"
              aria-label="Cari pulau atau kota Indonesia"
            />
            <Search size={14} aria-hidden="true" />
          </label>
        </div>

        <div className="ref01-top-right">
          <Link className="ref02-btn-primary ref02-top-cta" to="/aspirasi/baru">
            Sampaikan Aspirasi ↗
          </Link>
          <button
            type="button"
            className="ref02-btn-ghost"
            aria-label="Buka menu navigasi"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            Menu
          </button>
        </div>
      </header>

      <div className={'ref02-presentation-hero' + (mode === 'exploration' ? ' is-dismissed' : '')}>
        <h1>
          SUARA WARGA
          <br />
          DALAM SATU PETA
        </h1>
        <p>
          Relief topografi nyata Indonesia (NASA SRTM) yang menghubungkan laporan layanan publik warga lintas kepulauan.
        </p>
        <div className="ref02-hero-actions">
          <Link className="ref02-btn-primary" to="/aspirasi/baru">
            Sampaikan Aspirasi ↗
          </Link>
          <button
            type="button"
            className="ref02-btn-ghost"
            onClick={() => controllerRef.current?.enterExploration()}
          >
            Masuk Mode Eksplorasi
          </button>
        </div>
        {rows[0] && (
          <aside className="ref01-latest" aria-label="Laporan publik terbaru">
            Terbaru ({rows[0].region}):{' '}
            <Link to={`/aspirasi?id=${encodeURIComponent(rows[0].id)}`}>{rows[0].title} ↗</Link>
          </aside>
        )}
      </div>

      {mode === 'exploration' && activeRegion && (
        <aside className="ref02-geo-inspector" aria-label="Inspektor Geografis Regional">
          <span className="ref02-insp-kicker">Inspektor Geografis Regional</span>
          <h2>{activeRegion.name}</h2>

          <div className="ref02-insp-section">
            <span className="ref02-insp-label">Bentang Alam Fisik</span>
            <p>{activeRegion.islandGeo}</p>
          </div>
          <div className="ref02-insp-section">
            <span className="ref02-insp-label">Cakupan Administratif</span>
            <p>{activeRegion.adminNote}</p>
          </div>
          <div className="ref02-insp-section">
            <span className="ref02-insp-label">Laporan Tersedia</span>
            <p>
              {regionalMatches.length > 0
                ? `${regionalMatches.length} dari ${rows.length} laporan aktif cocok (${regionalMatches
                    .slice(0, 3)
                    .map((m) => `${m.region} · ${m.category}`)
                    .join('; ')}).`
                : `Belum ada laporan yang cocok pada dataset aktif (n = ${rows.length}). Ketiadaan laporan pada sampel tidak berarti tidak ada kebutuhan layanan publik.`}
            </p>
          </div>

          <div className="ref02-region-chips" role="group" aria-label="Pilih kawasan Indonesia">
            {REGION_ORDER.map((rk) => {
              const info = REGIONS[rk]
              const isSelected = activeRegion.name.toLowerCase().includes(rk)
              return (
                <button
                  key={rk}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => controllerRef.current?.focusRegion(rk)}
                >
                  {rk === 'jawa' ? 'Jawa & Bali' : info.name.replace(' (Wilayah RI)', '')}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            className="ref02-btn-primary ref02-btn-return"
            onClick={() => controllerRef.current?.returnToPresentation(camPreset)}
          >
            ← Kembali ke Tampilan Nasional
          </button>
        </aside>
      )}

      {menuOpen && (
        <aside className="ref01-drawer" aria-label="Menu navigasi AspirasiLens">
          <div className="ref01-drawer-head">
            <strong>AspirasiLens</strong>
            <button type="button" className="ref02-btn-ghost" onClick={() => setMenuOpen(false)}>
              Tutup
            </button>
          </div>
          <nav aria-label="Navigasi publik">
            <Link to="/dashboard" onClick={() => setMenuOpen(false)}>Dasbor terhubung</Link>
            <Link to="/aspirasi" onClick={() => setMenuOpen(false)}>Aspirasi Publik</Link>
            <Link to="/aspirasi/baru" onClick={() => setMenuOpen(false)}>Sampaikan Aspirasi</Link>
            <Link to="/kebutuhan" onClick={() => setMenuOpen(false)}>Analisis Kebutuhan</Link>
            <Link to="/program" onClick={() => setMenuOpen(false)}>Program Pemerintah</Link>
            <Link to="/informasi" onClick={() => setMenuOpen(false)}>Informasi Publik</Link>
            <Link to="/transparansi" onClick={() => setMenuOpen(false)}>Transparansi Data</Link>
            <Link to="/akun" onClick={() => setMenuOpen(false)}>Masuk / Akun</Link>
          </nav>
        </aside>
      )}

      <footer className="ref02-dock-stack">
        {(status || mapError) && (
          <div className="ref01-status-bar">
            {status ?? <span role="status">Mode 2D aktif. Daftar wilayah tetap tersedia di bawah.</span>}
          </div>
        )}

        {layer !== 'topography' && (
          <div className="ref02-layer-legend" role="status" aria-live="polite">
            <strong>{activeLayerDef.label}</strong> · {matchedLayerRows.length} dari {rows.length} laporan aktif cocok —{' '}
            {activeLayerDef.encoding}
          </div>
        )}

        <div className="ref02-dock-row">
          <div className="ref02-actions">
            <details ref={controls} className="ref02-settings">
              <summary className="ref02-btn-ghost">
                <SlidersHorizontal size={16} /> Atur peta <ChevronUp size={15} />
              </summary>
              <div className="ref02-carto-dock" role="toolbar" aria-label="Kontrol kamera dan lapisan data peta">
                <div className="ref02-dock-group" role="group" aria-label="Preset kamera">
                  {CAMERA_ORDER.map((ck) => (
                    <button
                      key={ck}
                      type="button"
                      className="ref02-seg-btn"
                      data-cam={ck}
                      aria-pressed={camPreset === ck && mode === 'presentation'}
                      onClick={() => {
                        setCamPreset(ck)
                        controllerRef.current?.setCameraPreset(ck)
                      }}
                    >
                      {CAMERA_PRESETS[ck].label}
                    </button>
                  ))}
                </div>

                <span className="ref02-compass" title="Orientasi Utara Geografis">
                  U {headingDeg > 0 ? `+${headingDeg}` : headingDeg}°
                </span>

                <button
                  type="button"
                  className="ref02-seg-btn"
                  onClick={() => controllerRef.current?.returnToPresentation(camPreset)}
                >
                  Reset
                </button>

                <span className="ref02-dock-divider" aria-hidden="true" />

                <div className="ref02-dock-group" role="group" aria-label="Lapisan data">
                  {LAYER_ORDER.map((lk) => (
                    <button
                      key={lk}
                      type="button"
                      className="ref02-seg-btn ref02-layer-btn"
                      data-layer={lk}
                      aria-pressed={layer === lk}
                      onClick={() => setLayer(lk)}
                    >
                      {DATA_LAYERS[lk].label}
                    </button>
                  ))}
                </div>

                <span className="ref02-dock-divider" aria-hidden="true" />

                <button
                  type="button"
                  className="ref02-seg-btn"
                  aria-pressed={mode2D}
                  onClick={() => setMode2D((v) => !v)}
                >
                  {mode2D ? '3D' : '2D'}
                </button>
              </div>

            </details>
            <a className="ref02-btn-primary" href={status ? "#journey" : "#pulse"}>{status ? "Lanjut membaca" : "Lihat laporan"} <ArrowDown size={16} /></a>
          </div>
          <div className="ref02-dock-meta">{lodLabel}</div>
        </div>
      </footer>
    </section>
  )
}
