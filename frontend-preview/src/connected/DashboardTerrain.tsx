import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Map as GLMap, Marker, NavigationControl, ScaleControl, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { RotateCcw } from 'lucide-react'
import { aggregateCities } from './geoSources'
import { CITIES } from './geoData'
import type { Row } from './api'

setWorkerUrl(workerUrl)
const national: [number, number, number, number] = [94.7, -11.3, 141.3, 6.4]
const duration = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1150
const elevation = { type: 'raster-dem' as const, encoding: 'terrarium' as const, tileSize: 256, maxzoom: 13,
              tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'] }
const terrain = { source: 'dem', exaggeration: 1.5 }
type View = 'Nasional' | 'Regional' | 'Lokal'
type City = typeof CITIES[number]

function framing(el: HTMLElement) {
  const side = Math.min(42, Math.round(el.clientWidth * 0.045))
  const room = Math.max(0, el.clientHeight - el.clientWidth * 0.41)
  return { left: side, right: side, top: Math.min(90, room * 0.39), bottom: Math.min(145, room * 0.59) }
}

// City coordinates are representative points. Fit a context window, not an administrative boundary.
function focus(map: GLMap, view: View, city?: City, animate = true) {
  const el = map.getContainer()
  const time = animate ? duration() : 0
  map.stop()
  if (view === 'Nasional') {
    map.fitBounds(national, { padding: framing(el), bearing: 0, pitch: 0, duration: time, linear: true })
    return
  }
  const center: [number, number] = city ? [city.lon, city.lat] : map.getCenter().toArray()
  const local = view === 'Lokal'
  const narrow = el.clientWidth < 540
  const width = Math.min(el.clientWidth, el.clientHeight * 1.55)
  const zoom = (local ? 11.65 : 8.05) + Math.max(local ? -0.85 : -1.45, Math.min(0.45, Math.log2(width / 850)))
  const pitch = map.getTerrain() ? (local ? (narrow ? 51 : 61) : 36) : 0
  map.easeTo({ center, zoom, pitch, bearing: local && pitch ? -12 : 0, duration: time })
}

export default function Relief({ rows, region, choose }: { rows: Row[]; region: string; choose: (city: string) => void }) {
  const view = useRef<View | null>('Nasional')
  const chooseRef = useRef(choose)
  useLayoutEffect(() => { chooseRef.current = choose }, [choose])
  const restore = useRef({ pitch: 0, bearing: 0 })
  const host = useRef<HTMLDivElement>(null)
  const [map, ready] = useState<GLMap | null>(null)
  const [failed, fail] = useState(false)
  const [flat, setFlat] = useState(false)
  const [missing, warn] = useState('')
  const [manual, setManual] = useState(false)
  const [scale, setScale] = useState('Nasional')
  const { cities, unmapped } = useMemo(() => aggregateCities(rows), [rows])
  const city = CITIES.find(c => c.label === region)
  useEffect(() => {
    if (!host.current) return
    let instance: GLMap
    try {
      instance = new GLMap({
        container: host.current, bounds: national, fitBoundsOptions: { padding: framing(host.current) },
        maxZoom: 13, minZoom: 1.5, maxPitch: 65, renderWorldCopies: false,
        attributionControl: false, maxTileCacheSize: host.current.clientWidth < 540 ? 56 : 96,
        pixelRatio: Math.min(window.devicePixelRatio, 1.75),
        // Keep in-flight ancestors usable while detailed raster and DEM tiles arrive.
        cancelPendingTileRequestsWhileZooming: false,
        style: {
          version: 8, terrain,
          sources: {
            world: { type: 'geojson', data: '/indonesia-geo.json' },
            satellite: { type: 'raster', tileSize: 256, maxzoom: 14,
              tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'] },
            dem: elevation,
            shade: { ...elevation, maxzoom: 11 },
          },
          layers: [
            { id: 'sea', type: 'background', paint: { 'background-color': '#add4e1' } },
            { id: 'land', type: 'fill', source: 'world', paint: { 'fill-color': '#b3c7ad' } },
            { id: 'surface', type: 'raster', source: 'satellite', paint: {
              'raster-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0.97, 7, 1],
              'raster-resampling': 'linear', 'raster-fade-duration': duration() ? 340 : 0,
            } },
            { id: 'relief', type: 'hillshade', source: 'shade', minzoom: 7,
              paint: { 'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 7, 0.12, 10, 0.26, 13, 0.18], 'hillshade-shadow-color': '#172e35' } },
            { id: 'national', type: 'line', source: 'world', maxzoom: 7,
              filter: ['==', ['get', 'isIndonesia'], true],
              paint: { 'line-color': '#fffbe4', 'line-width': 0.75, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.66, 6, 0] } },
          ],
        },
      })
    } catch { fail(true); return }
    instance.on('error', e => {
      if ('sourceId' in e && (e.sourceId === 'dem' || e.sourceId === 'shade')) warn('Sebagian elevasi tidak tersedia.')
      else warn('Sebagian lapisan tidak tersedia.')
    })
    instance.on('webglcontextlost', () => fail(true))
    instance.on('webglcontextrestored', () => { fail(false); instance.resize() })
    instance.on('movestart', event => {
      if (event.originalEvent) {
        view.current = null
        setManual(true)
      }
    })
    instance.addControl(new NavigationControl({ visualizePitch: true }), 'top-right')
    instance.addControl(new ScaleControl({ maxWidth: 85 }), 'bottom-left')
    instance.on('style.load', () => ready(instance))
    instance.on('moveend', () => setScale(instance.getZoom() < 6 ? 'Nasional' : instance.getZoom() < 10 ? 'Regional' : 'Lokal'))
    const observer = new ResizeObserver(() => {
      const overview = view.current === 'Nasional'
      instance.resize()
      if (overview) focus(instance, 'Nasional', undefined, false)
    })
    observer.observe(host.current)
    return () => { observer.disconnect(); instance.remove() }
  }, [])

  useEffect(() => {
    if (!map) return
    if (!map.getTerrain()) restore.current = { pitch: city ? 36 : 0, bearing: 0 }
    view.current = city ? 'Regional' : 'Nasional'
    setManual(false)
    focus(map, view.current, city, !!city || map.getZoom() >= 6)
  }, [city, map])

  function go(next: View) {
    if (!map || failed) return
    if (!map.getTerrain()) restore.current = { pitch: next === 'Lokal' ? 55 : 36, bearing: 0 }
    view.current = next
    setManual(false)
    focus(map, next, city)
  }

  useEffect(() => {
    if (!map) return
    const markers = cities.filter(c => c.count).sort((a, b) => Number(b.label === region) - Number(a.label === region) || b.count - a.count).map(c => {
      const el = document.createElement('button')
      el.className = 'ld-pin'
      el.setAttribute('aria-pressed', String(c.label === region))
      el.textContent = c.label
      const count = document.createElement('b')
      count.textContent = String(c.count)
      el.append(count)
      el.onclick = () => chooseRef.current(c.label === region ? '' : c.label)
      const above = !cities.some(other => other.count && other.lat > c.lat && other.lat - c.lat < 2 && Math.abs(other.lon - c.lon) < 3)
      return new Marker({ element: el, anchor: above ? 'bottom' : 'top', offset: [0, above ? -6 : 6] })
        .setLngLat([c.lon, c.lat]).addTo(map)
    })
    function layout() {
      const placed: DOMRect[] = []
      const hidden: HTMLElement[] = []
      for (const marker of markers) {
        const el = marker.getElement()
        const box = el.getBoundingClientRect()
        const overlaps = placed.some(b => box.left < b.right && box.right > b.left && box.top < b.bottom && box.bottom > b.top)
        if (overlaps) hidden.push(el)
        if (!overlaps) placed.push(box)
      }
      for (const marker of markers) {
        const el = marker.getElement()
        const visibility = hidden.includes(el) ? 'hidden' : ''
        if (el.style.visibility !== visibility) el.style.visibility = visibility
      }
    }
    map.on('render', layout)
    return () => { map.off('render', layout); markers.forEach(m => m.remove()) }
  }, [cities, map, region])

  function toggle() {
    if (!map || failed) return
    map.stop()
    if (!flat) restore.current = { pitch: map.getPitch(), bearing: map.getBearing() }
    map.setMaxPitch(flat ? 65 : 0)
    map.setTerrain(flat ? terrain : null)
    map.setLayoutProperty('relief', 'visibility', flat ? 'visible' : 'none')
    const perspective = flat && scale !== 'Nasional'
      ? restore.current
      : { pitch: 0, bearing: 0 }
    map.easeTo({ ...perspective, duration: duration() })
    setFlat(!flat)
  }

  return <>
    <div className="ld-window" data-scale={scale} ref={host}/>
    {(!map || failed) && <p role="status">{failed ? 'Peta tidak tersedia. Pilih Daftar wilayah.' : 'Memuat peta…'}</p>}
    <div className="ld-credit">
      <div className="ld-camera">
        <button disabled={!map || failed} onClick={() => go('Nasional')}><RotateCcw size={14}/> Nasional</button>
        <button disabled={!map || failed} onClick={() => go('Regional')}>Regional</button>
        <button disabled={!map || failed} onClick={() => go('Lokal')}>Lokal</button>
        <button disabled={!map || failed} onClick={toggle}>{flat ? 'Relief 3D' : 'Satelit 2D'}</button>
      </div>
      <b>Kamera {scale.toLowerCase()}{manual ? ' bebas' : ''} · {flat ? 'Satelit' : 'Relief 1,5×'} · Agregat kota</b>
      {city && <button className="ld-refocus" onClick={() => go('Regional')}>Fokus ke {city.label}</button>}
      {unmapped.length > 0 && ' · ' + unmapped.length + ' wilayah tanpa koordinat'}
      {missing && <strong role="status"> {missing}</strong>}
      <br/>EOxCloudless <a href="https://cloudless.eox.at">https://cloudless.eox.at</a> by <a href="https://eox.at">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016 &amp; 2017) · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen Terrain Tiles</a> · Natural Earth
    </div>
  </>
}
