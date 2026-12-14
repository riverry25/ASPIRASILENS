import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react'
import type { AtlasRecord } from './LivingAtlas'
import { reportTime } from './Publication'
import { REGIONS, type RegionInfo } from './terrainWebgl'

export const detailUrl = (row: AtlasRecord) => '/laporan/' + encodeURIComponent(row.id)

function useReader(rows: AtlasRecord[], initialId?: string) {
  const [position, show] = useState(() => Math.max(0, rows.findIndex((r) => r.id === initialId)))
  const index = position % Math.max(1, rows.length)
  const controls = rows.length > 1 && (
    <div className="al-reader">
      <button aria-label="Laporan sebelumnya" onClick={() => show((index + rows.length - 1) % rows.length)}>
        <ChevronLeft size={16} />
      </button>
      <span>
        {index + 1} / {rows.length}
      </span>
      <button aria-label="Laporan berikutnya" onClick={() => show((index + 1) % rows.length)}>
        <ChevronRight size={16} />
      </button>
    </div>
  )
  return { row: rows[index], controls }
}

export function Spotlight({ rows, onLocate }: { rows: AtlasRecord[]; onLocate?: (name: string, id: string) => void }) {
  const { row, controls } = useReader(rows.slice(0, 5))
  if (!row) return null
  return (
    <aside className="al-latest" aria-label="Laporan publik terbaru">
      <div aria-live="polite">
        <small>Terbaru · {row.region}</small>
        <Link to={detailUrl(row)}>
          <span>{row.title}</span>
          <ArrowUpRight size={15} />
        </Link>
      </div>
      {onLocate && (
        <button
          className="al-locate"
          aria-label={'Lihat di peta wilayah ' + row.region}
          title="Lihat di peta"
          onClick={() => onLocate(row.region, row.id)}
        >
          <MapPin size={16} />
        </button>
      )}
      {controls}
    </aside>
  )
}

export function RegionPanel({
  city,
  initialId,
  region,
  rows,
  onClose,
  onFocus,
  onPickCity,
}: {
  city: string
  initialId?: string
  region: RegionInfo | null
  rows: AtlasRecord[]
  onClose: () => void
  onFocus: (key: string) => void
  onPickCity: (name: string) => void
}) {
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (matchMedia('(max-width: 900px)').matches) panel.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  const local = rows.filter((row) =>
    city ? row.region === city : region?.matchTerms.some((term) => row.region.toLowerCase().includes(term)),
  )
  const { row, controls } = useReader(local, initialId)
  const response = row?.responses?.at(-1)
  return (
    <aside ref={panel} className="ad-local al-panel" aria-label="Ringkasan wilayah">
      <button aria-label="Tutup ringkasan wilayah" onClick={onClose}>
        <X size={17} />
      </button>
      <small>
        {city || region?.name} · {local.length} laporan
      </small>
      {row ? (
        <>
          <div aria-live="polite" className="al-reading">
            <Link to={detailUrl(row)}>
              <span>{row.title}</span>
              <ArrowUpRight size={19} />
            </Link>
            <span>
              {row.region} · {row.category} · {reportTime(row.createdAt)}
            </span>
            <p>{row.body}</p>
            <div className="al-reply">
              <strong>{row.status}</strong>
              {response ? (
                <>
                  <span>Instansi · {reportTime(response.date)}</span>
                  <p>{response.note}</p>
                </>
              ) : (
                <p>Belum ada tanggapan instansi yang dipublikasikan.</p>
              )}
            </div>
          </div>
          <div className="al-browse">
            {controls}
            <a href="#pulse" onClick={() => onPickCity(row.region)}>
              Laporan {row.region} <ArrowDown size={15} />
            </a>
          </div>
        </>
      ) : (
        <p>Belum ada laporan yang cocok untuk wilayah dan lapisan ini.</p>
      )}
      {region && (
        <details open={!city}>
          <summary>Kenali kawasan</summary>
          <p>{region.islandGeo}</p>
          <p>{region.adminNote}</p>
          <label>
            Pindah kawasan
            <select value={region.key} onChange={(e) => onFocus(e.target.value)}>
              {Object.values(REGIONS).map((r) => (
                <option key={r.key} value={r.key}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        </details>
      )}
    </aside>
  )
}
