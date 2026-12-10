import { useEffect, useMemo, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Layers3,
  Map as MapIcon,
  Network,
  ScanLine,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { counts, publicItems } from '../community/data'
import { getCategoryColor, MAP_BORDER_COLOR, MAP_CANVAS_COLOR, MAP_HIGHLIGHT_COLOR } from '../styles/tokens'
import { usePreview } from '../state'

maplibregl.setWorkerUrl(workerUrl)

const places = [
  ['Medan', 98.67, 3.6],
  ['Bandung', 107.61, -6.92],
  ['Semarang', 110.42, -6.97],
  ['Yogyakarta', 110.36, -7.8],
  ['Surabaya', 112.75, -7.25],
  ['Makassar', 119.43, -5.15],
] as const

const pipeline = [
  [
    'Aspirasi',
    'Teks warga masuk dengan wilayah dan kategori pilihan untuk dicatat dengan nomor pelacakan unik.',
    'INPUT · "Trotoar menuju halte sekolah terputus di simpang timur."',
  ],
  [
    'Analisis bahasa',
    'Tokenisasi, normalisasi bahasa Indonesia, ekstraksi topik, dan klasifikasi awal dalam simulasi NLP.',
    'TOKEN · ["trotoar", "halte", "sekolah", "terputus"] → Infrastruktur',
  ],
  [
    'Bukti',
    'Catatan sumber resmi dan laporan lapangan dibandingkan dengan klaim beserta cakupan datanya.',
    'VERIFIKASI · Register 8/12 ruas · 2 dokumen pembanding ditemukan',
  ],
  [
    'Informasi publik',
    'Hasil yang lolos peninjauan privasi moderator tampil transparan pada peta dan ringkasan publik.',
    'STATUS · Publikasi disetujui · Diteruskan ke unit wilayah',
  ],
] as const

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    const ok = Boolean(gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return ok
  } catch {
    return false
  }
}

function makeHex(lon: number, lat: number, r: number): [number, number][] {
  const pts: [number, number][] = []
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i
    pts.push([lon + r * Math.cos(a), lat + r * Math.sin(a) * 0.92])
  }
  pts.push(pts[0])
  return pts
}

export default function Atlas() {
  const { items } = usePreview()
  const [selected, select] = useState(1)
  const [focusedCity, setFocusedCity] = useState(false)
  const [mode, setMode] = useState(0)
  const [stage, setStage] = useState(0)
  const [webglOk, setWebglOk] = useState(() => hasWebGL())
  const [mapReady, setMapReady] = useState(false)
  const mapBoxRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)

  const publicData = useMemo(() => publicItems(items), [items])
  const regionCounts = useMemo(() => new Map(counts(publicData, 'region').map((r) => [r.name, r.value])), [publicData])

  const cityStats = useMemo(
    () =>
      places.map(([name, lon, lat]) => {
        const rows = publicData.filter((a) => a.region === name)
        const topCat = counts(rows, 'category')[0]?.name ?? 'Infrastruktur'
        const resolved = rows.filter((a) => a.status === 'Diselesaikan').length
        return {
          name,
          lon,
          lat,
          total: regionCounts.get(name) ?? 0,
          topCat,
          resolved,
          color: getCategoryColor(topCat),
        }
      }),
    [publicData, regionCounts],
  )

  const current = cityStats[selected]
  const maxVal = Math.max(1, ...cityStats.map((c) => c.total))
  function pickCity(index: number) {
    setFocusedCity(true)
    select(index)
  }

  function choose(delta: number) {
    setFocusedCity(true)
    select((i) => (i + delta + places.length) % places.length)
  }

  const geoSources = useMemo(() => {
    const columns = {
      type: 'FeatureCollection' as const,
      features: cityStats.map((c, idx) => ({
        type: 'Feature' as const,
        properties: {
          idx,
          name: c.name,
          height: Math.round((c.total / maxVal) * 380000) + 60000,
          color: idx === selected ? MAP_HIGHLIGHT_COLOR : c.color,
        },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [makeHex(c.lon, c.lat, idx === selected ? 0.62 : 0.44)],
        },
      })),
    }
    const rings = {
      type: 'FeatureCollection' as const,
      features: cityStats.map((c, idx) => ({
        type: 'Feature' as const,
        properties: { idx, selected: idx === selected ? 1 : 0, color: idx === selected ? MAP_HIGHLIGHT_COLOR : c.color },
        geometry: { type: 'Point' as const, coordinates: [c.lon, c.lat] },
      })),
    }
    return { columns, rings }
  }, [cityStats, maxVal, selected])

  useEffect(() => {
    if (mode !== 0 || !webglOk || !mapBoxRef.current) return
    let cancelled = false
    let map: maplibregl.Map | null = null
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    ;(async () => {
      try {
        const res = await fetch(`${window.location.origin}/indonesia-geo.json`)
        if (!res.ok) throw new Error('GeoJSON unavailable')
        const worldGeo = await res.json()
        if (cancelled || !mapBoxRef.current) return

        const instance = new maplibregl.Map({
          container: mapBoxRef.current,
          bounds: [[94, -11], [142, 7]],
          fitBoundsOptions: { padding: 28 },
          pitch: reduced ? 0 : 34,
          bearing: reduced ? 0 : -5,
          attributionControl: false,
          interactive: true,
          renderWorldCopies: false,
          style: {
            version: 8,
            sources: {
              world: { type: 'geojson', data: worldGeo },
              columns: { type: 'geojson', data: geoSources.columns },
              rings: { type: 'geojson', data: geoSources.rings },
            },
            layers: [
              { id: 'bg', type: 'background', paint: { 'background-color': MAP_CANVAS_COLOR } },
              {
                id: 'other-land',
                type: 'fill',
                source: 'world',
                filter: ['!=', ['get', 'isIndonesia'], true],
                paint: { 'fill-color': '#112132', 'fill-opacity': 0.92 },
              },
              {
                id: 'id-glow',
                type: 'line',
                source: 'world',
                filter: ['==', ['get', 'isIndonesia'], true],
                paint: { 'line-color': MAP_BORDER_COLOR, 'line-width': 3, 'line-opacity': 0.2 },
              },
              {
                id: 'id-land',
                type: 'fill',
                source: 'world',
                filter: ['==', ['get', 'isIndonesia'], true],
                paint: { 'fill-color': '#18334A' },
              },
              {
                id: 'id-border',
                type: 'line',
                source: 'world',
                filter: ['==', ['get', 'isIndonesia'], true],
                paint: { 'line-color': MAP_BORDER_COLOR, 'line-width': 1.1, 'line-opacity': 0.75 },
              },
              {
                id: 'city-halo',
                type: 'circle',
                source: 'rings',
                paint: {
                  'circle-radius': ['case', ['==', ['get', 'selected'], 1], 22, 11],
                  'circle-color': ['get', 'color'],
                  'circle-opacity': ['case', ['==', ['get', 'selected'], 1], 0.28, 0.14],
                  'circle-stroke-width': 1.2,
                  'circle-stroke-color': ['get', 'color'],
                },
              },
              {
                id: 'city-pillars',
                type: 'fill-extrusion',
                source: 'columns',
                paint: {
                  'fill-extrusion-color': ['get', 'color'],
                  'fill-extrusion-height': ['get', 'height'],
                  'fill-extrusion-base': 0,
                  'fill-extrusion-opacity': 0.94,
                },
              },
            ],
          },
        })

        instance.on('load', () => setMapReady(true))
        instance.on('error', () => {
          if (!cancelled) setWebglOk(false)
        })
        instance.on('click', 'city-pillars', (e) => {
          const idx = Number(e.features?.[0]?.properties?.idx)
          if (!Number.isNaN(idx)) pickCity(idx)
        })
        instance.on('mouseenter', 'city-pillars', () => {
          instance.getCanvas().style.cursor = 'pointer'
        })
        instance.on('mouseleave', 'city-pillars', () => {
          instance.getCanvas().style.cursor = ''
        })

        map = instance
        mapRef.current = instance
      } catch {
        if (!cancelled) setWebglOk(false)
      }
    })()

    return () => {
      cancelled = true
      map?.remove()
      mapRef.current = null
      setMapReady(false)
    }
  }, [mode, webglOk])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    ;(map.getSource('columns') as maplibregl.GeoJSONSource | undefined)?.setData(geoSources.columns)
    ;(map.getSource('rings') as maplibregl.GeoJSONSource | undefined)?.setData(geoSources.rings)
    if (!focusedCity) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    map.easeTo({
      center: [current.lon + 1.2, current.lat + 0.6],
      zoom: 4.9,
      pitch: reduced ? 0 : 54,
      bearing: reduced ? 0 : -14 + selected * 4,
      duration: reduced ? 0 : 620,
    })
  }, [geoSources, current.lon, current.lat, selected, mapReady, focusedCity])

  return (
    <section className="atlas-v3" aria-label="Atlas aspirasi interaktif">
      <div className="atlas-v3-top">
        <div className="atlas-v3-brand">
          <span className="atlas-v3-pulse" aria-hidden="true" />
          <div>
            <strong>Geo Intelligence 3D</strong>
            <small>Atlas Aspirasi Nusantara</small>
          </div>
        </div>
        <div className="atlas-v3-tabs" role="group" aria-label="Mode pratinjau atlas">
          <button type="button" aria-pressed={mode === 0} onClick={() => setMode(0)}>
            <MapIcon size={14} /> Peta
          </button>
          <button type="button" aria-pressed={mode === 1} onClick={() => setMode(1)}>
            <ScanLine size={14} /> Alur NLP
          </button>
        </div>
      </div>

      {mode === 0 ? (
        <>
          <div className="atlas-v3-viewport">
            {webglOk && (
              <div
                ref={mapBoxRef}
                className="atlas-v3-webgl"
                style={{ opacity: mapReady ? 1 : 0, transition: 'opacity 260ms ease' }}
                aria-label={`Peta 3D interaktif Indonesia. ${current.name} memiliki ${current.total} aspirasi publik.`}
              />
            )}
            {(!webglOk || !mapReady) && (
              <div className="atlas-v3-fallback" style={{ position: webglOk ? 'absolute' : 'relative', inset: 0 }}>
                <svg
                  className="atlas-v3-svg"
                  viewBox="0 45 720 320"
                  role="img"
                  aria-label={`Persebaran enam wilayah contoh. ${current.name} memiliki ${current.total} aspirasi publik.`}
                >
                  <defs>
                    <pattern id="hero-grid-v3" width="28" height="28" patternUnits="userSpaceOnUse">
                      <path d="M28 0H0V28" fill="none" stroke="rgba(96,165,250,0.14)" strokeWidth="0.7" />
                    </pattern>
                  </defs>
                  <rect width="720" height="440" fill="url(#hero-grid-v3)" />
                  <image href="/atlas.svg" width="720" height="440" opacity="0.88" />
                  {cityStats.map((c, i) => {
                    const x = (c.lon - 93) * 14.4
                    const y = (11 - c.lat) * 14.8 + 30
                    const isSel = i === selected
                    const h = 14 + Math.round((c.total / maxVal) * 34)
                    return (
                      <g
                        key={c.name}
                        role="button"
                        tabIndex={0}
                        aria-label={`${c.name} · ${c.total} aspirasi`}
                        onClick={() => pickCity(i)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            pickCity(i)
                          }
                        }}
                        className="atlas-v3-pin"
                      >
                        <ellipse
                          cx={x}
                          cy={y}
                          rx={isSel ? 16 : 9}
                          ry={isSel ? 8 : 4.5}
                          fill={isSel ? MAP_HIGHLIGHT_COLOR : c.color}
                          fillOpacity="0.28"
                        />
                        <rect
                          x={x - (isSel ? 5 : 3.5)}
                          y={y - h}
                          width={isSel ? 10 : 7}
                          height={h}
                          rx="3"
                          fill={isSel ? MAP_HIGHLIGHT_COLOR : c.color}
                          stroke={MAP_CANVAS_COLOR}
                          strokeWidth="1.2"
                        />
                        <text
                          x={x}
                          y={y - h - 7}
                          textAnchor="middle"
                          className={'atlas-v3-pin-label ' + (isSel ? 'is-active' : '')}
                        >
                          {c.name}
                        </text>
                      </g>
                    )
                  })}
                </svg>
              </div>
            )}

            <div className="atlas-v3-hud-badge">
              <Compass size={13} />
              <span>{webglOk ? 'WebGL 3D · Geser & Putar' : 'Mode Peta Lokal'}</span>
            </div>

            <div className="atlas-v3-city-pills" role="group" aria-label="Pilih kota pada atlas">
              {cityStats.map((c, i) => (
                <button
                  key={c.name}
                  type="button"
                  className={i === selected ? 'active' : ''}
                  aria-pressed={i === selected}
                  onClick={() => pickCity(i)}
                >
                  <i style={{ background: i === selected ? MAP_HIGHLIGHT_COLOR : c.color }} />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="atlas-readout atlas-v3-readout">
            <div className="atlas-v3-readout-main">
              <small>TELEMETRI WILAYAH TERPILIH</small>
              <strong>
                {current.name}
                <span className="atlas-v3-count">{current.total} aspirasi publik</span>
              </strong>
              <div className="atlas-v3-submeta">
                <span>
                  <i style={{ background: current.color }} /> Dominan: {current.topCat}
                </span>
                <span>·</span>
                <span>{current.resolved} diselesaikan</span>
              </div>
            </div>
            <div className="atlas-v3-arrows">
              <button type="button" aria-label="Wilayah sebelumnya" onClick={() => choose(-1)}>
                <ChevronLeft size={17} />
              </button>
              <button type="button" aria-label="Wilayah berikutnya" onClick={() => choose(1)}>
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="atlas-flow atlas-v3-flow">
          <div className="atlas-v3-flow-head">
            <span className="atlas-v3-flow-icon">
              <Network size={22} />
            </span>
            <div>
              <small>PIPELINE INTELIJENSI BAHASA</small>
              <span>Tahap {stage + 1} dari {pipeline.length}</span>
            </div>
          </div>
          <motion.div
            key={stage}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="atlas-v3-flow-card"
          >
            <h3>{pipeline[stage][0]}</h3>
            <p>{pipeline[stage][1]}</p>
            <code className="atlas-v3-code">
              <Sparkles size={13} />
              {pipeline[stage][2]}
            </code>
          </motion.div>
          <div className="atlas-v3-steps">
            {pipeline.map(([name], i) => (
              <button
                key={name}
                type="button"
                onClick={() => setStage(i)}
                aria-label={name}
                aria-pressed={i === stage}
              >
                <span>0{i + 1}</span>
                <b>{name}</b>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="atlas-v3-bottom">
        <span>Data simulasi interaktif · Natural Earth 1:50m</span>
        <Link to="/terhubung/dashboard" title="Buka Command Center 3D">
          <Layers3 size={15} />
          <span>Buka Peta Penuh</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>
    </section>
  )
}
