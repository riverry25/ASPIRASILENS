import { useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { rowDate, type GeoRow } from './geoData'
export function DatedTrend({ rows }: { rows: GeoRow[] }) {
  const series = useMemo(() => {
    const counts = new Map<string, number>()
    for (const row of rows) {
      const day = rowDate(row)
      if (day) counts.set(day, (counts.get(day) ?? 0) + 1)
    }
    return [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([day, n]) => ({ day, n }))
  }, [rows])
  return (
    <section className="panel stack">
      <div>
        <span className="eyebrow-tag">Riwayat publik</span>
        <h3>Tren aspirasi bertanggal</h3>
        <p className="muted">Jumlah kiriman per tanggal tercatat dalam filter aktif.</p>
      </div>
      {series.length > 1 ? (
        <>
          <div style={{ height: 175, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ left: -24, right: 16 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 5" />
                <XAxis dataKey="day" tickFormatter={(s) => String(s).slice(5)} minTickGap={18} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Area
                  isAnimationActive={false}
                  name="Aspirasi"
                  dataKey="n"
                  type="linear"
                  fill="#b7e5dd"
                  stroke="#0f766e"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <details>
            <summary>Rincian tanggal</summary>
            <ul>
              {series.map((x) => (
                <li key={x.day}>
                  {x.day} · {x.n} aspirasi
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <p className="muted">Perlu kiriman pada dua tanggal berbeda untuk menampilkan tren.</p>
      )}
    </section>
  )
}
