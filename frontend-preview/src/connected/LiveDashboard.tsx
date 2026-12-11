import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  Inbox,
  RefreshCw,
  RotateCcw,
  Wrench,
} from 'lucide-react'
import { CalmEmptyState } from '../components/DataPrimitives'
import { useAllPublic, useRead } from './useRead'
import { DatedTrend } from './DatedTrend'
import { inSnapshot } from './geoData'

const GeoIntelligenceMap = lazy(() => import('./GeoIntelligenceMap'))

type StageRow = { stage: string; total: number }

export function LiveDashboard({ action }: { action?: ReactNode }) {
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

  const respondedOrMore = responded + inProgress + resolved
  const responseRate = total ? Math.round((respondedOrMore / total) * 100) : 0
  const completionRate = total ? Math.round((resolved / total) * 100) : 0

  const updatedTime = lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

  const metrics = (
    <section className="exec-strip" aria-label="Ringkasan statistik aspirasi">
      <button
        type="button"
        className={'exec-cell ' + (!stageFilter ? 'active-kpi' : '')}
        aria-pressed={!stageFilter}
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
        aria-pressed={stageFilter === 'Diteruskan'}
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
        aria-pressed={stageFilter === 'Ditanggapi' || stageFilter === 'Ditindaklanjuti'}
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
        aria-pressed={stageFilter === 'Diselesaikan'}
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
  )

  const filters = (
    <section className="v41-filter-group" aria-label="Filter dasbor">
      <h2>Cakupan data</h2>
      <p className="muted">
        {trackedRegions} wilayah pada seluruh arsip publik. Diperbarui {updatedTime}.
      </p>
      <p className="muted">Rasio penanganan dihitung dari jumlah laporan dalam cakupan filter. Batas tanggal memakai tanggal masuk (UTC); tahap adalah status saat ini.</p>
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
          {hasFilter && (
            <button type="button" className="btn" onClick={resetFilters}>
              <RotateCcw size={14} /> Reset
            </button>
          )}
          <button type="button" className="btn" onClick={refresh}>
            <RefreshCw size={15} /> Muat ulang
          </button>
        </div>
        {action}
        {nationalTotal > allRows.length && (
          <p className="notice">
            Visualisasi mencakup {allRows.length} dari {nationalTotal} aspirasi publik yang tercatat.
          </p>
        )}
    </section>
  )

  return (
    <div className="v41-dashboard">
      {allRows.length === 0 ? (
        <>
          {filters}
          <CalmEmptyState
            icon={<Inbox size={22} />}
            title="Belum ada aspirasi publik yang disetujui"
            description="Ringkasan dan peta persebaran akan terisi otomatis begitu aspirasi warga lolos pemeriksaan privasi dan dipublikasikan."
            actions={
              <Link className="btn primary" to="/aspirasi/baru">
                Sampaikan aspirasi
              </Link>
            }
          />
        </>
      ) : (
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
              timelineDetail={<DatedTrend rows={filtered} sourceLabel="Data Publik Langsung" />}
              filters={filters}
              summary={<>
                {metrics}
                {total > 0 && <p className="v41-panel-source">{responseRate}% sudah ditanggapi atau lebih lanjut</p>}
              </>}
            />
          </Suspense>
      )}
    </div>
  )
}
