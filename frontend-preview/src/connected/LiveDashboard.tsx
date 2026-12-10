import { lazy, Suspense, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  Inbox,
  MapPin,
  RefreshCw,
  RotateCcw,
  Wrench,
} from 'lucide-react'
import {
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
import { getCategoryColor, STAGE_COLORS, STAGE_ORDER } from '../styles/tokens'
import { stageTone, useAllPublic, useRead } from './LiveData'

import { DatedTrend } from './DatedTrend'
import { exploreUrl, inSnapshot, rowDate } from './geoData'
const GeoIntelligenceMap = lazy(() => import('./GeoIntelligenceMap'))

type StageRow = { stage: string; total: number }

export function LiveDashboard() {
  const [version, setVersion] = useState(0)
  const [lastUpdated, setLastUpdated] = useState(() => new Date())
  const [searchParams, setSearchParams] = useSearchParams()
  const { data: stages, error: stageErr } = useRead<StageRow[]>('al_dashboard', {}, version)
  const { data: publicRows, error: rowsError } = useAllPublic(version)

  const until = searchParams.get('hingga') ?? ''
  const region = searchParams.get('wilayah') ?? ''
  const category = searchParams.get('kategori') ?? ''
  const stageFilter = searchParams.get('tahap') ?? ''

  const setParam = (key: 'wilayah' | 'kategori' | 'tahap' | 'hingga', val: string) => {
    const next = new URLSearchParams(searchParams)
    if (val) next.set(key, val)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  const resetFilters = () => setSearchParams({}, { replace: true })
  const refresh = () => {
    setVersion((v) => v + 1)
    setLastUpdated(new Date())
  }

  const allRows = useMemo(() => publicRows ?? [], [publicRows])

  const regionOptions = useMemo(() => {
    const seen = new Map<string, string>()
    for (const r of allRows) {
      const k = r.region.trim().toLowerCase()
      if (k && !seen.has(k)) seen.set(k, r.region.trim())
    }
    return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'id-ID'))
  }, [allRows])

  const categoryOptions = useMemo(() => {
    return Array.from(new Set(allRows.map((r) => r.category).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, 'id-ID'),
    )
  }, [allRows])

  const filtered = useMemo(() => {
    return allRows.filter((r) => {
      if (region && r.region.trim().toLowerCase() !== region.trim().toLowerCase()) return false
      if (category && r.category !== category) return false
      if (stageFilter && r.stage !== stageFilter) return false
      return inSnapshot(r, until)
    })
  }, [allRows, region, category, stageFilter, until])

  const hasFilter = Boolean(region || category || stageFilter || until)

  if (stageErr || rowsError) {
    return (
      <section className="panel stack">
        {stages && (
          <>
            <h2>{stages.reduce((sum, r) => sum + Number(r.total), 0)} aspirasi publik</h2>
            <p className="muted">
              Agregat nasional. Rincian wilayah dan filter memerlukan daftar aspirasi yang sedang tidak tersedia.
            </p>
          </>
        )}
        <p role="alert">{stageErr || rowsError}</p>
        <div className="row">
          <button className="btn" onClick={refresh}>
            <RefreshCw size={15} /> Muat ulang
          </button>
        </div>
      </section>
    )
  }

  if (!stages || !publicRows) {
    return (
      <section className="stack" role="status">
        <div className="exec-strip">
          {[0, 1, 2, 3].map((k) => (
            <div key={k} className="exec-cell">
              <div className="skel-line" style={{ width: '60%' }} />
              <div className="skel-line" style={{ width: '35%', height: 32 }} />
            </div>
          ))}
        </div>
        <p className="muted">Memuat Civic Intelligence Command Center…</p>
      </section>
    )
  }

  const nationalTotal = stages.reduce((sum, r) => sum + Number(r.total), 0)
  const total = filtered.length

  const byStage = new Map<string, number>()
  for (const r of filtered) byStage.set(r.stage, (byStage.get(r.stage) ?? 0) + 1)

  const forwarded = byStage.get('Diteruskan') ?? 0
  const activeHandling = byStage.get('Ditanggapi') ?? 0
  const resolved = byStage.get('Diselesaikan') ?? 0
  const trackedRegions = new Set(allRows.map((r) => r.region.trim().toLowerCase()).filter(Boolean)).size

  const stageChartData = STAGE_ORDER.map((stage) => {
    const jumlah = byStage.get(stage) ?? 0
    return {
      stage,
      jumlah,
      pct: total ? Math.round((jumlah / total) * 100) : 0,
      color: STAGE_COLORS[stage] ?? '#2563EB',
    }
  })

  const respondedOrMore =
    (byStage.get('Ditanggapi') ?? 0) + (byStage.get('Ditindaklanjuti') ?? 0) + (byStage.get('Diselesaikan') ?? 0)
  const responseRate = total ? Math.round((respondedOrMore / total) * 100) : 0
  const completionRate = total ? Math.round((resolved / total) * 100) : 0
  const dominantStage = [...stageChartData].sort((a, b) => b.jumlah - a.jumlah)[0]

  const categoryChartData = Array.from(
    filtered.reduce((m, r) => m.set(r.category, (m.get(r.category) ?? 0) + 1), new Map<string, number>()),
  )
    .map(([name, jumlah]) => ({ name, jumlah, color: getCategoryColor(name) }))
    .sort((a, b) => b.jumlah - a.jumlah)

  return (
    <div className="stack">
      <div className="dash-toolbar">
        <div>
          <h2>{total} aspirasi publik</h2>
          <p className="muted" style={{ fontSize: 13 }}>
            {hasFilter
              ? `Filter aktif (${filtered.length} dari ${allRows.length} aspirasi publik)`
              : `Sumber: Supabase · ${trackedRegions} wilayah terpantau · Diperbarui ${lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`}
          </p>
        </div>
        <div className="dash-filters">
          <select aria-label="Filter wilayah" value={region} onChange={(e) => setParam('wilayah', e.target.value)}>
            <option value="">Semua wilayah</option>
            {regionOptions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter kategori"
            value={category}
            onChange={(e) => setParam('kategori', e.target.value)}
          >
            <option value="">Semua kategori</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter tahap"
            value={stageFilter}
            onChange={(e) => setParam('tahap', e.target.value)}
          >
            <option value="">Semua tahap</option>
            {STAGE_ORDER.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {hasFilter && (
            <button type="button" className="btn" onClick={resetFilters}>
              <RotateCcw size={14} /> Reset
            </button>
          )}
          <button type="button" className="btn" onClick={refresh}>
            <RefreshCw size={15} /> Muat ulang
          </button>
        </div>
      </div>

      {/* Clickable Executive Statistical Overview Strip */}
      <section className="exec-strip" aria-label="Ringkasan statistik aspirasi">
        <button
          type="button"
          className={'exec-cell ' + (!stageFilter ? 'active-kpi' : '')}
          onClick={() => setParam('tahap', '')}
        >
          <div className="kpi-card-top">
            <span>{hasFilter ? 'Aspirasi Tersaring' : 'Total Aspirasi Publik'}</span>
            <FileCheck2 size={18} />
          </div>
          <div className="kpi-val">{total}</div>
          <span className="kpi-sub">Lolos moderasi publikasi</span>
        </button>
        <button
          type="button"
          className={'exec-cell ' + (stageFilter === 'Diteruskan' ? 'active-kpi' : '')}
          onClick={() => setParam('tahap', stageFilter === 'Diteruskan' ? '' : 'Diteruskan')}
        >
          <div className="kpi-card-top">
            <span>Menunggu Tindak Lanjut</span>
            <Clock size={18} />
          </div>
          <div className="kpi-val">{forwarded}</div>
          <span className="kpi-sub">Tahap diteruskan ke wilayah</span>
        </button>
        <button
          type="button"
          className={'exec-cell ' + (stageFilter === 'Ditanggapi' ? 'active-kpi' : '')}
          onClick={() => setParam('tahap', stageFilter === 'Ditanggapi' ? '' : 'Ditanggapi')}
        >
          <div className="kpi-card-top">
            <span>Ditanggapi</span>
            <Wrench size={18} />
          </div>
          <div className="kpi-val">{activeHandling}</div>
          <span className="kpi-sub">Tanggapan telah dicatat</span>
        </button>
        <button
          type="button"
          className={'exec-cell ' + (stageFilter === 'Diselesaikan' ? 'active-kpi' : '')}
          onClick={() => setParam('tahap', stageFilter === 'Diselesaikan' ? '' : 'Diselesaikan')}
        >
          <div className="kpi-card-top">
            <span>Diselesaikan</span>
            <CheckCircle2 size={18} />
          </div>
          <div className="kpi-val">{resolved}</div>
          <span className="kpi-sub">Dengan catatan bukti penyelesaian</span>
        </button>
      </section>

      {nationalTotal > allRows.length && (
        <p className="notice">
          Visualisasi mencakup {allRows.length} dari {nationalTotal} aspirasi publik yang tercatat.
        </p>
      )}
      {allRows.length === 0 ? (
        <section className="empty-box">
          <span className="empty-icon" aria-hidden="true">
            <Inbox size={20} />
          </span>
          <strong>Belum ada aspirasi publik yang disetujui.</strong>
          <p className="muted" style={{ maxWidth: 460 }}>
            Data Command Center dihitung langsung dari aspirasi masyarakat yang telah lolos moderasi di database
            Supabase.
          </p>
        </section>
      ) : (
        <>
          <Suspense
            fallback={
              <section className="geo-shell">
                <div className="geo-loading" role="status">
                  Memuat AspirasiLens Geo Intelligence WebGL 3D…
                </div>
              </section>
            }
          >
            <GeoIntelligenceMap
              items={allRows}
              until={until}
              onUntil={(day) => setParam('hingga', day)}
              selectedRegion={region}
              onSelectRegion={(r) => setParam('wilayah', r)}
              selectedCategory={category}
              onSelectCategory={(c) => setParam('kategori', c)}
              selectedStage={stageFilter}
              onSelectStage={(s) => setParam('tahap', s)}
            />
          </Suspense>

          <DatedTrend rows={filtered} />
          <section className="dash-split">
            <div className="stack">
              <article className="panel stack">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span className="eyebrow-tag">STATUS LAYANAN & KINERJA PENANGANAN</span>
                    <h3>Distribusi Tahap Penanganan</h3>
                    <p className="muted">
                      Klik batang grafik atau kartu tahap di bawah untuk menyaring seluruh dashboard.
                    </p>
                  </div>
                  {dominantStage && dominantStage.jumlah > 0 && (
                    <span className="st-pill info">Dominan: {dominantStage.stage}</span>
                  )}
                </div>

                <div className="svc-summary-strip">
                  <div>
                    <small>Tingkat Respons</small>
                    <strong>{responseRate}%</strong>
                  </div>
                  <div>
                    <small>Tingkat Selesai</small>
                    <strong>{completionRate}%</strong>
                  </div>
                  <div>
                    <small>Menunggu Proses</small>
                    <strong>{forwarded + (byStage.get('Diterima') ?? 0)}</strong>
                  </div>
                </div>

                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stageChartData} margin={{ top: 22, right: 12, left: -16, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="stage" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        formatter={(val) => {
                          const n = Number(val ?? 0)
                          const pct = total ? Math.round((n / total) * 100) : 0
                          return [`${n} aspirasi (${pct}%)`, 'Volume']
                        }}
                        contentStyle={{ borderRadius: 12, borderColor: '#cbd5e1', fontSize: 13 }}
                      />
                      <Bar dataKey="jumlah" radius={[8, 8, 0, 0]} maxBarSize={46}>
                        <LabelList
                          dataKey="jumlah"
                          position="top"
                          style={{ fontSize: 12, fill: '#0f172a', fontWeight: 700 }}
                        />
                        {stageChartData.map((entry) => (
                          <Cell
                            key={entry.stage}
                            fill={entry.color}
                            cursor="pointer"
                            onClick={() => setParam('tahap', stageFilter === entry.stage ? '' : entry.stage)}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="svc-stage-legend">
                  {stageChartData.map((s) => (
                    <button
                      key={s.stage}
                      type="button"
                      className={'svc-stage-btn ' + (stageFilter === s.stage ? 'active' : '')}
                      onClick={() => setParam('tahap', stageFilter === s.stage ? '' : s.stage)}
                    >
                      <span>
                        <i style={{ background: s.color }} /> {s.stage}
                      </span>
                      <strong>
                        {s.jumlah} <small>({s.pct}%)</small>
                      </strong>
                    </button>
                  ))}
                </div>
              </article>

              {categoryChartData.length > 0 && (
                <article className="panel stack">
                  <div>
                    <span className="eyebrow-tag">PETA KATEGORI · WARNA SEMANTIK</span>
                    <h3>Distribusi Kategori Aspirasi</h3>
                    <p className="muted">Klik batang kategori untuk menyaring peta 3D dan daftar aspirasi.</p>
                  </div>
                  <div className="chart-box" style={{ height: Math.max(190, categoryChartData.length * 46) }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={categoryChartData}
                        layout="vertical"
                        margin={{ top: 4, right: 32, left: 16, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={122}
                          tick={{ fontSize: 12, fill: '#0f172a', fontWeight: 560 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          formatter={(val) => {
                            const n = Number(val ?? 0)
                            const pct = total ? Math.round((n / total) * 100) : 0
                            return [`${n} aspirasi (${pct}%)`, 'Jumlah']
                          }}
                          contentStyle={{ borderRadius: 12, borderColor: '#cbd5e1', fontSize: 13 }}
                        />
                        <Bar dataKey="jumlah" radius={[0, 8, 8, 0]} maxBarSize={26}>
                          <LabelList
                            dataKey="jumlah"
                            position="right"
                            style={{ fontSize: 12, fill: '#0f172a', fontWeight: 700 }}
                          />
                          {categoryChartData.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={entry.color}
                              cursor="pointer"
                              onClick={() => setParam('kategori', category === entry.name ? '' : entry.name)}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </article>
              )}
            </div>

            <article className="panel stack">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span className="eyebrow-tag">ALIRAN PUBLIK TERKINI</span>
                  <h3>Aspirasi Publik Terbaru</h3>
                  <p className="muted" style={{ fontSize: 13 }}>
                    Ringkasan uraian warga, lokasi, serta catatan tindak lanjut terakhir.
                  </p>
                </div>
                <Link
                  className="text-link"
                  to={exploreUrl('/terhubung/publik', undefined, region, category, stageFilter, until)}
                >
                  Lihat semua <ArrowRight size={14} />
                </Link>
              </div>
              {!publicRows ? (
                <p className="muted">Memuat daftar terbaru…</p>
              ) : !filtered.length ? (
                <p className="muted">Tidak ada aspirasi publik yang cocok dengan filter aktif.</p>
              ) : (
                <div className="rich-feed-list">
                  {[...filtered]
                    .sort((a, b) => rowDate(b).localeCompare(rowDate(a)))
                    .slice(0, 6)
                    .map((item) => {
                      const catColor = getCategoryColor(item.category)
                      const lastEvent = item.history.at(-1)
                      const dateStr = rowDate(item)
                      return (
                        <div key={item.id} className="rich-feed-card" style={{ borderLeftColor: catColor }}>
                          <div className="rich-feed-top">
                            <Link
                              className="rich-feed-title"
                              to={exploreUrl(
                                '/terhubung/publik',
                                undefined,
                                region,
                                category,
                                stageFilter,
                                until,
                                item.id,
                              )}
                            >
                              {item.title}
                            </Link>
                            <span className={'st-pill ' + stageTone(item.stage)}>{item.stage}</span>
                          </div>
                          <p className="rich-feed-body">{item.body}</p>
                          {lastEvent && (
                            <div className="rich-feed-update">
                              <strong>{lastEvent.kind}:</strong> {lastEvent.note}
                            </div>
                          )}
                          <div className="md-item-meta">
                            <span className="cat-chip">
                              <i style={{ background: catColor }} />
                              {item.category}
                            </span>
                            <span>
                              <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> {item.region}
                            </span>
                            {dateStr && <span>· {dateStr}</span>}
                            <span>· {item.history.length} catatan linimasa</span>
                          </div>
                        </div>
                      )
                    })}
                </div>
              )}
            </article>
          </section>
        </>
      )}
    </div>
  )
}
