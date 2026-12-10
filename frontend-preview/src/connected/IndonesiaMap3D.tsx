import { useMemo, useState } from 'react'
import { Box, Layers, MapPin, RotateCcw } from 'lucide-react'
import type { Row } from './api'

type CityNode = {
  key: string
  label: string
  lon: number
  lat: number
}

const CITIES: CityNode[] = [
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

function project(lon: number, lat: number) {
  return {
    x: (lon - 93) * 14.4,
    y: (11 - lat) * 14.8 + 30,
  }
}

export function IndonesiaMap3D({
  items,
  selectedRegion,
  onSelectRegion,
}: {
  items: Row[]
  selectedRegion: string
  onSelectRegion: (region: string) => void
}) {
  const [is3D, setIs3D] = useState(true)
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)

  const stats = useMemo(() => {
    const counts = new Map<string, { label: string; count: number; resolved: number }>()
    for (const r of items) {
      const k = r.region.trim().toLowerCase()
      if (!k) continue
      const prev = counts.get(k) ?? { label: r.region.trim(), count: 0, resolved: 0 }
      prev.count += 1
      if (r.stage === 'Diselesaikan') prev.resolved += 1
      counts.set(k, prev)
    }

    let maxCount = 1
    for (const v of counts.values()) {
      if (v.count > maxCount) maxCount = v.count
    }

    const mapped = CITIES.map((c) => {
      const hit = counts.get(c.key)
      const pt = project(c.lon, c.lat)
      return {
        ...c,
        x: pt.x,
        y: pt.y,
        count: hit?.count ?? 0,
        resolved: hit?.resolved ?? 0,
        rawRegion: hit?.label ?? c.label,
      }
    }).sort((a, b) => a.y - b.y)

    const knownKeys = new Set(CITIES.map((c) => c.key))
    const otherRegions = Array.from(counts.entries())
      .filter(([k]) => !knownKeys.has(k))
      .map(([, v]) => v)

    return { mapped, maxCount, otherRegions }
  }, [items])

  const activeKey = hoveredKey ?? (selectedRegion ? selectedRegion.toLowerCase() : null)
  const activeNode =
    stats.mapped.find((n) => n.key === activeKey) ??
    stats.mapped.find((n) => n.count > 0) ??
    stats.mapped[2]

  return (
    <section className="map3d-card" aria-label="Peta Persebaran Aspirasi Indonesia 3D Interaktif">
      <div className="map3d-head">
        <div>
          <span className="eyebrow-tag">SPASIAL INTERAKTIF · DATA SUPABASE</span>
          <h3>Peta 3D Persebaran Aspirasi</h3>
          <p className="muted">Klik wilayah pada peta untuk menyaring seluruh metrik dan grafik dashboard.</p>
        </div>
        <div className="map3d-controls">
          <div className="seg-toggle" role="group" aria-label="Mode proyeksi peta">
            <button type="button" className={is3D ? 'active' : ''} onClick={() => setIs3D(true)}>
              <Box size={14} /> 3D Isometrik
            </button>
            <button type="button" className={!is3D ? 'active' : ''} onClick={() => setIs3D(false)}>
              <Layers size={14} /> 2D Datar
            </button>
          </div>
          {selectedRegion && (
            <button type="button" className="btn" onClick={() => onSelectRegion('')}>
              <RotateCcw size={14} /> Semua Wilayah
            </button>
          )}
        </div>
      </div>

      <div className="map3d-viewport">
        <div className={'map3d-stage ' + (is3D ? 'is-3d' : 'is-2d')}>
          <div className="map3d-depth-plate" aria-hidden="true" />
          <svg
            className="map3d-svg"
            viewBox="0 0 720 440"
            role="img"
            aria-label={`Peta Indonesia interaktif. Wilayah tersorot: ${activeNode.label} dengan ${activeNode.count} aspirasi.`}
          >
            <defs>
              <pattern id="map-grid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="720" height="440" fill="url(#map-grid)" />
            <image href="/atlas.svg" width="720" height="440" opacity="0.9" />

            <g className="map3d-island-labels" aria-hidden="true">
              <text x="108" y="180" transform="rotate(38 108 180)">SUMATRA</text>
              <text x="292" y="154">KALIMANTAN</text>
              <text x="454" y="176">SULAWESI</text>
              <text x="256" y="334">JAWA</text>
              <text x="635" y="246">PAPUA</text>
            </g>

            {stats.mapped.map((node) => {
              const isSelected = selectedRegion.toLowerCase() === node.key
              const isHover = hoveredKey === node.key
              const hasData = node.count > 0
              const pillarHeight = hasData
                ? is3D
                  ? 22 + Math.round((node.count / stats.maxCount) * 54)
                  : 0
                : 0
              const fill = isSelected ? 'var(--gold)' : hasData ? 'var(--teal)' : 'rgba(226, 232, 240, 0.45)'
              const capFill = isSelected ? 'var(--surface)' : hasData ? 'var(--pale)' : 'rgba(226, 232, 240, 0.65)'
              const w = isSelected || isHover ? 7 : 5.5
              const d = isSelected || isHover ? 4 : 3

              return (
                <g
                  key={node.key}
                  className="map3d-node"
                  tabIndex={0}
                  role="button"
                  aria-label={`${node.label}: ${node.count} aspirasi publik`}
                  aria-pressed={isSelected}
                  onMouseEnter={() => setHoveredKey(node.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onFocus={() => setHoveredKey(node.key)}
                  onBlur={() => setHoveredKey(null)}
                  onClick={() => onSelectRegion(isSelected ? '' : node.rawRegion)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectRegion(isSelected ? '' : node.rawRegion)
                    }
                  }}
                >
                  <ellipse
                    cx={node.x}
                    cy={node.y}
                    rx={isSelected || isHover ? 13 : hasData ? 9 : 5}
                    ry={
                      is3D
                        ? isSelected || isHover
                          ? 7
                          : hasData
                            ? 5
                            : 3
                        : isSelected || isHover
                          ? 11
                          : hasData
                            ? 8
                            : 5
                    }
                    fill={fill}
                    fillOpacity={hasData ? 0.22 : 0.14}
                    stroke={fill}
                    strokeWidth={isSelected ? 2 : 1.2}
                  />

                  {is3D && pillarHeight > 0 && (
                    <g>
                      <polygon
                        points={`${node.x - w},${node.y} ${node.x},${node.y + d} ${node.x},${node.y + d - pillarHeight} ${node.x - w},${node.y - pillarHeight}`}
                        fill={fill}
                      />
                      <polygon
                        points={`${node.x},${node.y + d} ${node.x + w},${node.y} ${node.x + w},${node.y - pillarHeight} ${node.x},${node.y + d - pillarHeight}`}
                        fill={fill}
                        fillOpacity="0.72"
                      />
                      <polygon
                        points={`${node.x},${node.y - d - pillarHeight} ${node.x + w},${node.y - pillarHeight} ${node.x},${node.y + d - pillarHeight} ${node.x - w},${node.y - pillarHeight}`}
                        fill={capFill}
                        stroke="var(--navy)"
                        strokeWidth="1"
                      />
                    </g>
                  )}

                  {(!is3D || pillarHeight === 0) && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isSelected || isHover ? 6 : hasData ? 4.5 : 3}
                      fill={capFill}
                      stroke="var(--surface)"
                      strokeWidth="1.5"
                    />
                  )}

                  {(hasData || isSelected || isHover) && (
                    <text
                      x={node.x}
                      y={node.y - pillarHeight - 11}
                      textAnchor="middle"
                      className={'map3d-pin-text ' + (isSelected ? 'selected' : '')}
                    >
                      {node.label} ({node.count})
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        </div>

        <div className="map3d-hud">
          <div className="map3d-hud-info">
            <span className="map3d-hud-label">
              <MapPin size={13} /> WILAYAH TERSOROT
            </span>
            <strong>{activeNode.label}</strong>
          </div>
          <div className="map3d-hud-metrics">
            <div>
              <span>Aspirasi</span>
              <strong>{activeNode.count}</strong>
            </div>
            <div>
              <span>Selesai</span>
              <strong>{activeNode.resolved}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="map3d-footer">
        <div className="filter-chips" role="group" aria-label="Pilih wilayah cepat">
          {stats.mapped
            .filter((n) => n.count > 0 || selectedRegion.toLowerCase() === n.key)
            .map((n) => (
              <button
                key={n.key}
                type="button"
                className={'chip-btn ' + (selectedRegion.toLowerCase() === n.key ? 'active' : '')}
                onClick={() => onSelectRegion(selectedRegion.toLowerCase() === n.key ? '' : n.rawRegion)}
              >
                {n.label} · {n.count}
              </button>
            ))}
          {stats.otherRegions.map((o) => (
            <button
              key={o.label}
              type="button"
              className={'chip-btn ' + (selectedRegion.toLowerCase() === o.label.toLowerCase() ? 'active' : '')}
              onClick={() =>
                onSelectRegion(selectedRegion.toLowerCase() === o.label.toLowerCase() ? '' : o.label)
              }
            >
              {o.label} · {o.count}
            </button>
          ))}
        </div>
        <span className="muted" style={{ fontSize: 12 }}>
          Catatan: Frekuensi laporan mencerminkan partisipasi aktif, bukan sensus populasi.
        </span>
      </div>
    </section>
  )
}
