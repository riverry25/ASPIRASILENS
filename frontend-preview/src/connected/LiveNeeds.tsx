import { useSearchParams } from 'react-router-dom'
import { lazy, Suspense, useMemo, useState } from 'react'
import { Inbox, RefreshCw, RotateCcw } from 'lucide-react'
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CalmEmptyState, ChartFrame } from '../components/DataPrimitives'
import { getCategoryColor, STAGE_ORDER } from '../styles/tokens'
import { inSnapshot } from './geoData'
import { useAllPublic } from './useRead'
import { summarizeCategoryRank } from './needsSummary'
import { TopicNetwork } from './TopicNetwork'
import { NeedsViews } from '../components/NeedsViews'

const GeoIntelligenceMap = lazy(() => import('./GeoIntelligenceMap'))

export function LiveNeeds() {
  const [version, setVersion] = useState(0)
  const [params, setParams] = useSearchParams()
  const selectedRegion = params.get('wilayah') ?? '',
    selectedCategory = params.get('kategori') ?? '',
    stage = params.get('tahap') ?? '',
    until = params.get('hingga') ?? ''

  function update(key: string, value: string) {
    setParams(
      (old) => {
        const next = new URLSearchParams(old)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  const setSelectedRegion = (v: string) => update('wilayah', v),
    setSelectedCategory = (v: string) => update('kategori', v),
    setStage = (v: string) => update('tahap', v),
    setUntil = (v: string) => update('hingga', v)

  const { data, error } = useAllPublic(version)
  const refresh = () => setVersion((v) => v + 1)

  const filtered = useMemo(() => {
    if (!data) return []
    return data.filter((r) => {
      if (selectedRegion && r.region.trim().toLowerCase() !== selectedRegion.trim().toLowerCase()) return false
      if (selectedCategory && r.category !== selectedCategory) return false
      return (!stage || r.stage === stage) && inSnapshot(r, until)
    })
  }, [data, selectedRegion, selectedCategory, stage, until])

  const categoryRank = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of filtered) {
      map.set(r.category, (map.get(r.category) ?? 0) + 1)
    }
    return Array.from(map.entries())
      .map(([name, jumlah]) => {
        const pct = filtered.length ? Math.round((jumlah / filtered.length) * 100) : 0
        return { name, jumlah, pct, label: `${jumlah} (${pct}%)` }
      })
      .sort((a, b) => b.jumlah - a.jumlah || a.name.localeCompare(b.name, 'id-ID'))
  }, [filtered])

  const leadSummary = useMemo(() => summarizeCategoryRank(filtered), [filtered])
  const heatmap = useMemo(() => {
    if (!data)
      return { regions: [] as Array<[string, string]>, categories: [] as string[], matrix: new Map<string, number>(), max: 1 }
    const regSet = new Map<string, string>()
    const catSet = new Set<string>()
    const matrix = new Map<string, number>()
    let max = 1
    for (const r of filtered) {
      const rk = r.region.trim().toLowerCase()
      if (!rk) continue
      if (!regSet.has(rk)) regSet.set(rk, r.region.trim())
      catSet.add(r.category)
      const key = `${r.category}|${rk}`
      const n = (matrix.get(key) ?? 0) + 1
      matrix.set(key, n)
      if (n > max) max = n
    }
    return {
      regions: Array.from(regSet.entries()).slice(0, 6),
      categories: Array.from(catSet),
      matrix,
      max,
    }
  }, [data, filtered])

  if (error) {
    return (
      <section className="panel stack">
        <p role="alert">{error}</p>
        <button className="btn" onClick={refresh}>
          <RefreshCw size={15} /> Muat ulang
        </button>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="panel stack" role="status">
        <div className="skel-line" style={{ width: '45%' }} />
        <div className="skel-line" style={{ width: '80%' }} />
        <p className="muted">Memuat analisis kebutuhan dan relasi topik…</p>
      </section>
    )
  }

  const filters = [
    { label: 'Wilayah', all: 'Semua wilayah', value: selectedRegion, change: setSelectedRegion, values: data.map((row) => row.region) },
    { label: 'Kategori', all: 'Semua kategori', value: selectedCategory, change: setSelectedCategory, values: data.map((row) => row.category) },
    { label: 'Tahap layanan', all: 'Semua tahap', value: stage, change: setStage, values: STAGE_ORDER },
  ]

  return (
    <div className="stack needs-page">
      <div className="v4-needs-filters" aria-label="Filter analisis kebutuhan" role="group">
        {filters.map(({ label, all, value, change, values }) => (
          <label key={label} className="field">
            {label}
            <select value={value} onChange={(event) => change(event.target.value)}>
              <option value="">{all}</option>
              {[...new Set([...values, value].filter(Boolean))].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        ))}
        <div className="v4-needs-count">
          <strong>{filtered.length.toLocaleString('id-ID')}</strong>
          <span>aspirasi publik{until ? ` hingga ${until}` : ''}</span>
        </div>
        <div className="row">
          {(selectedRegion || selectedCategory || stage || until) && (
            <button
              className="btn"
              onClick={() => {
                setParams((old) => {
                  const next = new URLSearchParams(old)
                  for (const key of ['wilayah', 'kategori', 'tahap', 'hingga']) next.delete(key)
                  return next
                }, { replace: true })
              }}
            >
              <RotateCcw size={14} /> Reset filter
            </button>
          )}
          <button className="btn" onClick={refresh}>
            <RefreshCw size={15} /> Muat ulang
          </button>
        </div>
      </div>

      {!data.length ? (
        <CalmEmptyState
          icon={<Inbox size={22} />}
          title="Belum ada data aspirasi publik untuk dianalisis"
          description="Peringkat kebutuhan, matriks wilayah, dan jejaring topik akan terisi otomatis begitu aspirasi warga lolos pemeriksaan moderator."
        />
      ) : (
        <NeedsViews
          summary={
            <>
              <section className="needs-summary-calm" aria-label="Sorotan analisis kebutuhan">
                <div>
                  <span className="eyebrow-tag">{leadSummary.kicker}</span>
                  <h2>{leadSummary.headline}</h2>
                  <p className="muted" style={{ fontSize: 14, maxWidth: '62ch', marginTop: 4 }}>
                    {leadSummary.detail}
                  </p>
                </div>
                <div className="needs-summary-stats">
                  <div>
                    <strong>{filtered.length}</strong>
                    <span>Aspirasi dianalisis</span>
                  </div>
                  <div>
                    <strong>{categoryRank.length}</strong>
                    <span>Kategori aktif</span>
                  </div>
                  <div>
                    <strong>{heatmap.regions.length}</strong>
                    <span>Wilayah terdata</span>
                  </div>
                </div>
              </section>

              <section className="needs-evidence-grid">
                <ChartFrame
                  kicker="DISTRIBUSI KEBUTUHAN"
                  title="Kategori Paling Banyak Dilaporkan"
                  subtitle={
                    categoryRank.length > 1
                      ? 'Diurutkan menurun. Klik batang untuk menyaring jejaring topik dan peta.'
                      : 'Ringkasan kategori dominan dalam cakupan filter aktif.'
                  }
                  source="Data Publik Langsung"
                  sampleLabel={`n = ${filtered.length} aspirasi`}
                  unit="aspirasi"
                  tableHeaders={['Kategori', 'Jumlah', 'Proporsi']}
                  tableRows={categoryRank.map((c) => [c.name, c.jumlah, `${c.pct}%`])}
                >
                  {!filtered.length ? (
                    <p className="muted">Tidak ada aspirasi pada kombinasi filter ini.</p>
                  ) : categoryRank.length === 1 ? (
                    <div className="v3-single-cat">
                      <div>
                        <span className="cat-chip">
                          <i style={{ background: getCategoryColor(categoryRank[0].name) }} />
                          <strong>{categoryRank[0].name}</strong>
                        </span>
                        <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                          Seluruh {categoryRank[0].jumlah} aspirasi (100%) terpusat pada kategori ini. Grafik perbandingan
                          multikategori tampil otomatis jika terdapat minimal 2 kategori berbeda.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="chart-box" style={{ height: Math.max(170, categoryRank.length * 42) }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryRank} layout="vertical" margin={{ top: 4, right: 64, left: 8, bottom: 4 }}>
                          <XAxis type="number" hide />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={130}
                            tick={{ fontSize: 12.5, fill: '#E8EDF3', fontWeight: 540 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            formatter={(val) => [`${val} laporan`, 'Jumlah']}
                            contentStyle={{
                              borderRadius: 8,
                              backgroundColor: '#232D3B',
                              borderColor: '#63758A',
                              color: '#E8EDF3',
                              fontSize: 13,
                            }}
                            itemStyle={{ color: '#E8EDF3' }}
                            labelStyle={{ color: '#A8B7C8', fontWeight: 600 }}
                          />
                          <Bar
                            dataKey="jumlah"
                            fill="#7599D2"
                            isAnimationActive={false}
                            radius={[0, 6, 6, 0]}
                            maxBarSize={24}
                            cursor="pointer"
                            onClick={(entry) => {
                              const name = String(entry?.name ?? '')
                              if (name) setSelectedCategory(selectedCategory === name ? '' : name)
                            }}
                          >
                            <LabelList
                              dataKey="label"
                              position="right"
                              style={{ fontSize: 12, fill: '#E8EDF3', fontWeight: 650 }}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </ChartFrame>

                <ChartFrame
                  kicker="MATRIKS KATEGORI × WILAYAH"
                  title="Sebaran Kebutuhan Antarwilayah"
                  subtitle="Klik angka pada sel tabel untuk memfokuskan kategori dan wilayah tertentu."
                  source="Data Publik Langsung"
                  sampleLabel={`${heatmap.regions.length} wilayah · ${heatmap.categories.length} kategori`}
                  unit="aspirasi"
                >
                  {heatmap.regions.length === 0 ? (
                    <p className="muted" style={{ fontSize: 13.5 }}>
                      Belum ada sebaran wilayah yang dapat dibandingkan pada filter aktif.
                    </p>
                  ) : (
                    <div className="table-wrap">
                      <table className="heatmap-table">
                        <thead>
                          <tr>
                            <th>Kategori</th>
                            {heatmap.regions.map(([rk, label]) => (
                              <th key={rk}>{label}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {heatmap.categories.map((cat) => (
                            <tr key={cat}>
                              <td>
                                <span className="cat-chip">
                                  <i style={{ background: getCategoryColor(cat) }} />
                                  {cat}
                                </span>
                              </td>
                              {heatmap.regions.map(([rk]) => {
                                const val = heatmap.matrix.get(`${cat}|${rk}`) ?? 0
                                const alpha = val ? 0.14 + (val / heatmap.max) * 0.42 : 0
                                return (
                                  <td
                                    key={rk}
                                    style={{
                                      fontVariantNumeric: 'tabular-nums',
                                      fontWeight: val ? 650 : 400,
                                      background: val ? `rgba(8, 127, 140, ${alpha.toFixed(2)})` : 'transparent',
                                      color: val && alpha > 0.36 ? '#ffffff' : 'inherit',
                                    }}
                                  >
                                    <button
                                      type="button"
                                      aria-label={cat + ' · ' + rk + ' · ' + val + ' aspirasi'}
                                      onClick={() => {
                                        const next = new URLSearchParams(params)
                                        next.set('kategori', cat)
                                        next.set('wilayah', heatmap.regions.find(([k]) => k === rk)?.[1] ?? rk)
                                        setParams(next, { replace: true })
                                      }}
                                    >
                                      {val}
                                    </button>
                                  </td>
                                )
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </ChartFrame>
              </section>
            </>
          }
          network={
            <TopicNetwork
              items={filtered}
              onSelectStage={setStage}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onSelectRegion={setSelectedRegion}
              sourceLabel="Data Publik Langsung"
            />
          }
          map={
            <Suspense
              fallback={
                <section className="geo-shell">
                  <div className="geo-loading" role="status">
                    Memuat peta persebaran kebutuhan…
                  </div>
                </section>
              }
            >
              <GeoIntelligenceMap
                items={data}
                selectedRegion={selectedRegion}
                onSelectRegion={setSelectedRegion}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                selectedStage={stage}
                onSelectStage={setStage}
                until={until}
                onUntil={setUntil}
                sourceLabel="Data Publik Langsung"
              />
            </Suspense>
          }
        />
      )}
    </div>
  )
}
