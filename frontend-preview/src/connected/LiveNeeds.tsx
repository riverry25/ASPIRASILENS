import { useSearchParams } from 'react-router-dom'
import { DatedTrend } from './DatedTrend'
import { inSnapshot } from './geoData'
import { lazy, Suspense, useMemo, useState } from 'react'
import { Inbox, RefreshCw, RotateCcw, Sparkles } from 'lucide-react'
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
import { getCategoryColor } from '../styles/tokens'
import { useAllPublic } from './LiveData'
import { TopicNetwork } from './TopicNetwork'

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
      .map(([name, jumlah]) => ({ name, jumlah, color: getCategoryColor(name) }))
      .sort((a, b) => b.jumlah - a.jumlah)
  }, [filtered])

  // Category x Region Matrix (Heatmap)
  const heatmap = useMemo(() => {
    if (!data)
      return { regions: [] as string[], categories: [] as string[], matrix: new Map<string, number>(), max: 1 }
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
        <p className="muted">Memuat Community Needs Intelligence dari Supabase…</p>
      </section>
    )
  }

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <p className="muted">
          Menganalisis <strong>{filtered.length}</strong> aspirasi publik
          {selectedRegion ? ` · Wilayah: ${selectedRegion}` : ''}
          {selectedCategory ? ` · Kategori: ${selectedCategory}` : ''}.
        </p>
        <div className="row">
          {(selectedRegion || selectedCategory || stage || until) && (
            <button
              className="btn"
              onClick={() => {
                setParams({}, { replace: true })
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
        <section className="empty-box">
          <span className="empty-icon" aria-hidden="true">
            <Inbox size={20} />
          </span>
          <strong>Belum ada data aspirasi publik untuk dianalisis.</strong>
          <p className="muted">Analisis kebutuhan otomatis terisi begitu aspirasi disetujui moderator.</p>
        </section>
      ) : (
        <>
          <section className="needs-hero" aria-label="Sorotan analisis kebutuhan">
            <div>
              <small>
                <Sparkles size={13} /> PRIORITAS KEBUTUHAN TERBANYAK
              </small>
              <h2>{categoryRank[0]?.name ?? 'Analisis Kebutuhan Publik'}</h2>
              <p>
                {categoryRank[0]
                  ? `${categoryRank[0].jumlah} dari ${filtered.length} aspirasi (${Math.round((categoryRank[0].jumlah / Math.max(1, filtered.length)) * 100)}%) berpusat pada isu ${categoryRank[0].name.toLowerCase()}. Jelajahi relasi kata & wilayah pada jejaring di bawah.`
                  : 'Gunakan jejaring topik semantik dan peta 3D untuk membandingkan kebutuhan layanan antarwilayah.'}
              </p>
            </div>
            <div className="needs-hero-stats">
              <div>
                <strong>{filtered.length}</strong>
                <span>Aspirasi aktif</span>
              </div>
              <div>
                <strong>{categoryRank.length}</strong>
                <span>Kategori isu</span>
              </div>
              <div>
                <strong>{heatmap.regions.length}</strong>
                <span>Wilayah terdata</span>
              </div>
            </div>
          </section>

          <TopicNetwork
            items={filtered}
            onSelectStage={setStage}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onSelectRegion={setSelectedRegion}
          />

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
            />
          </Suspense>

          <DatedTrend rows={filtered} />
          <section className="dash-split">
            <article className="panel stack">
              <div>
                <span className="eyebrow-tag">DISTRIBUSI KEBUTUHAN</span>
                <h3>Kategori Paling Banyak Dilaporkan</h3>
              </div>
              {!filtered.length ? (
                <p className="muted">Tidak ada aspirasi pada kombinasi filter ini.</p>
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={categoryRank}
                      layout="vertical"
                      margin={{ top: 6, right: 28, left: 20, bottom: 6 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis type="category" dataKey="name" width={116} tick={{ fontSize: 12, fill: '#0f172a' }} />
                      <Tooltip
                        formatter={(val) => [`${val} laporan`, 'Jumlah']}
                        contentStyle={{ borderRadius: 10, borderColor: '#cbd5e1', fontSize: 13 }}
                      />
                      <Bar dataKey="jumlah" radius={[0, 6, 6, 0]} maxBarSize={26}>
                        <LabelList
                          dataKey="jumlah"
                          position="right"
                          style={{ fontSize: 12, fill: '#0f172a', fontWeight: 600 }}
                        />
                        {categoryRank.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                            cursor="pointer"
                            onClick={() => setSelectedCategory(selectedCategory === entry.name ? '' : entry.name)}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>

            <article className="panel stack">
              <div>
                <span className="eyebrow-tag">MATRIKS KATEGORI × WILAYAH</span>
                <h3>Perbandingan Antarwilayah</h3>
              </div>
              <div style={{ overflowX: 'auto' }}>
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
                                background: val ? `rgba(37, 99, 235, ${alpha.toFixed(2)})` : 'transparent',
                                color: val && alpha > 0.35 ? '#ffffff' : 'inherit',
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
            </article>
          </section>
        </>
      )}
    </div>
  )
}
