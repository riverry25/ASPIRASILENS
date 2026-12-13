import { lazy, Suspense, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { useAllPublic, useRead } from './useRead'

const LightDashboard = lazy(() => import('./LightDashboard'))

type StageRow = { stage: string; total: number }

export function LiveDashboard({ action }: { action?: ReactNode }) {
  const [version, setVersion] = useState(0)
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
  }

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
  return (
    <Suspense fallback={<p role="status">Memuat peta aspirasi…</p>}>
      <LightDashboard data={publicRows} region={region} category={category} until={until} stage={stageFilter}
        choose={value => setParam('wilayah', value)}
        filter={value => setParam('kategori', value)}
        setStage={value => setParam('tahap', value)}
        setUntil={value => setParam('hingga', value)}
        reset={resetFilters} refresh={refresh} action={action} nationalTotal={nationalTotal} />
    </Suspense>
  )
}
