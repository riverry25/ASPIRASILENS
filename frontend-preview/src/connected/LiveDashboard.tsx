import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Clock, FileCheck2, Inbox, MapPin, RefreshCw, RotateCcw, Wrench } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { stageTone, useAllPublic, useRead } from './LiveData'
import { IndonesiaMap3D } from './IndonesiaMap3D'

type StageRow = { stage: string; total: number }

const STAGE_ORDER = ['Diterima', 'Diteruskan', 'Ditanggapi', 'Ditindaklanjuti', 'Diselesaikan']
const STAGE_COLORS: Record<string, string> = {
  Diterima: '#64748b',
  Diteruskan: '#d97706',
  Ditanggapi: '#2563eb',
  Ditindaklanjuti: '#0d9488',
  Diselesaikan: '#166534',
}

export function LiveDashboard() {
  const [version, setVersion] = useState(0)
  const [searchParams, setSearchParams] = useSearchParams()
  const { data: stages, error: stageErr } = useRead<StageRow[]>('al_dashboard', {}, version)
  const { data: publicRows } = useAllPublic(version)

  const region = searchParams.get('wilayah') ?? ''
  const category = searchParams.get('kategori') ?? ''
  const stageFilter = searchParams.get('tahap') ?? ''

  const setParam = (key: 'wilayah' | 'kategori' | 'tahap', val: string) => {
    const next = new URLSearchParams(searchParams)
    if (val) next.set(key, val)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  const resetFilters = () => setSearchParams({}, { replace: true })
  const refresh = () => setVersion((v) => v + 1)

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
    return Array.from(new Set(allRows.map((r) => r.category).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'id-ID'))
  }, [allRows])

  const filtered = useMemo(() => {
    return allRows.filter((r) => {
      if (region && r.region.trim().toLowerCase() !== region.trim().toLowerCase()) return false
      if (category && r.category !== category) return false
      if (stageFilter && r.stage !== stageFilter) return false
      return true
    })
  }, [allRows, region, category, stageFilter])

  const hasFilter = Boolean(region || category || stageFilter)

  if (stageErr) {
    return (
      <section className="panel stack">
        <p role="alert">{stageErr}</p>
        <div className="row">
          <button className="btn" onClick={refresh}>
            <RefreshCw size={15} /> Muat ulang
          </button>
        </div>
      </section>
    )
  }

  if (!stages) {
    return (
      <section className="stack" role="status">
        <div className="exec-strip">
          {[0, 1, 2, 3].map((k) => (
            <div key={k} className="exec-cell">
              <div className="skel-line" style={{ width: '60%' }} />
              <div className="skel-line" style={{ width: '35%', height: 28 }} />
            </div>
          ))}
        </div>
        <p className="muted">Memuat data dashboard…</p>
      </section>
    )
  }

  const nationalTotal = stages.reduce((sum, r) => sum + Number(r.total), 0)
  const total = hasFilter ? filtered.length : nationalTotal

  const byStage = new Map<string, number>()
  if (hasFilter) {
    for (const r of filtered) byStage.set(r.stage, (byStage.get(r.stage) ?? 0) + 1)
  } else {
    for (const s of stages) byStage.set(s.stage, Number(s.total))
  }

  const forwarded = byStage.get('Diteruskan') ?? 0
  const activeHandling = (byStage.get('Ditanggapi') ?? 0) + (byStage.get('Ditindaklanjuti') ?? 0)
  const resolved = byStage.get('Diselesaikan') ?? 0
  const trackedRegions = new Set(allRows.map((r) => r.region.trim().toLowerCase()).filter(Boolean)).size

  const chartData = STAGE_ORDER.map((stage) => ({
    stage,
    jumlah: byStage.get(stage) ?? 0,
  }))

  return (
    <div className="stack">
      <div className="dash-toolbar">
        <div>
          <h2>{total} aspirasi publik</h2>
          <p className="muted" style={{ fontSize: 13 }}>
            {hasFilter
              ? `Menampilkan hasil tersaring (${allRows.length} aspirasi publik termuat)`
              : `Agregat resmi dari database Supabase · ${trackedRegions} wilayah terpantau`}
          </p>
        </div>
        <div className="dash-filters">
          <select
            aria-label="Filter wilayah"
            value={region}
            onChange={(e) => setParam('wilayah', e.target.value)}
          >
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

      {/* Single-surface Executive Metric Strip (hairline dividers, no nested cards) */}
      <section className="exec-strip" aria-label="Ringkasan statistik aspirasi">
        <div className="exec-cell">
          <div className="kpi-card-top">
            <span>{hasFilter ? 'Aspirasi Tersaring' : 'Total Aspirasi Publik'}</span>
            <FileCheck2 size={17} />
          </div>
          <div className="kpi-val">{total}</div>
          <span className="kpi-sub">Disetujui untuk publikasi</span>
        </div>
        <div className="exec-cell">
          <div className="kpi-card-top">
            <span>Menunggu Tindak Lanjut</span>
            <Clock size={17} />
          </div>
          <div className="kpi-val">{forwarded}</div>
          <span className="kpi-sub">Tahap diteruskan ke wilayah</span>
        </div>
        <div className="exec-cell">
          <div className="kpi-card-top">
            <span>Sedang Ditangani</span>
            <Wrench size={17} />
          </div>
          <div className="kpi-val">{activeHandling}</div>
          <span className="kpi-sub">Ditanggapi & ditindaklanjuti</span>
        </div>
        <div className="exec-cell">
          <div className="kpi-card-top">
            <span>Diselesaikan</span>
            <CheckCircle2 size={17} />
          </div>
          <div className="kpi-val">{resolved}</div>
          <span className="kpi-sub">Memiliki catatan penyelesaian</span>
        </div>
      </section>

      {nationalTotal === 0 ? (
        <section className="panel stack">
          <div className="row" style={{ alignItems: 'center', gap: 10 }}>
            <Inbox size={20} />
            <strong>Belum ada aspirasi publik yang disetujui.</strong>
          </div>
          <p className="muted">
            Data dashboard dihitung langsung dari aspirasi yang telah lolos moderasi di database Supabase.
          </p>
        </section>
      ) : (
        <>
          <IndonesiaMap3D
            items={allRows}
            selectedRegion={region}
            onSelectRegion={(r) => setParam('wilayah', r)}
          />

          <section className="dash-split">
            <article className="panel stack">
              <div>
                <span className="eyebrow-tag">STATUS LAYANAN</span>
                <h3>Distribusi Tahap Penanganan</h3>
                <p className="muted">Jumlah aspirasi publik per tahap layanan saat ini.</p>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 22, right: 12, left: -16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dce3e5" vertical={false} />
                    <XAxis dataKey="stage" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip
                      formatter={(val) => [`${val} aspirasi`, 'Jumlah']}
                      contentStyle={{ borderRadius: 10, borderColor: '#cbd5e1', fontSize: 13 }}
                    />
                    <Bar dataKey="jumlah" radius={[6, 6, 0, 0]} maxBarSize={44}>
                      <LabelList dataKey="jumlah" position="top" style={{ fontSize: 12, fill: '#101f30', fontWeight: 600 }} />
                      {chartData.map((entry) => (
                        <Cell key={entry.stage} fill={STAGE_COLORS[entry.stage] ?? '#0d9488'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="panel stack">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span className="eyebrow-tag">ANTREAN TERBARU</span>
                  <h3>Aspirasi Publik Terbaru</h3>
                </div>
                <Link className="text-link" to="/terhubung/publik">
                  Lihat semua <ArrowRight size={14} />
                </Link>
              </div>
              {!publicRows ? (
                <p className="muted">Memuat daftar terbaru…</p>
              ) : !filtered.length ? (
                <p className="muted">Tidak ada aspirasi publik yang cocok dengan filter aktif.</p>
              ) : (
                <div>
                  {filtered.slice(0, 6).map((item) => (
                    <div key={item.id} className="feed-row">
                      <strong>{item.title}</strong>
                      <div className="md-item-meta">
                        <span className={'st-pill ' + stageTone(item.stage)}>{item.stage}</span>
                        <span>
                          <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> {item.region}
                        </span>
                        <span>· {item.category}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>
        </>
      )}
    </div>
  )
}
