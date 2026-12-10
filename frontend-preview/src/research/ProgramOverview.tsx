import { MapPin } from 'lucide-react'
import { type Program } from './catalog'
const locations: Record<string, [number, number]> = {
  Medan: [98.67, 3.6],
  Bandung: [107.61, -6.92],
  Semarang: [110.42, -6.97],
  Yogyakarta: [110.36, -7.8],
  Surabaya: [112.75, -7.25],
  Makassar: [119.43, -5.15],
}
export default function ProgramOverview({ list, onRegion }: { list: Program[]; onRegion?: (region: string) => void }) {
  const areas = [...new Set(list.map((p) => p.region))]
  return (
    <section className="r-monitor">
      <div className="r-monitor-copy">
        <div className="r-kicker">
          <MapPin />
          Cakupan register sintetis
        </div>
        <h2>
          {list.length} program · {areas.length} wilayah
        </h2>
        <div className="r-countstrip">
          {['Persiapan', 'Berjalan', 'Selesai'].map((s) => (
            <div key={s}>
              <strong>{list.filter((p) => p.status === s).length}</strong>
              <small>{s}</small>
            </div>
          ))}
        </div>
        {onRegion ? (
          <div className="r-regions">
            {areas.map((r) => (
              <button key={r} onClick={() => onRegion(r)}>
                {r}
              </button>
            ))}
          </div>
        ) : (
          <p>{areas.join(', ')}</p>
        )}
      </div>
      <svg
        className="r-locator"
        viewBox="0 65 720 310"
        role="img"
        aria-label={'Lokasi program sintetis: ' + (areas.join(', ') || 'belum ada wilayah')}
      >
        <image href="/atlas.svg" width="720" height="440" />
        {areas.map((r) => {
          const point = locations[r]
          if (!point) return null
          const x = (point[0] - 93) * 14.4,
            y = (11 - point[1]) * 14.8 + 30
          return (
            <g key={r}>
              <circle cx={x} cy={y} r="8" opacity=".22" fill="var(--soft-mint)" />
              <circle cx={x} cy={y} r="3" fill="var(--mint)" stroke="var(--deep-navy)">
                <title>{r}</title>
              </circle>
            </g>
          )
        })}
      </svg>
    </section>
  )
}
