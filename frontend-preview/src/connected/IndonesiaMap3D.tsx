import { useId, useMemo } from 'react'
import { CITIES, type GeoRow } from './geoData'
import { getCategoryColor } from '../styles/tokens'

// The projection matches scripts/make-atlas.mjs exactly.
export function IndonesiaMap3D({
  items,
  selectedRegion,
  onSelectRegion,
  indicator = 'Aspirasi',
  showGrid = true,
  showLabels = true,
  reason = 'WebGL tidak tersedia.',
}: {
  items: GeoRow[]
  selectedRegion: string
  onSelectRegion: (region: string) => void
  indicator?: string
  showGrid?: boolean
  showLabels?: boolean
  reason?: string
}) {
  const gridId = useId()
  const cities = useMemo(
    () =>
      CITIES.map((city) => {
        const rows = items.filter((r) => r.region.trim().toLowerCase() === city.key)
        const values = rows.filter((r) => indicator === 'Aspirasi' || r.stage === indicator)
        const histogram = new Map<string, number>()
        for (const row of rows) histogram.set(row.category, (histogram.get(row.category) ?? 0) + 1)
        const top = [...histogram].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Lainnya'
        return {
          ...city,
          rawRegion: rows[0]?.region ?? city.label,
          count: rows.length,
          value: values.length,
          top,
          x: (city.lon - 93) * 14.4,
          y: (11 - city.lat) * 14.8 + 30,
        }
      }),
    [items, indicator],
  )
  const max = Math.max(1, ...cities.map((c) => c.value))
  return (
    <div className="geo-fallback">
      <small role="status">{reason} Peta 2D lokal aktif.</small>
      <svg viewBox="0 60 720 300" role="group" aria-label="Peta Indonesia 2D berbasis Natural Earth">
        <defs>
          <pattern id={gridId} width="36" height="36" patternUnits="userSpaceOnUse">
            <path d="M36 0H0V36" fill="none" stroke="#37536c" strokeWidth=".7" />
          </pattern>
        </defs>
        {showGrid && <rect x="0" y="0" width="720" height="440" fill={'url(#' + gridId + ')'} />}
        <image href="/atlas.svg" width="720" height="440" />
        {cities
          .filter((c) => c.count > 0)
          .map((c) => {
            const selected = c.key === selectedRegion.trim().toLowerCase()
            const choose = () => onSelectRegion(selected ? '' : c.rawRegion)
            return (
              <g
                key={c.key}
                role="button"
                tabIndex={0}
                aria-label={c.label + ' · ' + c.value + ' ' + indicator}
                aria-pressed={selected}
                onClick={choose}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault()
                    choose()
                  }
                }}
              >
                <title>
                  {c.label} · {c.value} {indicator.toLowerCase()}
                </title>
                <circle cx={c.x} cy={c.y} r="12" fill="transparent" />
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={c.value ? 12 * Math.sqrt(c.value / max) : 2}
                  fill={selected ? '#99f6e4' : getCategoryColor(c.top)}
                  stroke="white"
                  strokeWidth={selected ? 2.5 : 1}
                />
                {showLabels && (selected || !['semarang', 'yogyakarta', 'jakarta'].includes(c.key)) && (
                  <text x={c.x} y={c.y - 17} textAnchor="middle" className="geo-svg-label">
                    {c.label}
                  </text>
                )}
              </g>
            )
          })}
      </svg>
    </div>
  )
}
