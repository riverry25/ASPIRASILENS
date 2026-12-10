import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, RotateCcw } from 'lucide-react'
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getCategoryColor, STAGE_ORDER, STAGE_COLORS } from '../styles/tokens'
import { CITIES, exploreUrl, rowDate, type GeoRow as Row } from './geoData'
type Tab = 'overview' | 'categories' | 'stages' | 'recent'
type Props = {
  items: Row[]
  timeFilteredItems: Row[]
  selectedRegion: string
  onSelectRegion: (v: string) => void
  selectedCategory: string
  selectedStage: string
  cutoff: string
  exploreBasePath: string
  exploreParams?: URLSearchParams
  sourceLabel: string
  linkedPrograms?: { id: string; title: string; category: string; region: string }[]
}
export function RegionalPanel({
  items,
  timeFilteredItems,
  selectedRegion,
  onSelectRegion,
  selectedCategory,
  selectedStage,
  cutoff,
  exploreBasePath,
  exploreParams,
  sourceLabel,
  linkedPrograms,
}: Props) {
  const [rightTab, setRightTab] = useState<Tab>('overview')
  const panelKey = (selectedRegion || '').trim().toLowerCase()
  const activeRows = panelKey
    ? timeFilteredItems.filter((r) => r.region.trim().toLowerCase() === panelKey)
    : timeFilteredItems
  const latest = [...activeRows].sort((a, b) => rowDate(b).localeCompare(rowDate(a)))
  const listUrl = (id = '') =>
    exploreUrl(exploreBasePath, exploreParams, selectedRegion, selectedCategory, selectedStage, cutoff, id)
  const activeLabel = selectedRegion || 'Seluruh Indonesia'

  const catBreakdown = Array.from(
    activeRows.reduce((m, r) => m.set(r.category, (m.get(r.category) ?? 0) + 1), new Map<string, number>()),
  )
    .map(([name, count]) => ({
      name,
      count,
      pct: activeRows.length ? Math.round((count / activeRows.length) * 100) : 0,
      color: getCategoryColor(name),
    }))
    .sort((a, b) => b.count - a.count)

  const stageBreakdown = [...new Set([...STAGE_ORDER, ...items.map((r) => r.stage)])].map((st) => ({
    stage:
      (
        {
          'Dalam peninjauan': 'Tinjau',
          Ditindaklanjuti: 'Lanjut',
          Diselesaikan: 'Selesai',
          Ditanggapi: 'Respons',
          Diteruskan: 'Terus',
          Dianalisis: 'Analisis',
          Diterima: 'Terima',
        } as Record<string, string>
      )[st] ?? st,
    full: st,
    jumlah: activeRows.filter((r) => r.stage === st).length,
    color: STAGE_COLORS[st] ?? '#0D9488',
  }))

  const sentCounts = new Map<string, number>()
  for (const row of activeRows) {
    if (row.sentiment) sentCounts.set(row.sentiment, (sentCounts.get(row.sentiment) ?? 0) + 1)
  }

  return (
    <aside className="cmd-right-panel" aria-label="Panel intelijen wilayah">
      <div className="cmd-tabs" role="tablist" aria-label="Tab analisis wilayah">
        {(
          [
            ['overview', 'Ringkasan'],
            ['categories', 'Kategori'],
            ['stages', 'Tahap'],
            ['recent', 'Terbaru'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={rightTab === id}
            className={rightTab === id ? 'active' : ''}
            onClick={() => setRightTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="cmd-region-header">
        <div>
          <small>
            <MapPin size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> CAKUPAN ANALISIS
          </small>
          <h4>{activeLabel}</h4>
        </div>
        {selectedRegion && (
          <button type="button" className="cmd-reset-pill" onClick={() => onSelectRegion('')}>
            <RotateCcw size={12} /> Nasional
          </button>
        )}
      </div>

      {rightTab === 'overview' && (
        <div className="cmd-tab-body">
          {selectedRegion && !CITIES.some((c) => c.key === selectedRegion.trim().toLowerCase()) && (
            <small>Koordinat wilayah belum tersedia. Ringkasan tetap mencakup kiriman wilayah ini.</small>
          )}
          <div className="cmd-donut-row">
            <div className="cmd-donut-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={catBreakdown.length ? catBreakdown : [{ name: 'Kosong', count: 1, color: '#1E3A4C' }]}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={38}
                    outerRadius={54}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {(catBreakdown.length ? catBreakdown : [{ name: 'Kosong', count: 1, color: '#1E3A4C' }]).map(
                      (entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ),
                    )}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="cmd-donut-center">
                <strong>{activeRows.length}</strong>
                <small>total</small>
              </div>
            </div>
            <div className="cmd-donut-legend">
              {catBreakdown.slice(0, 4).map((c) => (
                <div key={c.name} className="cmd-legend-row">
                  <span>
                    <i style={{ background: c.color }} /> {c.name}
                  </span>
                  <strong>{c.pct}%</strong>
                </div>
              ))}
              {catBreakdown.length > 4 && (
                <button type="button" className="geo-more-categories" onClick={() => setRightTab('categories')}>
                  Lihat {catBreakdown.length} kategori
                </button>
              )}
              {!catBreakdown.length && <small>Belum ada data wilayah.</small>}
            </div>
          </div>

          <div className="cmd-mini-chart">
            <span className="cmd-rail-head">Distribusi Tahap Penanganan</span>
            <div style={{ width: '100%', height: 120 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stageBreakdown.filter((s) => s.jumlah > 0)}
                  margin={{ top: 8, right: 4, left: -24, bottom: 0 }}
                >
                  <XAxis
                    dataKey="stage"
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#0b1826',
                      border: '1px solid #1e3a4c',
                      borderRadius: 8,
                      color: '#f8fafc',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="jumlah" radius={[4, 4, 0, 0]} maxBarSize={22}>
                    {stageBreakdown
                      .filter((s) => s.jumlah > 0)
                      .map((s) => (
                        <Cell key={s.full} fill={s.color} />
                      ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="cmd-recent-block">
            <span className="cmd-rail-head">Aspirasi terkini</span>
            {latest.slice(0, 1).map((r) => (
              <div key={r.id} className="cmd-dark-card">
                <div className="cmd-dark-card-top">
                  <Link to={listUrl(r.id)}>{r.title}</Link>
                  <span className="cmd-badge">{r.stage}</span>
                </div>
                <small>
                  {r.category} · {r.region}
                </small>
              </div>
            ))}
          </div>
        </div>
      )}

      {rightTab === 'categories' && (
        <div className="cmd-tab-body">
          {catBreakdown.map((c) => (
            <div key={c.name} className="cmd-bar-item">
              <div className="cmd-legend-row">
                <span>
                  <i style={{ background: c.color }} /> {c.name}
                </span>
                <strong>
                  {c.count} ({c.pct}%)
                </strong>
              </div>
              <div className="cmd-bar-track">
                <div style={{ width: `${c.pct}%`, background: c.color }} />
              </div>
            </div>
          ))}
          {!catBreakdown.length && <small>Belum ada data kategori.</small>}
        </div>
      )}

      {rightTab === 'stages' && (
        <div className="cmd-tab-body">
          {stageBreakdown.map((s) => (
            <div key={s.full} className="cmd-dark-card">
              <div className="cmd-dark-card-top">
                <strong>{s.full}</strong>
                <span className="cmd-badge" style={{ borderColor: s.color, color: '#f8fafc' }}>
                  {s.jumlah} laporan
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {rightTab === 'recent' && (
        <div className="cmd-tab-body">
          {latest.slice(0, 4).map((r) => (
            <div key={r.id} className="cmd-dark-card">
              <div className="cmd-dark-card-top">
                <Link to={listUrl(r.id)}>{r.title}</Link>
                <span className="cmd-badge">{r.stage}</span>
              </div>
              <small>
                {r.category} · {r.region}
              </small>
            </div>
          ))}
          {!activeRows.length && <small>Belum ada aspirasi di wilayah ini.</small>}
        </div>
      )}

      <details className="geo-source-info">
        <summary>Sumber dan konteks wilayah</summary>
        <div>
          <p>{sourceLabel}. Jumlah menunjukkan laporan publik yang sesuai dengan filter aktif.</p>
          <p>
            Sentimen:{' '}
            {sentCounts.size
              ? [...sentCounts].map(([name, n]) => name + ' (' + n + ')').join(', ')
              : 'belum tersedia pada sumber ini'}
            .
          </p>
          {linkedPrograms && (
            <p>
              Program terkait:{' '}
              {linkedPrograms
                .filter(
                  (p) =>
                    (!selectedRegion || p.region === selectedRegion) &&
                    (!selectedCategory || p.category === selectedCategory),
                )
                .map((p) => (
                  <Link key={p.id} to={'/program?id=' + p.id}>
                    {p.title}{' '}
                  </Link>
                ))}
            </p>
          )}
          <p>
            Simbol ditempatkan pada pusat kota. Data titik individu dan poligon administrasi kota belum tersedia
            untuk heatmap maupun choropleth.
          </p>
          <a href="/atlas-LICENSE.txt" target="_blank" rel="noreferrer">
            Natural Earth 1:50m · world-atlas 2.0.2 (ISC)
          </a>
        </div>
      </details>
      <Link className="cmd-cta-btn" to={listUrl()}>
        Lihat Aspirasi Wilayah <ArrowRight size={15} />
      </Link>
    </aside>
  )
}
