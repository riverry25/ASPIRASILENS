import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { useGeoRenderer } from './useGeoRenderer'
import {
  Box,
  Compass,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  PanelRight,
  Plus,
  Radio,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
} from 'lucide-react'
import { RegionalPanel } from './RegionalPanel'
import type { GeoRow as Row } from './geoData'
import { getCategoryColor, MAP_HIGHLIGHT_COLOR, STAGE_ORDER } from '../styles/tokens'
import { inSnapshot } from './geoData'
import { CivicTimeMachine } from './CivicTimeMachine'
import { aggregateCities, buildGeoSources } from './geoSources'
import './geo.css'
import { IndonesiaMap3D } from './IndonesiaMap3D'

type MapMode = 'extrusion' | '2d' | 'intensity'
export default function GeoIntelligenceMap({
  items,
  selectedRegion,
  onSelectRegion,
  selectedCategory = '',
  onSelectCategory,
  selectedStage = '',
  onSelectStage,
  linkedPrograms,
  until,
  onUntil,
  exploreParams,
  exploreBasePath = '/aspirasi',
  sourceLabel = 'Data Publik Langsung',
  timelineDetail,
  summary,
  filters,
  detail,
}: {
  items: Row[]
  selectedRegion: string
  onSelectRegion: (region: string) => void
  selectedCategory?: string
  onSelectCategory?: (cat: string) => void
  selectedStage?: string
  onSelectStage?: (stg: string) => void
  linkedPrograms?: { id: string; title: string; region: string; category: string }[]
  until?: string
  onUntil?: (day: string) => void
  exploreParams?: URLSearchParams
  exploreBasePath?: string
  sourceLabel?: string
  timelineDetail?: ReactNode
  summary?: ReactNode
  filters?: ReactNode
  detail?: ReactNode
}) {
  const shellRef = useRef<HTMLDivElement | null>(null)
  const [mode, setMode] = useState<MapMode>(() =>
    window.matchMedia('(max-width: 640px)').matches ? '2d' : 'extrusion',
  )
  const [showCorridors, setShowCorridors] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [showLegend, setShowLegend] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [localUntil, setLocalUntil] = useState('')
  const cutoff = until ?? localUntil
  const [indicator, setIndicator] = useState('Aspirasi')
  const [toolsOverride, setToolsOverride] = useState<boolean | undefined>(false)
  const [inspectorOverride, setInspectorOverride] = useState<boolean>()
  const [wideView, setWideView] = useState(() => window.matchMedia('(min-width: 1200px)').matches)
  const showTools = toolsOverride ?? wideView
  const showInspector = inspectorOverride ?? wideView
  const panelId = useId()
  const toolsButton = useRef<HTMLButtonElement>(null)
  const inspectorButton = useRef<HTMLButtonElement>(null)
  const setCutoff = (value: string) => {
    if (onUntil) onUntil(value)
    else setLocalUntil(value)
  }

  const scopedRows = useMemo(
    () =>
      items.filter(
        (r) =>
          (!selectedCategory || r.category === selectedCategory) && (!selectedStage || r.stage === selectedStage),
      ),
    [items, selectedCategory, selectedStage],
  )
  const bucketRows = useMemo(
    () =>
      selectedRegion
        ? scopedRows.filter((r) => r.region.trim().toLowerCase() === selectedRegion.trim().toLowerCase())
        : scopedRows,
    [scopedRows, selectedRegion],
  )
  const timeFilteredItems = useMemo(() => scopedRows.filter((r) => inSnapshot(r, cutoff)), [scopedRows, cutoff])
  const aggregated = useMemo(() => aggregateCities(timeFilteredItems), [timeFilteredItems])
  const geoData = useMemo(
    () => buildGeoSources(aggregated, selectedRegion, indicator),
    [aggregated, selectedRegion, indicator],
  )

  const { containerRef, mapRef, webglOk, mapReady, hoveredRegion, fallbackReason } = useGeoRenderer({
    aggregated,
    geoData,
    selectedRegion,
    onSelectRegion,
    mode,
    showGrid,
    showCorridors,
    showLabels,
  })
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1200px)')
    const resize = () => setWideView(media.matches)
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])

  const indicatorMax = Math.max(
    0,
    ...aggregated.cities.map((c) =>
      indicator === 'Aspirasi' ? c.count : c.rows.filter((row) => row.stage === indicator).length,
    ),
  )
  const allCategories = Array.from(new Set(items.map((r) => r.category).filter(Boolean))).sort()

  const toggleFullscreen = () => {
    if (!shellRef.current) return
    if (!document.fullscreenElement) shellRef.current.requestFullscreen?.().catch(() => {})
    else document.exitFullscreen?.().catch(() => {})
  }

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const resetCamera = () => {
    onSelectRegion('')
    mapRef.current?.fitBounds(
      [
        [94, -11],
        [142, 6],
      ],
      { padding: 28, bearing: 0, pitch: mode === 'extrusion' ? 40 : 0, duration: reduced() ? 0 : 400 },
    )
  }

  return (
    <section ref={shellRef} className="cmd-deck v41-geo" data-tools={showTools} data-inspector={showInspector} aria-label="AspirasiLens Geo Intelligence Command Deck" onKeyDown={(event) => {
      if (event.key !== 'Escape' || wideView) return
      if (showTools) {
        setToolsOverride(false)
        toolsButton.current?.focus()
      }
      if (showInspector) {
        setInspectorOverride(false)
        inspectorButton.current?.focus()
      }
    }}>
      <header className="cmd-deck-bar">
        <div className="cmd-deck-title">
          <span className="cmd-live-dot" aria-hidden="true" />
          <strong>Peta aspirasi</strong>
          <span className="cmd-source-tag">{sourceLabel}</span>
        </div>
        <button
          type="button"
          ref={toolsButton}
          className="geo-tools-toggle"
          aria-expanded={showTools}
          aria-controls={panelId + '-tools'}
          onClick={() => {
            setToolsOverride(!showTools)
            if (!wideView && !showTools) setInspectorOverride(false)
          }}
        >
          <SlidersHorizontal size={15} />
          Lapisan & filter
        </button>
        <div className="cmd-mode-pills" role="group" aria-label="Mode visualisasi peta">
          <button
            type="button"
            disabled={!webglOk}
            aria-pressed={mode === 'extrusion' && webglOk}
            className={mode === 'extrusion' && webglOk ? 'active' : ''}
            onClick={() => setMode('extrusion')}
          >
            <Box size={13} /> Peta 3D
          </button>
          <button
            type="button"
            aria-pressed={mode === '2d' || !webglOk}
            className={mode === '2d' || !webglOk ? 'active' : ''}
            onClick={() => setMode('2d')}
          >
            <Layers size={13} /> 2D Regional
          </button>
          <button
            type="button"
            aria-pressed={mode === 'intensity' && webglOk}
            disabled={!webglOk}
            className={mode === 'intensity' && webglOk ? 'active' : ''}
            onClick={() => setMode('intensity')}
          >
            <Radio size={13} /> Intensitas
          </button>
        </div>
        <button
          type="button"
          ref={inspectorButton}
          className="geo-tools-toggle"
          aria-expanded={showInspector}
          aria-controls={panelId + '-inspector'}
          onClick={() => {
            setInspectorOverride(!showInspector)
            if (!wideView && !showInspector) setToolsOverride(false)
          }}
        >
          <PanelRight size={16} aria-hidden="true" /> Inspektor
        </button>
      </header>

      <div className="cmd-deck-body">
        {/* LEFT DOCKED LAYER & FILTER RAIL */}
        <aside id={panelId + '-tools'} className={'cmd-left-rail ' + (showTools ? 'open' : '')} aria-label="Lapisan peta dan penyaring" hidden={!showTools}>
          {filters}
          <div className="cmd-rail-sec">
            <span className="cmd-rail-head">
              <SlidersHorizontal size={13} /> Lapisan Peta
            </span>
            <label className="cmd-switch">
              <span>Kolom 3D Wilayah</span>
              <input
                type="checkbox"
                disabled={!webglOk}
                checked={webglOk && mode === 'extrusion'}
                onChange={(e) => setMode(e.target.checked ? 'extrusion' : '2d')}
              />
            </label>
            <label className="cmd-switch">
              <span>Kategori dominan serupa</span>
              <input
                type="checkbox"
                disabled={!webglOk}
                checked={webglOk && showCorridors}
                onChange={(e) => setShowCorridors(e.target.checked)}
              />
            </label>
            <label className="cmd-switch">
              <span>Grid Koordinat</span>
              <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} />
            </label>
            <label className="cmd-switch">
              <span>Label Kota</span>
              <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} />
            </label>
            <label className="cmd-switch">
              <span>Legenda Peta</span>
              <input type="checkbox" checked={showLegend} onChange={(e) => setShowLegend(e.target.checked)} />
            </label>
          </div>

          <label className="cmd-rail-sec">
            <span className="cmd-rail-head">Indikator volume</span>
            <select aria-label="Indikator volume" value={indicator} onChange={(e) => setIndicator(e.target.value)}>
              {['Aspirasi', ...new Set(items.map((r) => r.stage))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {onSelectCategory && !filters && (
            <div className="cmd-rail-sec">
              <span className="cmd-rail-head">Filter Kategori</span>
              <select
                aria-label="Filter kategori peta"
                value={selectedCategory}
                onChange={(e) => onSelectCategory(e.target.value)}
              >
                <option value="">Semua Kategori</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          {onSelectStage && (
            <div className="cmd-rail-sec">
              <span className="cmd-rail-head">Tahap Layanan</span>
              <select
                aria-label="Filter tahap peta"
                value={selectedStage}
                onChange={(e) => onSelectStage(e.target.value)}
              >
                <option value="">Semua Tahap</option>
                {STAGE_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="cmd-rail-sec">
            <span className="cmd-rail-head">Wilayah Aktif</span>
            <div className="cmd-region-chips" role="group" aria-label="Pilih wilayah pada peta">
              {aggregated.cities
                .filter((c) => c.count > 0 || selectedRegion.toLowerCase() === c.key)
                .map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={selectedRegion.toLowerCase() === c.key}
                    className={selectedRegion.toLowerCase() === c.key ? 'active' : ''}
                    onClick={() => onSelectRegion(selectedRegion.toLowerCase() === c.key ? '' : c.rawRegion)}
                  >
                    <span>{c.label}</span>
                    <b>{c.count}</b>
                  </button>
                ))}
              {aggregated.unmapped.map((u) => (
                <button
                  key={u.label}
                  type="button"
                  aria-pressed={selectedRegion.toLowerCase() === u.label.toLowerCase()}
                  className={selectedRegion.toLowerCase() === u.label.toLowerCase() ? 'active' : ''}
                  onClick={() =>
                    onSelectRegion(selectedRegion.toLowerCase() === u.label.toLowerCase() ? '' : u.label)
                  }
                >
                  <span>{u.label}</span>
                  <b>{u.count}</b>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* CENTER HEROIC 3D WEBGL VIEWPORT */}
        <div className="cmd-map-center">
          <div className="cmd-map-frame">
            {webglOk ? (
              <div ref={containerRef} className="geo-canvas" />
            ) : (
              <IndonesiaMap3D
                items={timeFilteredItems}
                selectedRegion={selectedRegion}
                onSelectRegion={onSelectRegion}
                indicator={indicator}
                showGrid={showGrid}
                showLabels={showLabels}
                reason={fallbackReason}
              />
            )}
            {webglOk && !mapReady && (
              <span className="geo-busy" role="status">
                Memuat garis pantai lokal…
              </span>
            )}
            {hoveredRegion && webglOk && (
              <span className="geo-busy">
                {hoveredRegion} · {timeFilteredItems.filter((r) => r.region === hoveredRegion).length} aspirasi
              </span>
            )}

            {showLegend && (
              <div className="geo-legend" aria-label="Legenda peta">
                <strong>
                  {webglOk && mode === 'extrusion' ? 'Tinggi kolom' : 'Luas simbol'} · {indicator.toLowerCase()}
                </strong>
                <div className="geo-legend-items">
                  <span>
                    <i style={{ background: MAP_HIGHLIGHT_COLOR }} /> Terpilih
                  </span>
                  {[...new Set(aggregated.cities.filter((c) => c.count).map((c) => c.topCategory))].map((name) => (
                    <span key={name}>
                      <i style={{ background: getCategoryColor(name) }} />
                      {name}
                    </span>
                  ))}
                </div>
                <small>Skala 0–{indicatorMax} laporan · agregat kota</small>
              </div>
            )}

            {/* Floating Bottom-Right Camera Stack */}
            <div className="cmd-float-cam" role="group" aria-label="Kontrol kamera peta">
              <button
                type="button"
                title="Hadapkan utara"
                aria-label="Hadapkan utara"
                disabled={!webglOk}
                onClick={() => mapRef.current?.rotateTo(0, { duration: reduced() ? 0 : 250 })}
              >
                <Compass size={15} />
              </button>
              <button
                type="button"
                title="Ubah kemiringan"
                aria-label="Ubah kemiringan"
                disabled={!webglOk || mode !== 'extrusion'}
                onClick={() => {
                  const map = mapRef.current
                  map?.easeTo({ pitch: map.getPitch() > 38 ? 25 : 55, duration: reduced() ? 0 : 250 })
                }}
              >
                <Box size={15} />
              </button>
              <button
                type="button"
                title="Perbesar"
                aria-label="Perbesar peta"
                disabled={!webglOk}
                onClick={() => mapRef.current?.zoomIn({ duration: reduced() ? 0 : 200 })}
              >
                <Plus size={15} />
              </button>
              <button
                type="button"
                title="Perkecil"
                aria-label="Perkecil peta"
                disabled={!webglOk}
                onClick={() => mapRef.current?.zoomOut({ duration: reduced() ? 0 : 200 })}
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                title="Putar kamera"
                disabled={!webglOk}
                aria-label="Putar kamera peta"
                onClick={() =>
                  mapRef.current?.rotateTo((mapRef.current.getBearing() ?? 0) + 22, {
                    duration: reduced() ? 0 : 300,
                  })
                }
              >
                <RotateCw size={15} />
              </button>
              <button
                type="button"
                title={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
                aria-label="Layar penuh peta"
                onClick={toggleFullscreen}
              >
                {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
              <button type="button" title="Reset kamera" aria-label="Reset kamera peta" onClick={resetCamera}>
                <RotateCcw size={15} />
              </button>
            </div>
          </div>

          <CivicTimeMachine rows={bucketRows} until={cutoff} select={setCutoff} />
        </div>

        <RegionalPanel
          id={panelId + '-inspector'}
          hidden={!showInspector}
          summary={summary}
          timeline={timelineDetail}
          detail={detail}
          onSelectCategory={onSelectCategory}
          onSelectStage={onSelectStage}
          {...{
            items,
            timeFilteredItems,
            selectedRegion,
            onSelectRegion,
            selectedCategory,
            selectedStage,
            cutoff,
            exploreBasePath,
            exploreParams,
            sourceLabel,
            linkedPrograms,
          }}
        />
      </div>
    </section>
  )
}
