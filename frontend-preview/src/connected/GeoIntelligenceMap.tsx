import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import {
  ArrowRight,
  Box,
  Compass,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
} from 'lucide-react'
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Row } from './api'
import { getCategoryColor, STAGE_COLORS, STAGE_ORDER } from '../styles/tokens'
import { IndonesiaMap3D } from './IndonesiaMap3D'

maplibregl.setWorkerUrl(workerUrl)

type MapMode = 'extrusion' | '2d' | 'intensity'
type RightTab = 'overview' | 'categories' | 'stages' | 'recent'
type CityDef = { key: string; label: string; lon: number; lat: number }

const CITIES: CityDef[] = [
  { key: 'medan', label: 'Medan', lon: 98.67, lat: 3.6 },
  { key: 'jakarta', label: 'Jakarta', lon: 106.85, lat: -6.2 },
  { key: 'bandung', label: 'Bandung', lon: 107.61, lat: -6.92 },
  { key: 'semarang', label: 'Semarang', lon: 110.42, lat: -6.97 },
  { key: 'yogyakarta', label: 'Yogyakarta', lon: 110.36, lat: -7.8 },
  { key: 'surabaya', label: 'Surabaya', lon: 112.75, lat: -7.25 },
  { key: 'denpasar', label: 'Denpasar', lon: 115.22, lat: -8.67 },
  { key: 'balikpapan', label: 'Balikpapan', lon: 116.85, lat: -1.24 },
  { key: 'makassar', label: 'Makassar', lon: 119.43, lat: -5.15 },
  { key: 'jayapura', label: 'Jayapura', lon: 140.71, lat: -2.53 },
]

const INDONESIA_CENTER: [number, number] = [116.8, -2.6]

function makeHexagon(lon: number, lat: number, radiusDeg: number): [number, number][] {
  const pts: [number, number][] = []
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i
    pts.push([lon + radiusDeg * Math.cos(angle), lat + radiusDeg * Math.sin(angle) * 0.92])
  }
  pts.push(pts[0])
  return pts
}

function makeGraticule() {
  const features: Array<{
    type: 'Feature'
    properties: Record<string, never>
    geometry: { type: 'LineString'; coordinates: [number, number][] }
  }> = []
  for (let lon = 95; lon <= 145; lon += 5) {
    features.push({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: [[lon, -12], [lon, 8]] },
    })
  }
  for (let lat = -10; lat <= 6; lat += 4) {
    features.push({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: [[92, lat], [145, lat]] },
    })
  }
  return { type: 'FeatureCollection' as const, features }
}

const GRATICULE_GEO = makeGraticule()

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export default function GeoIntelligenceMap({
  items,
  selectedRegion,
  onSelectRegion,
  selectedCategory = '',
  onSelectCategory,
  selectedStage = '',
  onSelectStage,
  exploreBasePath = '/terhubung/publik',
  sourceLabel = 'Data Terhubung · Supabase',
}: {
  items: Row[]
  selectedRegion: string
  onSelectRegion: (region: string) => void
  selectedCategory?: string
  onSelectCategory?: (cat: string) => void
  selectedStage?: string
  onSelectStage?: (stg: string) => void
  exploreBasePath?: string
  sourceLabel?: string
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const shellRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<maplibregl.Marker[]>([])
  const onSelectRef = useRef(onSelectRegion)

  const [webglOk, setWebglOk] = useState(() => hasWebGL())
  const [mapReady, setMapReady] = useState(false)
  const [mode, setMode] = useState<MapMode>('extrusion')
  const [rightTab, setRightTab] = useState<RightTab>('overview')
  const [showCorridors, setShowCorridors] = useState(true)
  const [showGrid, setShowGrid] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [showLegend, setShowLegend] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null)
  const [timeStep, setTimeStep] = useState<number>(-1) // -1 = Semua periode
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    onSelectRef.current = onSelectRegion
  }, [onSelectRegion])

  // Derive Civic Time Machine periods from actual item timestamps (or history dates)
  const timeBuckets = useMemo(() => {
    const dates = items
      .map((r) => (r as Row & { created_at?: string }).created_at || r.history?.[0]?.date || '')
      .filter(Boolean)
      .map((d) => d.slice(0, 10))
      .sort()
    const unique = Array.from(new Set(dates))
    if (unique.length < 2) return []
    const stepSize = Math.max(1, Math.ceil(unique.length / 4))
    const buckets: { label: string; until: string; count: number }[] = []
    for (let i = 0; i < unique.length; i += stepSize) {
      const until = unique[Math.min(unique.length - 1, i + stepSize - 1)]
      const count = items.filter((r) => {
        const d = ((r as Row & { created_at?: string }).created_at || r.history?.[0]?.date || '').slice(0, 10)
        return !d || d <= until
      }).length
      buckets.push({ label: `Hingga ${until}`, until, count })
    }
    return buckets
  }, [items])

  useEffect(() => {
    if (!playing || !timeBuckets.length) return
    const timer = window.setInterval(() => {
      setTimeStep((prev) => {
        const next = prev + 1
        if (next >= timeBuckets.length) {
          setPlaying(false)
          return -1
        }
        return next
      })
    }, 1400)
    return () => window.clearInterval(timer)
  }, [playing, timeBuckets])

  const timeFilteredItems = useMemo(() => {
    let base = items
    if (selectedCategory) base = base.filter((r) => r.category === selectedCategory)
    if (selectedStage) base = base.filter((r) => r.stage === selectedStage)
    if (timeStep >= 0 && timeBuckets[timeStep]) {
      const until = timeBuckets[timeStep].until
      base = base.filter((r) => {
        const d = ((r as Row & { created_at?: string }).created_at || r.history?.[0]?.date || '').slice(0, 10)
        return !d || d <= until
      })
    }
    return base
  }, [items, selectedCategory, selectedStage, timeStep, timeBuckets])

  const aggregated = useMemo(() => {
    const byKey = new Map<
      string,
      { label: string; rows: Row[]; count: number; resolved: number; topCategory: string }
    >()
    for (const r of timeFilteredItems) {
      const k = r.region.trim().toLowerCase()
      if (!k) continue
      const entry = byKey.get(k) ?? { label: r.region.trim(), rows: [], count: 0, resolved: 0, topCategory: r.category }
      entry.rows.push(r)
      entry.count += 1
      if (r.stage === 'Diselesaikan') entry.resolved += 1
      byKey.set(k, entry)
    }

    let maxCount = 1
    for (const v of byKey.values()) {
      if (v.count > maxCount) maxCount = v.count
      const catCounts = new Map<string, number>()
      for (const r of v.rows) catCounts.set(r.category, (catCounts.get(r.category) ?? 0) + 1)
      let bestCat = v.topCategory
      let bestN = 0
      for (const [cat, n] of catCounts.entries()) {
        if (n > bestN) {
          bestN = n
          bestCat = cat
        }
      }
      v.topCategory = bestCat
    }

    const cities = CITIES.map((c) => {
      const hit = byKey.get(c.key)
      return {
        ...c,
        rawRegion: hit?.label ?? c.label,
        count: hit?.count ?? 0,
        resolved: hit?.resolved ?? 0,
        topCategory: hit?.topCategory ?? 'Lainnya',
        rows: hit?.rows ?? [],
      }
    })

    const knownKeys = new Set(CITIES.map((c) => c.key))
    const unmapped = Array.from(byKey.entries())
      .filter(([k]) => !knownKeys.has(k))
      .map(([, v]) => v)

    return { cities, maxCount, unmapped }
  }, [timeFilteredItems])

  const geoData = useMemo(() => {
    const activeCities = aggregated.cities.filter((c) => c.count > 0)
    const corridors = {
      type: 'FeatureCollection' as const,
      features: activeCities.slice(0, -1).map((c, idx) => {
        const next = activeCities[idx + 1]
        const midLon = (c.lon + next.lon) / 2
        const midLat = (c.lat + next.lat) / 2 + 1.4
        return {
          type: 'Feature' as const,
          properties: {},
          geometry: {
            type: 'LineString' as const,
            coordinates: [
              [c.lon, c.lat],
              [midLon, midLat],
              [next.lon, next.lat],
            ],
          },
        }
      }),
    }

    const pedestals = {
      type: 'FeatureCollection' as const,
      features: aggregated.cities.map((c) => {
        const isSel = selectedRegion.trim().toLowerCase() === c.key
        const radius = isSel ? 0.78 : c.count > 0 ? 0.62 : 0.3
        return {
          type: 'Feature' as const,
          properties: {
            color: isSel ? '#5EEAD4' : c.count > 0 ? '#1E3A4C' : '#142D40',
            height: c.count > 0 ? 18000 : 4000,
          },
          geometry: { type: 'Polygon' as const, coordinates: [makeHexagon(c.lon, c.lat, radius)] },
        }
      }),
    }

    const columns = {
      type: 'FeatureCollection' as const,
      features: aggregated.cities.map((c) => {
        const isSel = selectedRegion.trim().toLowerCase() === c.key
        const radius = isSel ? 0.48 : c.count > 0 ? 0.38 : 0.2
        const height = c.count > 0 ? 75000 + Math.round((c.count / aggregated.maxCount) * 320000) : 9000
        const color = isSel ? '#5EEAD4' : c.count > 0 ? getCategoryColor(c.topCategory) : '#334155'
        return {
          type: 'Feature' as const,
          properties: {
            key: c.key,
            label: c.label,
            rawRegion: c.rawRegion,
            count: c.count,
            height,
            color,
          },
          geometry: { type: 'Polygon' as const, coordinates: [makeHexagon(c.lon, c.lat, radius)] },
        }
      }),
    }

    const points = {
      type: 'FeatureCollection' as const,
      features: aggregated.cities.map((c) => {
        const isSel = selectedRegion.trim().toLowerCase() === c.key
        return {
          type: 'Feature' as const,
          properties: {
            key: c.key,
            rawRegion: c.rawRegion,
            count: c.count,
            color: isSel ? '#5EEAD4' : c.count > 0 ? getCategoryColor(c.topCategory) : '#64748B',
            radiusPx: isSel ? 13 : c.count > 0 ? 8 + Math.round((c.count / aggregated.maxCount) * 10) : 4,
            haloPx: c.count > 0 ? 22 + Math.round((c.count / aggregated.maxCount) * 28) : 0,
          },
          geometry: { type: 'Point' as const, coordinates: [c.lon, c.lat] },
        }
      }),
    }

    return { corridors, pedestals, columns, points }
  }, [aggregated, selectedRegion])

  useEffect(() => {
    if (!webglOk || !containerRef.current) return
    let map: maplibregl.Map | null = null
    let cancelled = false
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    ;(async () => {
      try {
        const res = await fetch(`${window.location.origin}/indonesia-geo.json`)
        if (!res.ok) throw new Error('GeoJSON gagal dimuat')
        const worldGeo = await res.json()
        if (cancelled || !containerRef.current) return

        const instance = new maplibregl.Map({
          container: containerRef.current,
          center: INDONESIA_CENTER,
          zoom: 4.18,
          minZoom: 3.2,
          maxZoom: 8.8,
          pitch: reduced ? 0 : 52,
          bearing: reduced ? 0 : -11,
          attributionControl: false,
          canvasContextAttributes: { preserveDrawingBuffer: true },
          style: {
            version: 8,
            sources: {
              world: { type: 'geojson', data: worldGeo },
              graticule: { type: 'geojson', data: GRATICULE_GEO },
              corridors: { type: 'geojson', data: geoData.corridors },
              pedestals: { type: 'geojson', data: geoData.pedestals },
              'city-columns': { type: 'geojson', data: geoData.columns },
              'city-points': { type: 'geojson', data: geoData.points },
            },
            layers: [
              { id: 'ocean', type: 'background', paint: { 'background-color': '#07111C' } },
              {
                id: 'grid-lines',
                type: 'line',
                source: 'graticule',
                paint: { 'line-color': '#1E3A52', 'line-width': 0.7, 'line-opacity': 0.5 },
              },
              {
                id: 'land-neighbor',
                type: 'fill',
                source: 'world',
                filter: ['!=', ['get', 'isIndonesia'], true],
                paint: { 'fill-color': '#0E1F2F', 'fill-opacity': 0.95 },
              },
              {
                id: 'land-indonesia-glow',
                type: 'line',
                source: 'world',
                filter: ['==', ['get', 'isIndonesia'], true],
                paint: { 'line-color': '#0D9488', 'line-width': 3, 'line-opacity': 0.22 },
              },
              {
                id: 'land-indonesia',
                type: 'fill',
                source: 'world',
                filter: ['==', ['get', 'isIndonesia'], true],
                paint: { 'fill-color': '#163349' },
              },
              {
                id: 'land-indonesia-border',
                type: 'line',
                source: 'world',
                filter: ['==', ['get', 'isIndonesia'], true],
                paint: { 'line-color': '#3D7D9E', 'line-width': 1.25 },
              },
              {
                id: 'corridor-lines',
                type: 'line',
                source: 'corridors',
                paint: {
                  'line-color': '#5EEAD4',
                  'line-width': 1.4,
                  'line-opacity': 0.35,
                  'line-dasharray': [3, 3],
                },
              },
              {
                id: 'region-halo',
                type: 'circle',
                source: 'city-points',
                layout: { visibility: 'none' },
                paint: {
                  'circle-radius': ['get', 'haloPx'],
                  'circle-color': ['get', 'color'],
                  'circle-opacity': 0.24,
                  'circle-stroke-width': 1.2,
                  'circle-stroke-color': ['get', 'color'],
                  'circle-stroke-opacity': 0.65,
                },
              },
              {
                id: 'region-circles',
                type: 'circle',
                source: 'city-points',
                layout: { visibility: 'none' },
                paint: {
                  'circle-radius': ['get', 'radiusPx'],
                  'circle-color': ['get', 'color'],
                  'circle-stroke-width': 2,
                  'circle-stroke-color': '#07111C',
                },
              },
              {
                id: 'region-pedestals',
                type: 'fill-extrusion',
                source: 'pedestals',
                paint: {
                  'fill-extrusion-color': ['get', 'color'],
                  'fill-extrusion-height': ['get', 'height'],
                  'fill-extrusion-base': 0,
                  'fill-extrusion-opacity': 0.7,
                },
              },
              {
                id: 'region-3d',
                type: 'fill-extrusion',
                source: 'city-columns',
                paint: {
                  'fill-extrusion-color': ['get', 'color'],
                  'fill-extrusion-height': ['get', 'height'],
                  'fill-extrusion-base': 18000,
                  'fill-extrusion-opacity': 0.95,
                },
              },
            ],
          },
        })

        instance.on('load', () => setMapReady(true))
        instance.on('error', () => {
          if (!mapRef.current) setWebglOk(false)
        })

        const interactiveLayers = ['region-3d', 'region-circles']
        for (const layerId of interactiveLayers) {
          instance.on('mouseenter', layerId, (e) => {
            instance.getCanvas().style.cursor = 'pointer'
            const raw = e.features?.[0]?.properties?.rawRegion
            if (typeof raw === 'string') setHoveredRegion(raw)
          })
          instance.on('mouseleave', layerId, () => {
            instance.getCanvas().style.cursor = ''
            setHoveredRegion(null)
          })
          instance.on('click', layerId, (e) => {
            const raw = e.features?.[0]?.properties?.rawRegion
            if (typeof raw === 'string') onSelectRef.current(raw)
          })
        }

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
  }, [webglOk])

  // Sync live GeoJSON & floating city markers
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    ;(map.getSource('corridors') as maplibregl.GeoJSONSource | undefined)?.setData(geoData.corridors)
    ;(map.getSource('pedestals') as maplibregl.GeoJSONSource | undefined)?.setData(geoData.pedestals)
    ;(map.getSource('city-columns') as maplibregl.GeoJSONSource | undefined)?.setData(geoData.columns)
    ;(map.getSource('city-points') as maplibregl.GeoJSONSource | undefined)?.setData(geoData.points)

    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []
    if (showLabels) {
      for (const c of aggregated.cities) {
        if (c.count <= 0 && selectedRegion.trim().toLowerCase() !== c.key) continue
        const isSel = selectedRegion.trim().toLowerCase() === c.key
        const el = document.createElement('button')
        el.type = 'button'
        el.className = 'geo-city-tag' + (isSel ? ' selected' : '')
        el.textContent = `${c.label} · ${c.count}`
        el.onclick = () => onSelectRef.current(isSel ? '' : c.rawRegion)
        const marker = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -14] })
          .setLngLat([c.lon, c.lat])
          .addTo(map)
        markersRef.current.push(marker)
      }
    }
    return () => {
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []
    }
  }, [geoData, aggregated, selectedRegion, showLabels, mapReady])

  // Sync layer toggles & 2D/3D camera
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    map.setLayoutProperty('region-3d', 'visibility', mode === 'extrusion' ? 'visible' : 'none')
    map.setLayoutProperty('region-pedestals', 'visibility', mode === 'extrusion' ? 'visible' : 'none')
    map.setLayoutProperty('region-circles', 'visibility', mode === 'extrusion' ? 'none' : 'visible')
    map.setLayoutProperty('region-halo', 'visibility', mode === 'intensity' ? 'visible' : 'none')
    map.setLayoutProperty('corridor-lines', 'visibility', showCorridors ? 'visible' : 'none')
    map.setLayoutProperty('grid-lines', 'visibility', showGrid ? 'visible' : 'none')
    map.easeTo({
      pitch: mode === 'extrusion' && !reduced ? 52 : 0,
      bearing: mode === 'extrusion' && !reduced ? -11 : 0,
      duration: reduced ? 0 : 480,
    })
  }, [mode, showCorridors, showGrid, mapReady])

  // Fly to selected region
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const hit = CITIES.find((c) => c.key === selectedRegion.trim().toLowerCase())
    if (hit) {
      map.flyTo({
        center: [hit.lon, hit.lat],
        zoom: 5.85,
        pitch: mode === 'extrusion' && !reduced ? 56 : 0,
        duration: reduced ? 0 : 680,
      })
    } else {
      map.flyTo({
        center: INDONESIA_CENTER,
        zoom: 4.18,
        pitch: mode === 'extrusion' && !reduced ? 52 : 0,
        bearing: mode === 'extrusion' && !reduced ? -11 : 0,
        duration: reduced ? 0 : 600,
      })
    }
  }, [selectedRegion, mapReady, mode])

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  if (!webglOk) {
    return <IndonesiaMap3D items={timeFilteredItems} selectedRegion={selectedRegion} onSelectRegion={onSelectRegion} />
  }

  const panelKey = (selectedRegion || hoveredRegion || '').trim().toLowerCase()
  const activeRows = panelKey
    ? timeFilteredItems.filter((r) => r.region.trim().toLowerCase() === panelKey)
    : timeFilteredItems
  const activeLabel = selectedRegion || hoveredRegion || 'Seluruh Indonesia'

  const catBreakdown = Array.from(
    activeRows.reduce((m, r) => m.set(r.category, (m.get(r.category) ?? 0) + 1), new Map<string, number>()),
  )
    .map(([name, count]) => ({
      name,
      count,
      pct: activeRows.length ? Math.round((count / activeRows.length) * 100) : 0,
      color: getCategoryColor(name),
    }))
    .sort((a, b) => b.count - a.count)

  const stageBreakdown = STAGE_ORDER.map((st) => ({
    stage: st.slice(0, 10),
    full: st,
    jumlah: activeRows.filter((r) => r.stage === st).length,
    color: STAGE_COLORS[st] ?? '#0D9488',
  }))

  const allCategories = Array.from(new Set(items.map((r) => r.category).filter(Boolean))).sort()

  const toggleFullscreen = () => {
    if (!shellRef.current) return
    if (!document.fullscreenElement) shellRef.current.requestFullscreen?.().catch(() => {})
    else document.exitFullscreen?.().catch(() => {})
  }

  const resetCamera = () => {
    onSelectRegion('')
    mapRef.current?.flyTo({
      center: INDONESIA_CENTER,
      zoom: 4.18,
      pitch: mode === 'extrusion' ? 52 : 0,
      bearing: mode === 'extrusion' ? -11 : 0,
      duration: 500,
    })
  }

  return (
    <section ref={shellRef} className="cmd-deck" aria-label="AspirasiLens Geo Intelligence Command Deck">
      <header className="cmd-deck-bar">
        <div className="cmd-deck-title">
          <span className="cmd-live-dot" />
          <strong>ASPIRASILENS GEO INTELLIGENCE</strong>
          <span className="cmd-source-tag">{sourceLabel}</span>
        </div>
        <div className="cmd-mode-pills" role="group" aria-label="Mode visualisasi peta">
          <button type="button" className={mode === 'extrusion' ? 'active' : ''} onClick={() => setMode('extrusion')}>
            <Box size={13} /> 3D Extrusion
          </button>
          <button type="button" className={mode === '2d' ? 'active' : ''} onClick={() => setMode('2d')}>
            <Layers size={13} /> 2D Regional
          </button>
          <button type="button" className={mode === 'intensity' ? 'active' : ''} onClick={() => setMode('intensity')}>
            <Radio size={13} /> Intensitas
          </button>
        </div>
      </header>

      <div className="cmd-deck-body">
        {/* LEFT DOCKED LAYER & FILTER RAIL */}
        <aside className="cmd-left-rail" aria-label="Lapisan peta dan penyaring">
          <div className="cmd-rail-sec">
            <span className="cmd-rail-head">
              <SlidersHorizontal size={13} /> Lapisan Peta
            </span>
            <label className="cmd-switch">
              <span>Kolom 3D Wilayah</span>
              <input
                type="checkbox"
                checked={mode === 'extrusion'}
                onChange={(e) => setMode(e.target.checked ? 'extrusion' : '2d')}
              />
            </label>
            <label className="cmd-switch">
              <span>Jaringan Koridor</span>
              <input type="checkbox" checked={showCorridors} onChange={(e) => setShowCorridors(e.target.checked)} />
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

          {onSelectCategory && (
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
                  className={selectedRegion.toLowerCase() === u.label.toLowerCase() ? 'active' : ''}
                  onClick={() => onSelectRegion(selectedRegion.toLowerCase() === u.label.toLowerCase() ? '' : u.label)}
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
            <div ref={containerRef} className="geo-canvas" />

            {showLegend && (
              <div className="geo-legend" aria-label="Legenda peta">
                <strong>Tinggi Kolom 3D = Volume Aspirasi</strong>
                <div className="geo-legend-items">
                  <span><i style={{ background: '#5EEAD4' }} /> Terpilih</span>
                  <span><i style={{ background: '#0D9488' }} /> Infrastruktur</span>
                  <span><i style={{ background: '#2563EB' }} /> Pendidikan</span>
                  <span><i style={{ background: '#DB2777' }} /> Kesehatan</span>
                  <span><i style={{ background: '#16A34A' }} /> Lingkungan</span>
                </div>
                <small>Natural Earth / world-atlas (ISC) · Agregasi tingkat kota</small>
              </div>
            )}

            {/* Floating Bottom-Right Camera Stack */}
            <div className="cmd-float-cam" role="group" aria-label="Kontrol kamera peta">
              <button type="button" title="Perbesar" aria-label="Perbesar peta" onClick={() => mapRef.current?.zoomIn()}>
                <Plus size={15} />
              </button>
              <button type="button" title="Perkecil" aria-label="Perkecil peta" onClick={() => mapRef.current?.zoomOut()}>
                <Minus size={15} />
              </button>
              <button
                type="button"
                title="Putar kamera"
                aria-label="Putar kamera peta"
                onClick={() => mapRef.current?.rotateTo((mapRef.current.getBearing() ?? 0) + 22, { duration: 300 })}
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
                <Compass size={15} />
              </button>
            </div>
          </div>

          {/* Bottom Civic Time Machine / Temporal Strip */}
          <div className="cmd-time-strip" aria-label="Civic Time Machine">
            <div className="cmd-time-ctrl">
              <span className="cmd-rail-head">CIVIC TIME MACHINE</span>
              {timeBuckets.length > 0 ? (
                <button
                  type="button"
                  className="cmd-play-btn"
                  onClick={() => {
                    if (!playing && timeStep === -1) setTimeStep(0)
                    setPlaying((v) => !v)
                  }}
                >
                  {playing ? <Pause size={12} /> : <Play size={12} />}
                  {playing ? 'Jeda' : 'Putar Waktu'}
                </button>
              ) : (
                <small>Snapshot terkini</small>
              )}
            </div>
            <div className="cmd-time-cards">
              <button
                type="button"
                className={'cmd-time-card ' + (timeStep === -1 ? 'active' : '')}
                onClick={() => {
                  setPlaying(false)
                  setTimeStep(-1)
                }}
              >
                <strong>Semua Periode</strong>
                <span>{items.length} aspirasi terverifikasi</span>
              </button>
              {timeBuckets.map((b, idx) => (
                <button
                  key={b.until}
                  type="button"
                  className={'cmd-time-card ' + (timeStep === idx ? 'active' : '')}
                  onClick={() => {
                    setPlaying(false)
                    setTimeStep(idx)
                  }}
                >
                  <strong>{b.label}</strong>
                  <span>{b.count} aspirasi kumulatif</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT DOCKED TABBED INTELLIGENCE PANEL */}
        <aside className="cmd-right-panel" aria-label="Panel intelijen wilayah">
          <div className="cmd-tabs" role="tablist" aria-label="Tab analisis wilayah">
            {(
              [
                ['overview', 'Ringkasan'],
                ['categories', 'Kategori'],
                ['stages', 'Tahap'],
                ['recent', 'Terbaru'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={rightTab === id}
                className={rightTab === id ? 'active' : ''}
                onClick={() => setRightTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="cmd-region-header">
            <div>
              <small>
                <MapPin size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> CAKUPAN ANALISIS
              </small>
              <h4>{activeLabel}</h4>
            </div>
            {selectedRegion && (
              <button type="button" className="cmd-reset-pill" onClick={() => onSelectRegion('')}>
                <RotateCcw size={12} /> Nasional
              </button>
            )}
          </div>

          {rightTab === 'overview' && (
            <div className="cmd-tab-body">
              <div className="cmd-donut-row">
                <div className="cmd-donut-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={catBreakdown.length ? catBreakdown : [{ name: 'Kosong', count: 1, color: '#1E3A4C' }]}
                        dataKey="count"
                        nameKey="name"
                        innerRadius={38}
                        outerRadius={54}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {(catBreakdown.length ? catBreakdown : [{ name: 'Kosong', count: 1, color: '#1E3A4C' }]).map(
                          (entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ),
                        )}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="cmd-donut-center">
                    <strong>{activeRows.length}</strong>
                    <small>total</small>
                  </div>
                </div>
                <div className="cmd-donut-legend">
                  {catBreakdown.slice(0, 4).map((c) => (
                    <div key={c.name} className="cmd-legend-row">
                      <span>
                        <i style={{ background: c.color }} /> {c.name}
                      </span>
                      <strong>{c.pct}%</strong>
                    </div>
                  ))}
                  {!catBreakdown.length && <small>Belum ada data wilayah.</small>}
                </div>
              </div>

              <div className="cmd-mini-chart">
                <span className="cmd-rail-head">Distribusi Tahap Penanganan</span>
                <div style={{ width: '100%', height: 120 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stageBreakdown} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                      <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          background: '#0b1826',
                          border: '1px solid #1e3a4c',
                          borderRadius: 8,
                          color: '#f8fafc',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="jumlah" radius={[4, 4, 0, 0]} maxBarSize={22}>
                        {stageBreakdown.map((s) => (
                          <Cell key={s.full} fill={s.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="cmd-recent-block">
                <span className="cmd-rail-head">Aspirasi Terkini</span>
                {activeRows.slice(0, 2).map((r) => (
                  <div key={r.id} className="cmd-dark-card">
                    <div className="cmd-dark-card-top">
                      <strong>{r.title}</strong>
                      <span className="cmd-badge">{r.stage}</span>
                    </div>
                    <small>{r.category} · {r.region}</small>
                  </div>
                ))}
              </div>
            </div>
          )}

          {rightTab === 'categories' && (
            <div className="cmd-tab-body">
              {catBreakdown.map((c) => (
                <div key={c.name} className="cmd-bar-item">
                  <div className="cmd-legend-row">
                    <span><i style={{ background: c.color }} /> {c.name}</span>
                    <strong>{c.count} ({c.pct}%)</strong>
                  </div>
                  <div className="cmd-bar-track">
                    <div style={{ width: `${c.pct}%`, background: c.color }} />
                  </div>
                </div>
              ))}
              {!catBreakdown.length && <small>Belum ada data kategori.</small>}
            </div>
          )}

          {rightTab === 'stages' && (
            <div className="cmd-tab-body">
              {stageBreakdown.map((s) => (
                <div key={s.full} className="cmd-dark-card">
                  <div className="cmd-dark-card-top">
                    <strong>{s.full}</strong>
                    <span className="cmd-badge" style={{ borderColor: s.color, color: '#f8fafc' }}>
                      {s.jumlah} laporan
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {rightTab === 'recent' && (
            <div className="cmd-tab-body">
              {activeRows.slice(0, 4).map((r) => (
                <div key={r.id} className="cmd-dark-card">
                  <div className="cmd-dark-card-top">
                    <strong>{r.title}</strong>
                    <span className="cmd-badge">{r.stage}</span>
                  </div>
                  <small>{r.category} · {r.region}</small>
                </div>
              ))}
              {!activeRows.length && <small>Belum ada aspirasi di wilayah ini.</small>}
            </div>
          )}

          <Link
            className="cmd-cta-btn"
            to={selectedRegion ? `${exploreBasePath}?wilayah=${encodeURIComponent(selectedRegion)}` : exploreBasePath}
          >
            Lihat Aspirasi Wilayah <ArrowRight size={15} />
          </Link>
        </aside>
      </div>
    </section>
  )
}
