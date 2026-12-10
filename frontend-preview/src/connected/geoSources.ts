import { CITIES, type GeoRow as Row } from './geoData'
import { getCategoryColor, MAP_HIGHLIGHT_COLOR } from '../styles/tokens'
export const INDONESIA_CENTER: [number, number] = [116.8, -2.6]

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
      geometry: {
        type: 'LineString',
        coordinates: [
          [lon, -12],
          [lon, 8],
        ],
      },
    })
  }
  for (let lat = -10; lat <= 6; lat += 4) {
    features.push({
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: [
          [92, lat],
          [145, lat],
        ],
      },
    })
  }
  return { type: 'FeatureCollection' as const, features }
}

export const GRATICULE_GEO = makeGraticule()

export function aggregateCities(timeFilteredItems: Row[]) {
  const byKey = new Map<
    string,
    { label: string; rows: Row[]; count: number; resolved: number; topCategory: string }
  >()
  for (const r of timeFilteredItems) {
    const k = r.region.trim().toLowerCase()
    if (!k) continue
    const entry = byKey.get(k) ?? {
      label: r.region.trim(),
      rows: [],
      count: 0,
      resolved: 0,
      topCategory: r.category,
    }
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
}
export function buildGeoSources(
  aggregated: ReturnType<typeof aggregateCities>,
  selectedRegion: string,
  indicator: string,
) {
  const activeCities = aggregated.cities.filter((c) => c.count > 0)
  const magnitude = (c: (typeof activeCities)[number]) =>
    indicator === 'Aspirasi' ? c.count : c.rows.filter((row) => row.stage === indicator).length
  const maximum = Math.max(1, ...activeCities.map(magnitude))
  const pairs = activeCities.flatMap((city, i) =>
    activeCities
      .slice(i + 1)
      .filter((other) => other.topCategory === city.topCategory)
      .map((other) => [city, other]),
  )
  const corridors = {
    type: 'FeatureCollection' as const,
    features: pairs.map(([c, next]) => {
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
          color: isSel ? MAP_HIGHLIGHT_COLOR : c.count > 0 ? '#1C3246' : '#112132',
          height: 0,
        },
        geometry: { type: 'Polygon' as const, coordinates: [makeHexagon(c.lon, c.lat, radius)] },
      }
    }),
  }

  const columns = {
    type: 'FeatureCollection' as const,
    features: aggregated.cities.map((c) => {
      const isSel = selectedRegion.trim().toLowerCase() === c.key
      const radius = isSel ? 0.65 : c.count > 0 ? 0.52 : 0.2
      const height = Math.round((magnitude(c) / maximum) * 460000)
      const color = isSel ? MAP_HIGHLIGHT_COLOR : c.count > 0 ? getCategoryColor(c.topCategory) : '#334155'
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
          color: isSel ? MAP_HIGHLIGHT_COLOR : c.count > 0 ? getCategoryColor(c.topCategory) : '#64748B',
          radiusPx: magnitude(c) > 0 ? 18 * Math.sqrt(magnitude(c) / maximum) : 0,
          haloPx: magnitude(c) > 0 ? 32 * Math.sqrt(magnitude(c) / maximum) : 0,
        },
        geometry: { type: 'Point' as const, coordinates: [c.lon, c.lat] },
      }
    }),
  }

  return { corridors, pedestals, columns, points }
}
