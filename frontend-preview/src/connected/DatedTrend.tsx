import { useId, useMemo } from 'react'
import { CalendarDays, Clock3, Layers, TrendingUp } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getCategoryColor, STAGE_COLORS } from '../styles/tokens'
import { rowDate, type GeoRow } from './geoData'
import './v3-studio.css'

function formatIndoDate(iso: string) {
  if (!iso) return '—'
  const dt = new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso)
  if (Number.isNaN(dt.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    dt,
  )
}

export function DatedTrend({ rows }: { rows: GeoRow[] }) {
  const gradId = useId().replace(/:/g, '')

  const stats = useMemo(() => {
    const byDay = new Map<string, { day: string; n: number; resolved: number; topCat: string; cats: Map<string, number> }>()
    const byCategory = new Map<string, number>()
    let handled = 0

    for (const row of rows) {
      const day = rowDate(row)
      if (['Ditanggapi', 'Ditindaklanjuti', 'Diselesaikan'].includes(row.stage)) handled++
      byCategory.set(row.category, (byCategory.get(row.category) ?? 0) + 1)
      if (!day) continue
      const entry = byDay.get(day) ?? { day, n: 0, resolved: 0, topCat: row.category, cats: new Map() }
      entry.n += 1
      if (row.stage === 'Diselesaikan') entry.resolved += 1
      entry.cats.set(row.category, (entry.cats.get(row.category) ?? 0) + 1)
      let maxN = 0
      for (const [c, v] of entry.cats.entries()) {
        if (v > maxN) {
          maxN = v
          entry.topCat = c
        }
      }
      byDay.set(day, entry)
    }

    const series = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day))
    const peak = [...series].sort((a, b) => b.n - a.n)[0]
    const topCategory = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0]

    // Fallback intraday / event breakdown when records fall on a single date
    const stageActivity = Array.from(
      rows.reduce((m, r) => m.set(r.stage, (m.get(r.stage) ?? 0) + 1), new Map<string, number>()),
    ).map(([name, jumlah]) => ({
      name,
      jumlah,
      pct: rows.length ? Math.round((jumlah / rows.length) * 100) : 0,
      color: STAGE_COLORS[name] ?? '#2563EB',
    }))

    return {
      series,
      peak,
      topCategory,
      handledPct: rows.length ? Math.round((handled / rows.length) * 100) : 0,
      avgPerDay: series.length ? (rows.length / series.length).toFixed(1) : '0',
      stageActivity,
    }
  }, [rows])

  return (
    <section className="panel trend-v3" aria-label="Riwayat publik dan dinamika temporal">
      <div className="trend-v3-head">
        <div>
          <span className="eyebrow-tag">RIWAYAT PUBLIK & DINAMIKA TEMPORAL</span>
          <h3>Tren & Aktivitas Aspirasi Bertanggal</h3>
          <p className="muted">
            {stats.series.length > 1
              ? `Pemantauan ${rows.length} aspirasi lintas ${stats.series.length} hari tercatat dalam filter aktif.`
              : `Seluruh ${rows.length} aspirasi tercatat pada ${stats.series[0] ? formatIndoDate(stats.series[0].day) : 'periode aktif'} — menampilkan rincian aktivitas dan kronologi harian.`}
          </p>
        </div>
        <div className="trend-v3-badge">
          <TrendingUp size={15} />
          <span>{stats.series.length > 1 ? `${stats.series.length} hari aktif` : 'Ringkasan 1 Hari Aktif'}</span>
        </div>
      </div>

      {/* 4-Card Temporal Metrics Strip */}
      <div className="trend-v3-metrics">
        <div className="trend-v3-kpi">
          <small>
            <CalendarDays size={13} /> TANGGAL TERAKTIF
          </small>
          <strong>{stats.peak ? formatIndoDate(stats.peak.day) : '—'}</strong>
          <span>{stats.peak ? `${stats.peak.n} kiriman tercatat` : 'Belum ada data'}</span>
        </div>
        <div className="trend-v3-kpi">
          <small>
            <Clock3 size={13} /> RATA-RATA HARIAN
          </small>
          <strong>{stats.avgPerDay}</strong>
          <span>Aspirasi per tanggal aktif</span>
        </div>
        <div className="trend-v3-kpi">
          <small>
            <Layers size={13} /> KATEGORI DOMINAN
          </small>
          <strong>{stats.topCategory?.[0] ?? '—'}</strong>
          <span>{stats.topCategory ? `${stats.topCategory[1]} dari ${rows.length} laporan` : 'Belum ada kategori'}</span>
        </div>
        <div className="trend-v3-kpi">
          <small>
            <TrendingUp size={13} /> RASIO TINDAK LANJUT
          </small>
          <strong>{stats.handledPct}%</strong>
          <span>Sudah ditanggapi / ditindaklanjuti</span>
        </div>
      </div>

      {stats.series.length > 1 ? (
        <div className="trend-v3-grid">
          <div className="trend-v3-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.series} margin={{ top: 12, right: 16, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id={`${gradId}-fill`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 4" />
                <XAxis
                  dataKey="day"
                  tickFormatter={(s) => formatIndoDate(String(s)).replace(/\s\d{4}$/, '')}
                  minTickGap={18}
                  tick={{ fontSize: 12, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip
                  labelFormatter={(l) => formatIndoDate(String(l))}
                  formatter={(v) => [`${v} aspirasi`, 'Volume']}
                  contentStyle={{ borderRadius: 12, borderColor: '#cbd5e1', fontSize: 13 }}
                />
                <Area
                  isAnimationActive={false}
                  name="Aspirasi"
                  dataKey="n"
                  type="monotone"
                  stroke="#2563EB"
                  strokeWidth={2.6}
                  fill={`url(#${gradId}-fill)`}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="trend-v3-log">
            <small>RINCIAN TANGGAL TERBARU</small>
            {stats.series
              .slice(-5)
              .reverse()
              .map((d) => (
                <div key={d.day} className="trend-v3-dayrow">
                  <div>
                    <strong>{formatIndoDate(d.day)}</strong>
                    <span>
                      <i style={{ background: getCategoryColor(d.topCat) }} /> {d.topCat}
                    </span>
                  </div>
                  <b>{d.n} laporan</b>
                </div>
              ))}
          </div>
        </div>
      ) : (
        <div className="trend-v3-grid">
          <div className="trend-v3-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.stageActivity}
                layout="vertical"
                margin={{ top: 8, right: 32, left: 10, bottom: 8 }}
              >
                <CartesianGrid horizontal={false} stroke="#e2e8f0" strokeDasharray="3 4" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={112} tick={{ fontSize: 12, fill: '#0f172a', fontWeight: 550 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => [`${v} aspirasi`, 'Jumlah']}
                  contentStyle={{ borderRadius: 12, borderColor: '#cbd5e1', fontSize: 13 }}
                />
                <Bar dataKey="jumlah" radius={[0, 8, 8, 0]} maxBarSize={28}>
                  <LabelList dataKey="jumlah" position="right" style={{ fontSize: 12, fill: '#0f172a', fontWeight: 700 }} />
                  {stats.stageActivity.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="trend-v3-log">
            <small>KRONOLOGI HARIAN ({stats.series[0] ? formatIndoDate(stats.series[0].day) : 'TERKINI'})</small>
            {rows.slice(0, 4).map((r) => (
              <div key={r.id} className="trend-v3-dayrow">
                <div>
                  <strong>{r.title}</strong>
                  <span>
                    <i style={{ background: getCategoryColor(r.category) }} /> {r.category} · {r.region}
                  </span>
                </div>
                <b>{r.stage}</b>
              </div>
            ))}
            <p className="trend-v3-hint">
              Grafik garis multi-hari akan otomatis tampil begitu aspirasi tercatat pada 2 tanggal berbeda atau lebih.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
