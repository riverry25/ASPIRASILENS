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
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CalmEmptyState, ChartFrame, StatusBadge } from '../components/DataPrimitives'
import { getCategoryColor, PRIMARY_DATA_COLOR, STAGE_COLORS, STAGE_ORDER } from '../styles/tokens'
import { useAllPublic, useRead } from './LiveData'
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
              <div className="skel-line" style={{ width: '58%' }} />
              <div className="skel-line" style={{ width: '34%', height: 28 }} />
            </div>
          ))}
        </div>
        <p className="muted">Memuat ringkasan aspirasi dan peta persebaran…</p>
      </section>
    )
  }

  const nationalTotal = stages.reduce((sum, r) => sum + Number(r.total), 0)
  const total = filtered.length

  const byStage = new Map<string, number>()
  for (const r of filtered) byStage.set(r.stage, (byStage.get(r.stage) ?? 0) + 1)

  const received = byStage.get('Diterima') ?? 0
  const forwarded = byStage.get('Diteruskan') ?? 0
  const responded = byStage.get('Ditanggapi') ?? 0
  const inProgress = byStage.get('Ditindaklanjuti') ?? 0
  const resolved = byStage.get('Diselesaikan') ?? 0
  const waitingCount = received + forwarded
  const activeHandlingCount = responded + inProgress
  const trackedRegions = new Set(allRows.map((r) => r.region.trim().toLowerCase()).filter(Boolean)).size

  // Pick the most informative stage filter target for the "Dalam Penanganan" KPI card
  const handlingTargetStage = inProgress >= responded && inProgress > 0 ? 'Ditindaklanjuti' : 'Ditanggapi'

  const stageRows = STAGE_ORDER.map((stage) => {
    const jumlah = byStage.get(stage) ?? 0
    return {
      stage,
      jumlah,
      pct: total ? Math.round((jumlah / total) * 100) : 0,
      color: STAGE_COLORS[stage] ?? '#64748B',
    }
  })

  const respondedOrMore = responded + inProgress + resolved
  const responseRate = total ? Math.round((respondedOrMore / total) * 100) : 0
  const completionRate = total ? Math.round((resolved / total) * 100) : 0

  const categoryData = Array.from(
    filtered.reduce((m, r) => m.set(r.category, (m.get(r.category) ?? 0) + 1), new Map<string, number>()),
  )
    .map(([name, jumlah]) => ({
      name,
      jumlah,
      pct: total ? Math.round((jumlah / total) * 100) : 0,
      label: `${jumlah} (${total ? Math.round((jumlah / total) * 100) : 0}%)`,
    }))
    .sort((a, b) => b.jumlah - a.jumlah || a.name.localeCompare(b.name, 'id-ID'))

  const updatedTime = lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="stack">
      {/* Toolbar & Global Filters */}
      <div className="dash-toolbar">
        <div>
          <h2>{total} aspirasi publik</h2>
          <p className="muted" style={{ fontSize: 13 }}>
            {hasFilter
              ? `Filter aktif (${filtered.length} dari ${allRows.length} aspirasi publik)`
              : `Data publik langsung · ${trackedRegions} wilayah terpantau · Diperbarui ${updatedTime}`}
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
          <select aria-label="Filter kategori" value={category} onChange={(e) => setParam('kategori', e.target.value)}>
            <option value="">Semua kategori</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select aria-label="Filter tahap" value={stageFilter} onChange={(e) => setParam('tahap', e.target.value)}>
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

      {/* Executive Statistical Strip — Honest Stage Definitions */}
      <section className="exec-strip" aria-label="Ringkasan statistik aspirasi">
        <button
          type="button"
          className={'exec-cell ' + (!stageFilter ? 'active-kpi' : '')}
          onClick={() => setParam('tahap', '')}
        >
          <div className="kpi-card-top">
            <span>{hasFilter ? 'Aspirasi Tersaring' : 'Total Aspirasi Publik'}</span>
            <FileCheck2 size={16} aria-hidden="true" />
          </div>
          <div className="kpi-val">{total}</div>
          <span className="kpi-sub">Disetujui untuk publikasi</span>
        </button>

        <button
          type="button"
          className={'exec-cell ' + (stageFilter === 'Diteruskan' ? 'active-kpi' : '')}
          onClick={() => setParam('tahap', stageFilter === 'Diteruskan' ? '' : 'Diteruskan')}
        >
          <div className="kpi-card-top">
            <span>Menunggu Respons</span>
            <Clock size={16} aria-hidden="true" />
          </div>
          <div className="kpi-val">{waitingCount}</div>
          <span className="kpi-sub">
            Tahap diterima ({received}) & diteruskan ({forwarded})
          </span>
        </button>

        <button
          type="button"
          className={
            'exec-cell ' +
            (stageFilter === 'Ditanggapi' || stageFilter === 'Ditindaklanjuti' ? 'active-kpi' : '')
          }
          onClick={() =>
            setParam(
              'tahap',
              stageFilter === 'Ditanggapi' || stageFilter === 'Ditindaklanjuti' ? '' : handlingTargetStage,
            )
          }
        >
          <div className="kpi-card-top">
            <span>Dalam Penanganan</span>
            <Wrench size={16} aria-hidden="true" />
          </div>
          <div className="kpi-val">{activeHandlingCount}</div>
          <span className="kpi-sub">
            Ditanggapi ({responded}) · Ditindaklanjuti ({inProgress})
          </span>
        </button>

        <button
          type="button"
          className={'exec-cell ' + (stageFilter === 'Diselesaikan' ? 'active-kpi' : '')}
          onClick={() => setParam('tahap', stageFilter === 'Diselesaikan' ? '' : 'Diselesaikan')}
        >
          <div className="kpi-card-top">
            <span>Diselesaikan</span>
            <CheckCircle2 size={16} aria-hidden="true" />
          </div>
          <div className="kpi-val">{resolved}</div>
          <span className="kpi-sub">{completionRate}% dari cakupan aktif</span>
        </button>
      </section>

      {nationalTotal > allRows.length && (
        <p className="notice">
          Visualisasi mencakup {allRows.length} dari {nationalTotal} aspirasi publik yang tercatat.
        </p>
      )}

      {allRows.length === 0 ? (
        <CalmEmptyState
          icon={<Inbox size={22} />}
          title="Belum ada aspirasi publik yang disetujui"
          description="Ringkasan dan peta persebaran akan terisi otomatis begitu aspirasi warga lolos pemeriksaan privasi dan dipublikasikan."
          actions={
            <Link className="btn primary" to="/terhubung/baru">
              Sampaikan aspirasi
            </Link>
          }
        />
      ) : (
        <>
          {/* Heroic 3D Geo Intelligence Map */}
          <Suspense
            fallback={
              <section className="geo-shell">
                <div className="geo-loading" role="status">
                  Memuat peta persebaran wilayah 3D…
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
              sourceLabel="Data Publik Langsung"
            />
          </Suspense>

          {/* Adaptive Temporal Trend (renders chart ONLY when >= 2 dates exist) */}
          <DatedTrend rows={filtered} sourceLabel="Data Publik Langsung" />

          {/* Balanced 6 + 6 Lower Row: Stage/Category Analytics + Recent Public Activity */}
          <section className="dash-split">
            <div className="stack">
              {/* Stage Distribution: Clean 100% Stacked Horizontal Bar + Counts/Proportions */}
              <ChartFrame
                kicker="STATUS PENANGANAN"
                title="Distribusi Tahap Layanan"
                subtitle="Proporsi tahap terakhir aspirasi. Pilih salah satu tahap untuk menyaring peta dan daftar."
                source="Data Publik Langsung"
                sampleLabel={`n = ${total} aspirasi`}
                unit="aspirasi"
                tableHeaders={['Tahap', 'Jumlah', 'Proporsi']}
                tableRows={stageRows.map((s) => [s.stage, s.jumlah, `${s.pct}%`])}
              >
                <div className="svc-summary-strip">
                  <div>
                    <small>Sudah Ditanggapi / Proses</small>
                    <strong>{responseRate}%</strong>
                  </div>
                  <div>
                    <small>Tingkat Selesai</small>
                    <strong>{completionRate}%</strong>
                  </div>
                  <div>
                    <small>Menunggu Respons</small>
                    <strong>{waitingCount}</strong>
                  </div>
                </div>

                {/* 100% Stacked Horizontal Progress Strip */}
                {total > 0 ? (
                  <div className="v3-stacked-bar" role="img" aria-label="Diagram batang bertumpuk proporsi tahap penanganan">
                    {stageRows
                      .filter((s) => s.jumlah > 0)
                      .map((s) => (
                        <button
                          key={s.stage}
                          type="button"
                          className="v3-stacked-seg"
                          style={{ width: `${Math.max(6, (s.jumlah / total) * 100)}%`, background: s.color }}
                          title={`${s.stage}: ${s.jumlah} aspirasi (${s.pct}%)`}
                          aria-label={`Saring tahap ${s.stage}: ${s.jumlah} aspirasi (${s.pct}%)`}
                          onClick={() => setParam('tahap', stageFilter === s.stage ? '' : s.stage)}
                        />
                      ))}
                  </div>
                ) : (
                  <p className="muted" style={{ fontSize: 13 }}>
                    Tidak ada data pada kombinasi filter ini.
                  </p>
                )}

                <div className="svc-stage-legend">
                  {stageRows.map((s) => (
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
              </ChartFrame>

              {/* Adaptive Category Ranking: Single-hue ONS Horizontal Bar (or Compact Summary when n_cat <= 1) */}
              {categoryData.length > 0 && (
                <ChartFrame
                  kicker="PERINGKAT KATEGORI"
                  title="Distribusi Kategori Aspirasi"
                  subtitle={
                    categoryData.length > 1
                      ? 'Diurutkan dari kategori terbanyak. Klik batang untuk menyaring wilayah dan daftar.'
                      : 'Ringkasan kategori dominan dalam cakupan filter aktif.'
                  }
                  source="Data Publik Langsung"
                  sampleLabel={`${categoryData.length} kategori · ${total} aspirasi`}
                  unit="aspirasi"
                  tableHeaders={['Kategori', 'Jumlah', 'Proporsi']}
                  tableRows={categoryData.map((c) => [c.name, c.jumlah, `${c.pct}%`])}
                >
                  {categoryData.length === 1 ? (
                    <div className="v3-single-cat">
                      <div>
                        <span className="cat-chip">
                          <i style={{ background: getCategoryColor(categoryData[0].name) }} />
                          <strong>{categoryData[0].name}</strong>
                        </span>
                        <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                          Seluruh {categoryData[0].jumlah} aspirasi (100%) dalam cakupan aktif berada pada kategori ini.
                          Grafik perbandingan antarkategori tampil otomatis bila terdapat minimal 2 kategori.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn"
                        onClick={() =>
                          setParam('kategori', category === categoryData[0].name ? '' : categoryData[0].name)
                        }
                      >
                        {category === categoryData[0].name ? 'Lepas filter kategori' : 'Saring kategori ini'}
                      </button>
                    </div>
                  ) : (
                    <div className="chart-box" style={{ height: Math.max(170, categoryData.length * 42) }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={categoryData}
                          layout="vertical"
                          margin={{ top: 4, right: 64, left: 8, bottom: 4 }}
                        >
                          <XAxis type="number" hide />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={136}
                            tick={{ fontSize: 12.5, fill: '#17212D', fontWeight: 540 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            formatter={(val) => {
                              const n = Number(val ?? 0)
                              const pct = total ? Math.round((n / total) * 100) : 0
                              return [`${n} aspirasi (${pct}%)`, 'Jumlah']
                            }}
                            contentStyle={{ borderRadius: 8, borderColor: '#DCE3E9', fontSize: 13 }}
                          />
                          <Bar
                            dataKey="jumlah"
                            fill={PRIMARY_DATA_COLOR}
                            radius={[0, 6, 6, 0]}
                            maxBarSize={24}
                            cursor="pointer"
                            onClick={(entry) => {
                              const name = String(entry?.name ?? '')
                              if (name) setParam('kategori', category === name ? '' : name)
                            }}
                          >
                            <LabelList
                              dataKey="label"
                              position="right"
                              style={{ fontSize: 12, fill: '#142B3B', fontWeight: 650 }}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </ChartFrame>
              )}
            </div>

            {/* Right Column: Recent Public Activity Feed */}
            <article className="panel stack">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className="eyebrow-tag">AKTIVITAS TERBARU</span>
                  <h3>Aspirasi Publik Terkini</h3>
                  <p className="muted" style={{ fontSize: 13 }}>
                    Uraian warga beserta catatan tindak lanjut terakhir yang tercatat.
                  </p>
                </div>
                <Link
                  className="text-link"
                  to={exploreUrl('/terhubung/publik', undefined, region, category, stageFilter, until)}
                >
                  Lihat semua <ArrowRight size={14} />
                </Link>
              </div>

              {!filtered.length ? (
                <p className="muted" style={{ fontSize: 13.5 }}>
                  Tidak ada aspirasi publik yang cocok dengan filter aktif.
                </p>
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
                        <div key={item.id} className="rich-feed-card">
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
                            <StatusBadge value={item.stage} />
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
