import { useId, useMemo } from 'react'
import { CalendarDays, TrendingUp } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartFrame } from '../components/DataPrimitives'
import { rowDate, type GeoRow } from './geoData'
import './v3-studio.css'

function formatIndoDate(iso: string) {
  if (!iso) return '—'
  const dt = new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso)
  if (Number.isNaN(dt.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt)
}

/**
 * Adaptive temporal summary:
 * - Renders a clean single-hue AreaChart ONLY when >= 2 distinct dates exist.
 * - When all records fall on 0 or 1 date, renders a compact, honest 1-line summary strip
 *   instead of a bloated or duplicated bar chart.
 */
export function DatedTrend({
  rows,
  sourceLabel = 'Data publik terhubung',
}: {
  rows: GeoRow[]
  sourceLabel?: string
}) {
  const gradId = useId().replace(/:/g, '')

  const series = useMemo(() => {
    const byDay = new Map<string, { day: string; n: number; resolved: number }>()
    for (const row of rows) {
      const day = rowDate(row)
      if (!day) continue
      const entry = byDay.get(day) ?? { day, n: 0, resolved: 0 }
      entry.n += 1
      if (row.stage === 'Diselesaikan') entry.resolved += 1
      byDay.set(day, entry)
    }
    return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day))
  }, [rows])

  if (rows.length === 0) return null

  // Single-date or undated fallback: compact honest strip (zero empty/duplicate chart)
  if (series.length <= 1) {
    const onlyDate = series[0] ? formatIndoDate(series[0].day) : null
    return (
      <section className="v3-compact-note" aria-label="Ringkasan periode data">
        <CalendarDays size={16} aria-hidden="true" />
        <p>
          <strong>Ringkasan waktu:</strong>{' '}
          {onlyDate
            ? `Seluruh ${rows.length} aspirasi dalam cakupan aktif tercatat pada ${onlyDate}. Grafik tren harian akan tampil otomatis bila tersedia minimal dua tanggal berbeda.`
            : `${rows.length} aspirasi dalam cakupan aktif belum memiliki variasi tanggal untuk membentuk grafik tren.`}
        </p>
      </section>
    )
  }

  const startLabel = formatIndoDate(series[0].day)
  const endLabel = formatIndoDate(series[series.length - 1].day)

  return (
    <ChartFrame
      kicker="DINAMIKA TEMPORAL"
      title="Tren Aspirasi Harian"
      subtitle={`Volume kiriman terpublikasi pada rentang ${startLabel} – ${endLabel}.`}
      source={sourceLabel}
      sampleLabel={`${rows.length} aspirasi · ${series.length} hari aktif`}
      unit="aspirasi"
      badge={
        <span className="trend-v3-badge">
          <TrendingUp size={14} aria-hidden="true" /> {series.length} hari aktif
        </span>
      }
      tableHeaders={['Tanggal', 'Jumlah aspirasi', 'Diselesaikan']}
      tableRows={series.map((d) => [formatIndoDate(d.day), d.n, d.resolved])}
    >
      <div className="trend-v3-chart-clean">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 10, right: 16, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id={`${gradId}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-blue)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--chart-blue)" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--theme-border)" strokeDasharray="3 4" />
            <XAxis
              dataKey="day"
              tickFormatter={(s) => formatIndoDate(String(s)).replace(/\s\d{4}$/, '')}
              minTickGap={20}
              tick={{ fontSize: 12, fill: 'var(--theme-secondary)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--theme-secondary)' }} axisLine={false} tickLine={false} />
            <Tooltip
              labelFormatter={(l) => formatIndoDate(String(l))}
              formatter={(v) => [`${v} aspirasi`, 'Volume']}
              contentStyle={{ borderRadius: 4, background: 'var(--theme-tooltip)', color: 'var(--theme-foreground)', borderColor: 'var(--theme-border)', fontSize: 12 }}
            />
            <Area
              isAnimationActive={false}
              name="Aspirasi"
              dataKey="n"
              type="monotone"
              stroke="var(--chart-blue)"
              strokeWidth={2.2}
              fill={`url(#${gradId}-fill)`}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  )
}
