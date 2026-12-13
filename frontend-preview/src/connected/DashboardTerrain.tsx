import { useEffect, useMemo, useRef, useState } from 'react'
import { Map as GLMap, Marker, NavigationControl, ScaleControl, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { RotateCcw } from 'lucide-react'
import { aggregateCities } from './geoSources'
import { CITIES } from './geoData'
import type { Row } from './api'

setWorkerUrl(workerUrl)
const national: [number, number, number, number] = [94.7, -11.3, 141.3, 6.4]
const duration = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900
const elevation = { type: 'raster-dem' as const, encoding: 'terrarium' as const, tileSize: 256, maxzoom: 13,
              tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'] }
const terrain = { source: 'dem', exaggeration: 1.5 }
function reset(map: GLMap, animate = true) {
  map.fitBounds(national, { padding: 24, bearing: 0, pitch: 0, duration: animate ? duration() : 0, linear: true })
}

export default function Relief({ rows, region, choose }: { rows: Row[]; region: string; choose: (city: string) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const [map, ready] = useState<GLMap | null>(null)
  const [failed, fail] = useState(false)
  const [flat, setFlat] = useState(false)
  const [missing, warn] = useState('')
  const [scale, setScale] = useState('Nasional')
  const { cities, unmapped } = useMemo(() => aggregateCities(rows), [rows])
  const city = CITIES.find(c => c.label === region)
  useEffect(() => {
    if (!host.current) return
    let instance: GLMap
    try {
      instance = new GLMap({
        container: host.current, bounds: national, fitBoundsOptions: { padding: 24 },
        maxZoom: 13, minZoom: 2, maxPitch: 72, renderWorldCopies: false,
        attributionControl: false, maxTileCacheSize: 96,
        style: {
          version: 8, terrain,
          sources: {
            world: { type: 'geojson', data: '/indonesia-geo.json' },
            satellite: { type: 'raster', tileSize: 256, maxzoom: 14,
              tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'] },
            dem: elevation,
            shade: elevation,
          },
          layers: [
            { id: 'sea', type: 'background', paint: { 'background-color': '#add4e1' } },
            { id: 'land', type: 'fill', source: 'world', paint: { 'fill-color': '#b3c7ad' } },
            { id: 'surface', type: 'raster', source: 'satellite', paint: {
              'raster-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0.85, 7, 1],
              'raster-fade-duration': 120,
            } },
            { id: 'relief', type: 'hillshade', source: 'shade', minzoom: 6,
              paint: { 'hillshade-exaggeration': 0.33, 'hillshade-shadow-color': '#172e35' } },
            { id: 'national', type: 'line', source: 'world', maxzoom: 7,
              filter: ['==', ['get', 'isIndonesia'], true],
              paint: { 'line-color': '#fffbe4', 'line-width': 0.85, 'line-opacity': 0.8 } },
          ],
        },
      })
    } catch { fail(true); return }
    instance.on('error', e => {
      if ('sourceId' in e && (e.sourceId === 'dem' || e.sourceId === 'shade')) warn('Sebagian elevasi tidak tersedia.')
      else warn('Sebagian lapisan tidak tersedia.')
    })
    instance.on('webglcontextlost', () => fail(true))
    instance.addControl(new NavigationControl({ visualizePitch: true }), 'top-right')
    instance.addControl(new ScaleControl({ maxWidth: 85 }), 'bottom-left')
    instance.on('style.load', () => ready(instance))
    instance.on('moveend', () => setScale(instance.getZoom() < 6 ? 'Nasional' : instance.getZoom() < 10 ? 'Regional' : 'Lokal'))
    const observer = new ResizeObserver(() => {
      const overview = instance.getZoom() < 6 && !instance.isMoving() && instance.getBearing() === 0 && instance.getPitch() === 0
      instance.resize()
      if (overview) reset(instance, false)
    })
    observer.observe(host.current)
    return () => { observer.disconnect(); instance.remove() }
  }, [])

  useEffect(() => {
    if (!map) return
    if (!city) return reset(map, map.getZoom() >= 6)
    map.easeTo({ center: [city.lon, city.lat], zoom: 10.6, pitch: map.getTerrain() ? 56 : 0, bearing: -18, duration: duration() })
  }, [city, map])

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
      el.onclick = () => choose(c.label === region ? '' : c.label)
      const above = !cities.some(other => other.count && other.lat > c.lat && other.lat - c.lat < 2 && Math.abs(other.lon - c.lon) < 3)
      return new Marker({ element: el, anchor: above ? 'bottom' : 'top', offset: [0, above ? -6 : 6] })
        .setLngLat([c.lon, c.lat]).addTo(map)
    })
    function layout() {
      const placed: DOMRect[] = []
      for (const marker of markers) {
        const el = marker.getElement()
        const box = el.getBoundingClientRect()
        const overlaps = placed.some(b => box.left < b.right && box.right > b.left && box.top < b.bottom && box.bottom > b.top)
        el.style.visibility = overlaps && el.getAttribute('aria-pressed') !== 'true' ? 'hidden' : ''
        if (!overlaps) placed.push(box)
      }
    }
    map.on('render', layout)
    return () => { map.off('render', layout); markers.forEach(m => m.remove()) }
  }, [cities, map, choose, region])

  function toggle() {
    if (!map || failed) return
    map.setTerrain(flat ? terrain : null)
    map.setLayoutProperty('relief', 'visibility', flat ? 'visible' : 'none')
    map.easeTo({ pitch: flat ? 50 : 0, duration: duration() })
    setFlat(!flat)
  }

  return <>
    <div className="ld-window" data-scale={scale} ref={host}/>
    {(!map || failed) && <p role="status">{failed ? 'Peta tidak tersedia. Pilih Daftar wilayah.' : 'Memuat peta…'}</p>}
    <div className="ld-camera">
      <button onClick={() => { if (city) choose(''); else { choose(''); if (map) reset(map) } }}><RotateCcw size={14}/> Nasional</button>
      <button disabled={!map} onClick={() => map?.easeTo({ center: city ? [city.lon, city.lat] : map.getCenter(), zoom: 7.5, pitch: flat ? 0 : 40, duration: duration() })}>Regional</button>
      <button disabled={!map} onClick={() => map?.easeTo({ center: city ? [city.lon, city.lat] : map.getCenter(), zoom: 11.5, pitch: flat ? 0 : 62, duration: duration() })}>Lokal</button>
      <button onClick={toggle}>{flat ? 'Relief 3D' : 'Satelit 2D'}</button>
    </div>
    <div className="ld-credit">
      <b>{scale} · {flat ? 'Satelit' : 'Relief 1,5×'} · Agregat kota</b>
      {unmapped.length > 0 && ' · ' + unmapped.length + ' wilayah tanpa koordinat'}
      {missing && <strong role="status"> {missing}</strong>}
      <br/>EOxCloudless <a href="https://cloudless.eox.at">https://cloudless.eox.at</a> by <a href="https://eox.at">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016 &amp; 2017) · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen Terrain Tiles</a> · Natural Earth
    </div>
  </>
}
