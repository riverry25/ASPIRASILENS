import { useRef, useState, useEffect } from 'react'
import { MAP_BORDER_COLOR, MAP_CANVAS_COLOR } from '../styles/tokens'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { CITIES } from './geoData'
import { GRATICULE_GEO, INDONESIA_CENTER, type aggregateCities, type buildGeoSources } from './geoSources'
maplibregl.setWorkerUrl(workerUrl)

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return (() => {
      const gl = canvas.getContext('webgl2')
      const ok = Boolean(gl)
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
      return ok
    })()
  } catch {
    return false
  }
}

export function useGeoRenderer({
  aggregated,
  geoData,
  selectedRegion,
  onSelectRegion,
  mode,
  showGrid,
  showCorridors,
  showLabels,
}: {
  aggregated: ReturnType<typeof aggregateCities>
  geoData: ReturnType<typeof buildGeoSources>
  selectedRegion: string
  onSelectRegion: (value: string) => void
  mode: '2d' | 'extrusion' | 'intensity'
  showGrid: boolean
  showCorridors: boolean
  showLabels: boolean
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<maplibregl.Marker[]>([])
  const onSelectRef = useRef(onSelectRegion)

  const [webglOk, setWebglOk] = useState(() => hasWebGL())
  const [mapReady, setMapReady] = useState(false)

  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null)
  const [fallbackReason, setFallbackReason] = useState('WebGL tidak tersedia di perangkat ini.')
  useEffect(() => {
    onSelectRef.current = onSelectRegion
  }, [onSelectRegion])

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
          minZoom: 1.1,
          maxZoom: 8.8,
          pitch: reduced ? 0 : 52,
          bearing: reduced ? 0 : -11,
          attributionControl: false,
          renderWorldCopies: false,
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
              { id: 'ocean', type: 'background', paint: { 'background-color': MAP_CANVAS_COLOR } },
              {
                id: 'grid-lines',
                type: 'line',
                source: 'graticule',
                paint: { 'line-color': '#182C3E', 'line-width': 0.7, 'line-opacity': 0.55 },
              },
              {
                id: 'land-neighbor',
                type: 'fill',
                source: 'world',
                filter: ['!=', ['get', 'isIndonesia'], true],
                paint: { 'fill-color': '#112132', 'fill-opacity': 0.96 },
              },
              {
                id: 'land-indonesia-glow',
                type: 'line',
                source: 'world',
                filter: ['==', ['get', 'isIndonesia'], true],
                paint: { 'line-color': MAP_BORDER_COLOR, 'line-width': 3, 'line-opacity': 0.2 },
              },
              {
                id: 'land-indonesia',
                type: 'fill',
                source: 'world',
                filter: ['==', ['get', 'isIndonesia'], true],
                paint: { 'fill-color': '#18334A' },
              },
              {
                id: 'land-indonesia-border',
                type: 'line',
                source: 'world',
                filter: ['==', ['get', 'isIndonesia'], true],
                paint: { 'line-color': MAP_BORDER_COLOR, 'line-width': 1.15, 'line-opacity': 0.75 },
              },
              {
                id: 'corridor-lines',
                type: 'line',
                source: 'corridors',
                paint: {
                  'line-color': MAP_BORDER_COLOR,
                  'line-width': 1.4,
                  'line-opacity': 0.42,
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
                  'fill-extrusion-base': 0,
                  'fill-extrusion-opacity': 0.95,
                },
              },
            ],
          },
        })

        instance.on('load', () => setMapReady(true))
        instance.on('error', () => {
          if (!cancelled) {
            setFallbackReason('Aset atau mesin peta gagal dimuat.')
            setWebglOk(false)
          }
        })

        instance.on('webglcontextlost', () => {
          if (!cancelled) {
            setFallbackReason('Konteks WebGL terputus.')
            setWebglOk(false)
          }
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
        const observer = new ResizeObserver(() => instance.resize())
        observer.observe(instance.getContainer())
        instance.once('remove', () => observer.disconnect())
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
        el.dataset.priority = String(isSel ? 100000 : c.count)
        el.setAttribute('aria-label', c.label + ' · ' + c.count + ' aspirasi')
        const marker = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -14] })
          .setLngLat([c.lon, c.lat])
          .addTo(map)
        markersRef.current.push(marker)
      }
    }
    function avoidOverlap() {
      const placed: DOMRect[] = []
      const byPriority = [...markersRef.current].sort(
        (a, b) => Number(b.getElement().dataset.priority) - Number(a.getElement().dataset.priority),
      )
      for (const marker of byPriority) {
        const el = marker.getElement(),
          rect = el.getBoundingClientRect()
        const overlap = placed.some(
          (other) =>
            rect.left < other.right + 4 &&
            rect.right + 4 > other.left &&
            rect.top < other.bottom + 4 &&
            rect.bottom + 4 > other.top,
        )
        el.style.visibility = overlap ? 'hidden' : 'visible'
        if (!overlap) placed.push(rect)
      }
    }
    map.on('render', avoidOverlap)
    avoidOverlap()
    return () => {
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []
      map.off('render', avoidOverlap)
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
      pitch: mode === 'extrusion' ? 47 : 0,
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
        pitch: mode === 'extrusion' ? 50 : 0,
        duration: reduced ? 0 : 680,
      })
    } else {
      map.fitBounds(
        [
          [94, -11],
          [142, 6],
        ],
        { padding: 28, maxZoom: 4.8, duration: reduced ? 0 : 400, pitch: mode === 'extrusion' ? 40 : 0 },
      )
    }
  }, [selectedRegion, mapReady, mode])

  return { containerRef, mapRef, webglOk, mapReady, hoveredRegion, fallbackReason }
}
