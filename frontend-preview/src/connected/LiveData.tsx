import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Clock3,
  Copy,
  Inbox,
  LayoutList,
  List,
  MapPin,
  RefreshCw,
  Search,
  Tag,
} from 'lucide-react'
import ReadingProgress from '../research/ReadingProgress'
import { CalmEmptyState, StatusBadge } from '../components/DataPrimitives'
import { useRead } from './useRead'
import { inSnapshot, rowDate } from './geoData'
import { getCategoryColor, STAGE_ORDER } from '../styles/tokens'
import { rpc, message, type Account, type Row, type Article } from './api'

export function stageTone(value: string) {
  const v = value.toLowerCase()
  if (v === 'diselesaikan' || v === 'disetujui') return 'ok'
  if (v === 'ditindaklanjuti') return 'progress'
  if (v === 'ditanggapi') return 'info'
  if (v === 'diteruskan' || v === 'menunggu' || v === 'revisi') return 'warn'
  if (v === 'ditolak' || v === 'eskalasi') return 'danger'
  return 'neutral'
}

const next: Record<string, string> = {
  Diteruskan: 'Ditanggapi',
  Ditanggapi: 'Ditindaklanjuti',
  Ditindaklanjuti: 'Diselesaikan',
}

function Action({ row, scope, refresh }: { row: Row; scope: string; refresh: () => void }) {
  const [busy, setBusy] = useState(false),
    [note, setNote] = useState('')
  const choices =
    scope === 'moderasi'
      ? ['disetujui', 'revisi', 'ditolak', 'eskalasi'].filter((s) => s !== row.publication)
      : [next[row.stage]].filter(Boolean)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    setBusy(true)
    setNote('')
    try {
      await rpc('al_action', { p_id: row.id, p_action: fields.get('action'), p_note: fields.get('note') })
      refresh()
    } catch (err) {
      setNote(message(err))
    } finally {
      setBusy(false)
    }
  }

  if (!choices.length) return null

  return (
    <form className="action-box stack" onSubmit={submit}>
      <h3>{scope === 'instansi' ? `Perbarui Tahap: ${choices[0]}` : 'Keputusan Moderasi'}</h3>
      <label className="field">
        Tindakan
        <select name="action">
          {choices.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="field">
        {scope === 'instansi'
          ? next[row.stage] === 'Diselesaikan'
            ? 'Catatan penyelesaian & rujukan bukti / konfirmasi yang dapat ditelusuri'
            : 'Tanggapan resmi yang akan dipublikasikan'
          : 'Alasan keputusan untuk warga'}
        <textarea required minLength={8} maxLength={1500} name="note" rows={3} />
      </label>
      <button disabled={busy} className="btn primary">
        {busy ? 'Menyimpan…' : 'Catat tindakan'}
      </button>
      {note && <p role="status">{note}</p>}
    </form>
  )
}

function Publish({ kind, refresh }: { kind: string; refresh: () => void }) {
  const [id, setId] = useState(() => crypto.randomUUID()),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget,
      fields = new FormData(form)
    setBusy(true)
    const indicator =
      kind === 'program'
        ? {
            p_target: Number(fields.get('target')),
            p_realized: Number(fields.get('realized')),
            p_period: fields.get('period'),
            p_unit: fields.get('unit'),
          }
        : {}
    try {
      await rpc('al_publish', {
        p_id: id,
        p_kind: kind,
        p_title: fields.get('title'),
        p_body: fields.get('body'),
        ...indicator,
      })
      form.reset()
      setId(crypto.randomUUID())
      setNotice('Konten diterbitkan.')
      refresh()
    } catch (err) {
      setNotice(message(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <details className="panel">
      <summary>Terbitkan {kind} baru</summary>
      <form onSubmit={submit} className="stack" style={{ marginTop: 14 }}>
        <label className="field">
          Judul
          <input name="title" required minLength={3} maxLength={160} />
        </label>
        <label className="field">
          Isi dan sumber informasi
          <textarea name="body" required minLength={10} maxLength={8000} rows={4} />
        </label>
        {kind === 'program' && (
          <div className="split">
            <label className="field">
              Target
              <input type="number" name="target" min="0.01" step="0.01" required />
            </label>
            <label className="field">
              Realisasi
              <input type="number" name="realized" min="0" step="0.01" required />
            </label>
            <label className="field">
              Satuan
              <input name="unit" maxLength={60} required />
            </label>
            <label className="field">
              Periode
              <input name="period" maxLength={80} required />
            </label>
          </div>
        )}
        <button className="btn primary" disabled={busy}>
          Terbitkan ke publik
        </button>
        {notice && <p role="status">{notice}</p>}
      </form>
    </details>
  )
}

type Entry = Row & Article & { kind: string; note: string; total: number; created_at: string; updated_at?: string }

const STAGE_FILTERS = ['Semua', 'Diterima', 'Diteruskan', 'Ditanggapi', 'Ditindaklanjuti', 'Diselesaikan']

function ProgramRegister({ rows }: { rows: Entry[] }) {
  return (
    <section className="v41-register" aria-label="Daftar program pemerintah">
      <table>
        <thead>
          <tr>
            <th scope="col">Program</th>
            <th scope="col">Periode</th>
            <th scope="col">Target</th>
            <th scope="col">Realisasi dilaporkan</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const percent = row.target && row.target > 0 ? Math.round(((row.realized ?? 0) / row.target) * 100) : null
            return (
              <tr key={row.id}>
                <th scope="row"><strong><Link to={"/program?id=" + row.id}>{row.title}</Link></strong><p>{row.body}</p></th>
                <td>{row.period || (row.updated_at ? new Date(row.updated_at).toLocaleDateString('id-ID') : '?')}</td>
                <td>{row.target == null ? '?' : [row.target, row.unit].filter(Boolean).join(' ')}</td>
                <td>
                  {row.realized == null ? '?' : [row.realized, row.unit].filter(Boolean).join(' ')}
                  {percent !== null && <small>{percent}% dari target</small>}
                </td>
              </tr>
            )
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={4}>
                <div className="v41-register-empty">
                  <h2>Belum ada program yang dipublikasikan</h2>
                  <p>Periode, target, dan realisasi akan tersedia ketika pengelola memublikasikan program.</p>
                  <Link className="btn" to="/demo/program">Lihat Contoh Demo <ArrowRight size={15} /></Link>
                  <Link className="text-link" to="/dashboard">Buka Dashboard <ArrowRight size={15} /></Link>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  )
}

export function LiveData({ scope, account }: { scope: string; account: Account }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = useState(0),
    [version, setVersion] = useState(0),
    [query, setQuery] = useState(''),
    [completed, setCompleted] = useState(false),
    [stageFilter, setStageFilter] = useState(() => searchParams.get('tahap') || 'Semua'),
    [compactView, setCompactView] = useState(false),
    [selectedId, setSelectedId] = useState<string | null>(searchParams.get('id')),
    [mobileDetailOpen, setMobileDetailOpen] = useState(() => Boolean(searchParams.get('id'))),
    [copiedId, setCopiedId] = useState('')

  const catalog = scope === 'artikel' || scope === 'program',
    notifications = scope === 'notifikasi'
  const name = notifications ? 'al_notifications' : catalog ? 'al_content' : 'al_list'
  const args = notifications
    ? { p_page: page }
    : catalog
      ? { p_kind: scope, p_page: page }
      : { p_scope: scope, p_page: page }
  const collection = catalog || scope === 'publik'
  const { data, error } = useRead<Entry[]>(name, collection ? { ...args, p_page: 0 } : args, version, collection)
  const cross = useMemo(
    () => ({
      region: searchParams.get('wilayah') || '',
      category: searchParams.get('kategori') || '',
      date: searchParams.get('hingga') || '',
      id: searchParams.get('id') || '',
    }),
    [searchParams],
  )

  function clearLinkFilters() {
    const params = new URLSearchParams(searchParams)
    for (const key of ['wilayah', 'kategori', 'hingga', 'id']) params.delete(key)
    setSearchParams(params, { replace: true })
  }

  const refresh = () => setVersion((v) => v + 1)

  const filtered = useMemo(() => {
    if (!data) return []
    if (notifications) return data
    const q = query.trim().toLowerCase()
    return data.filter((r) => {
      if (scope === 'instansi' && (r.stage === 'Diselesaikan') !== completed) return false
      if (cross.id && r.id !== cross.id) return false
      if (cross.region && r.region?.toLowerCase() !== cross.region.toLowerCase()) return false
      if (cross.category && r.category !== cross.category) return false
      if (cross.date && !inSnapshot(r, cross.date)) return false
      if (!catalog && stageFilter !== 'Semua' && r.stage !== stageFilter) return false
      if (!q) return true
      return [r.title, r.body, r.region, r.category, r.period, r.unit]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('id')
        .includes(q)
    })
  }, [data, catalog, notifications, query, stageFilter, cross, scope, completed])

  const displayed = collection ? filtered.slice(page * 25, (page + 1) * 25) : filtered
  const selected = useMemo(() => {
    if (catalog || notifications || !displayed.length) return null
    return displayed.find((r) => r.id === selectedId) ?? displayed[0]
  }, [catalog, notifications, displayed, selectedId])

  async function copyTrackingId(idVal: string) {
    try {
      await navigator.clipboard.writeText(idVal)
      setCopiedId(idVal)
      window.setTimeout(() => setCopiedId((prev) => (prev === idVal ? '' : prev)), 2000)
    } catch {
      setCopiedId('')
    }
  }

  // Honest stepper calculation: ONLY mark stages genuinely recorded in `selected.history` with checkmarks
  const recordedStages = useMemo(() => {
    const set = new Set<string>()
    if (!selected) return set
    for (const h of selected.history) {
      if (h.kind) set.add(h.kind.trim().toLowerCase())
    }
    return set
  }, [selected])

  const hasUnrecordedPriorStages = useMemo(() => {
    if (!selected) return false
    const curIdx = STAGE_ORDER.indexOf(selected.stage as (typeof STAGE_ORDER)[number])
    if (curIdx <= 0) return false
    return STAGE_ORDER.slice(0, curIdx).some((st) => !recordedStages.has(st.toLowerCase()))
  }, [selected, recordedStages])

  return (
    <div className={catalog ? 'stack v4-live-catalog' : 'stack'}>
      {catalog && account.role === 'Administrator' && <Publish kind={scope} refresh={refresh} />}

      {Object.values(cross).some(Boolean) && (
        <div className="notice row" style={{ justifyContent: 'space-between' }}>
          <span>
            <strong>Filter aktif:</strong> {Object.values(cross).filter(Boolean).join(' · ')}
          </span>
          <button className="btn" onClick={clearLinkFilters}>
            Lepas filter tautan
          </button>
        </div>
      )}

      {scope === 'instansi' && (
        <div className="filter-chips" role="group" aria-label="Antrean instansi">
          <button type="button" className="chip-btn" aria-pressed={!completed} onClick={() => { setCompleted(false); setStageFilter('Semua'); setPage(0) }}>Aktif</button>
          <button type="button" className="chip-btn" aria-pressed={completed} onClick={() => { setCompleted(true); setStageFilter('Semua'); setPage(0) }}>Selesai</button>
          <small>Filter berlaku pada halaman wilayah yang sedang dimuat.</small>
        </div>
      )}
      <div className="filter-bar">
        {!catalog && !notifications && scope !== 'instansi' ? (
          <div className="filter-chips" role="group" aria-label="Filter tahap">
            {STAGE_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                className={'chip-btn ' + (stageFilter === st ? 'active' : '')}
                onClick={() => {
                  setStageFilter(st)
                  setPage(0)
                }}
              >
                {st}
              </button>
            ))}
          </div>
        ) : (
          <div />
        )}
        <div className="row" style={{ alignItems: 'center' }}>
          {!catalog && !notifications && (
            <>
              <div className="seg-toggle" role="group" aria-label="Mode tampilan daftar">
                <button type="button" className={!compactView ? 'active' : ''} onClick={() => setCompactView(false)}>
                  <LayoutList size={14} /> Daftar
                </button>
                <button type="button" className={compactView ? 'active' : ''} onClick={() => setCompactView(true)}>
                  <List size={14} /> Ringkas
                </button>
              </div>
              <label className="live-search">
                <Search size={15} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setPage(0)
                  }}
                  placeholder="Cari judul, wilayah, kategori…"
                  aria-label="Cari aspirasi"
                />
              </label>
            </>
          )}
          {catalog && (
            <label className="live-search">
              <Search size={15} />
              <input
                type="search"
                aria-label="Cari dalam katalog"
                placeholder="Cari judul atau isi…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(0)
                }}
              />
            </label>
          )}
          <button className="btn" onClick={refresh}>
            <RefreshCw size={15} /> Muat ulang
          </button>
        </div>
      </div>

      {!catalog && !notifications && data && data.length > 0 && (
        <section className="scope-strip" aria-label="Ringkasan cakupan daftar">
          <div className="scope-kpi">
            <small>Total Tercatat</small>
            <strong>{filtered.length}</strong>
          </div>
          <div className="scope-kpi">
            <small>Diterima / Diteruskan</small>
            <strong>{filtered.filter((r) => ['Diterima', 'Diteruskan'].includes(r.stage)).length}</strong>
          </div>
          <div className="scope-kpi">
            <small>Ditanggapi / Ditindaklanjuti</small>
            <strong>{filtered.filter((r) => ['Ditanggapi', 'Ditindaklanjuti'].includes(r.stage)).length}</strong>
          </div>
          <div className="scope-kpi">
            <small>Diselesaikan</small>
            <strong>{filtered.filter((r) => r.stage === 'Diselesaikan').length}</strong>
          </div>
        </section>
      )}

      {error ? (
        <section className="panel stack">
          <p role="alert">{error}</p>
        </section>
      ) : !data ? (
        <section className="panel stack" role="status">
          <div className="skel-line" style={{ width: '40%' }} />
          <div className="skel-line" style={{ width: '85%' }} />
          <p className="muted">Memuat data…</p>
        </section>
      ) : !filtered.length ? (
        catalog && !query ? (
          scope === 'program' ? (
            <ProgramRegister rows={[]} />
          ) : (
            <section className="v41-publication v41-publication-empty" aria-label="Koleksi informasi publik">
              <header><span>Informasi publik</span></header>
            <p className="muted">Tanggal yang ditampilkan adalah pembaruan terakhir. Sumber dapat dicantumkan dalam isi artikel.</p>
              <article>
                <h2>Belum ada informasi publik yang diterbitkan</h2>
                <p>Artikel kebijakan, ringkasan layanan, dan panduan warga akan tampil setelah diterbitkan.</p>
                <Link className="btn" to="/demo/informasi">Lihat Contoh Demo <ArrowRight size={15} /></Link>
              </article>
              <Link className="text-link" to="/dashboard">Buka Dashboard <ArrowRight size={15} /></Link>
            </section>
          )
        ) : (
          <CalmEmptyState
            icon={<Inbox size={22} />}
            title="Belum ada data pada halaman ini"
            description={
              scope === 'notifikasi'
                ? 'Pembaruan status moderasi dan tanggapan instansi atas aspirasi Anda akan tercatat otomatis di sini.'
                : 'Belum ada kiriman yang cocok dengan filter aktif pada cakupan ini.'
            }
            actions={
              query || stageFilter !== 'Semua' ? (
                <button
                  className="btn"
                  onClick={() => {
                    setQuery('')
                    setStageFilter('Semua')
                  }}
                >
                  Reset filter
                </button>
              ) : undefined
            }
          />
        )
      ) : notifications ? (
        <div className="stack">
          <section className="scope-strip" aria-label="Ringkasan notifikasi">
            <div className="scope-kpi">
              <small>Total Pembaruan</small>
              <strong>{displayed.length}</strong>
            </div>
            <div className="scope-kpi">
              <small>Tanggapan & Tindak Lanjut</small>
              <strong>
                {displayed.filter((r) => ['Ditanggapi', 'Ditindaklanjuti', 'Diselesaikan'].includes(r.kind)).length}
              </strong>
            </div>
            <div className="scope-kpi">
              <small>Keputusan Moderasi</small>
              <strong>{displayed.filter((r) => ['Diteruskan', 'disetujui', 'revisi'].includes(r.kind)).length}</strong>
            </div>
            <div className="scope-kpi">
              <small>Pembaruan Terakhir</small>
              <strong style={{ fontSize: 15 }}>
                {displayed[0] ? new Date(displayed[0].created_at).toLocaleDateString('id-ID') : '—'}
              </strong>
            </div>
          </section>
          <section className="panel tl-list">
            {displayed.map((r, i) => (
              <article key={i} className="tl-item">
                <span className="tl-dot" aria-hidden="true">
                  <Bell size={11} />
                </span>
                <div className="tl-head">
                  <div className="row" style={{ gap: 8 }}>
                    <strong>{r.title}</strong>
                    <StatusBadge value={r.kind} />
                  </div>
                  <small>
                    <Clock3 size={11} style={{ display: 'inline', verticalAlign: '-1px' }} />{' '}
                    {new Date(r.created_at).toLocaleString('id-ID')}
                  </small>
                </div>
                <p className="tl-note">{r.note}</p>
              </article>
            ))}
          </section>
        </div>
      ) : catalog ? (
        scope === 'program' ? (
          <ProgramRegister rows={displayed} />
        ) : (
          <section className="v41-publication" aria-label="Koleksi informasi publik">
            <header><span>Informasi publik</span></header>
            <p className="muted">Tanggal yang ditampilkan adalah pembaruan terakhir. Sumber dapat dicantumkan dalam isi artikel.</p>
            {displayed.map((r) => (
              <article key={r.id}>
                {r.updated_at && <time dateTime={r.updated_at}>{new Date(r.updated_at).toLocaleDateString('id-ID')}</time>}
                <h2>{cross.id ? r.title : <Link to={"/informasi?id=" + r.id}>{r.title}</Link>}</h2>
                {cross.id && <ReadingProgress articleId={r.id} />}
                <p>{r.body}</p>
              </article>
            ))}
          </section>
        )
      ) : (
        <section className={'md-grid v41-live-inbox ' + (mobileDetailOpen ? 'md-mobile-detail' : 'md-mobile-list')}>
          {/* Left Master List (34%) */}
          <div className="md-list" role="group" aria-label="Daftar aspirasi">
            <div className="v41-list-heading">Daftar aspirasi <span>{filtered.length} hasil{!collection ? " di halaman ini" : ""}</span></div>
            {displayed.map((r) => {
              const catColor = getCategoryColor(r.category)
              const isSelected = selected?.id === r.id
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-current={isSelected || undefined}
                  className={'md-item ' + (isSelected ? 'active ' : '') + (compactView ? 'is-compact' : '')}
                  onClick={() => {
                    setSelectedId(r.id)
                    setMobileDetailOpen(true)
                  }}
                >
                  <div className="md-item-head">
                    <span className="md-item-title">{r.title}</span>
                  </div>
                  {!compactView && (r.history.at(-1)?.note || r.body.length > 70) && (
                    <span className="rich-feed-body">
                      {r.history.at(-1)?.note ?? r.body.slice(0, 70) + '…'}
                    </span>
                  )}
                  <div className="md-item-meta">
                    <StatusBadge value={r.stage} />
                    {!compactView && (
                      <span className="cat-chip">
                        <i style={{ background: catColor }} />
                        {r.category}
                      </span>
                    )}
                    <span>
                      <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> {r.region}
                    </span>
                    {!compactView && r.history.length > 0 && <span>· {r.history.length} catatan</span>}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Right Detail Pane (66%) — Calm Solid White Header & Honest Stepper */}
          {selected && (
            <article className="md-detail">
              <button
                type="button"
                className="btn md-mobile-back"
                onClick={() => setMobileDetailOpen(false)}
              >
                <ArrowLeft size={15} /> Kembali ke daftar
              </button>

              <header className="case-header-calm">
                <div className="case-header-top">
                  <div className="row" style={{ gap: 8 }}>
                    <StatusBadge value={selected.stage} />
                    <StatusBadge value={selected.publication} />
                  </div>
                  <div className="case-id-compact" title={`Nomor pelacakan lengkap: ${selected.id}`}>
                    <span>ID: {selected.id.length > 14 ? selected.id.slice(0, 8) + '…' : selected.id}</span>
                    <button
                      type="button"
                      className="case-copy-btn"
                      aria-label="Salin nomor pelacakan"
                      onClick={() => void copyTrackingId(selected.id)}
                    >
                      {copiedId === selected.id ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedId === selected.id ? 'Tersalin' : 'Salin ID'}</span>
                    </button>
                  </div>
                </div>

                <h2>{selected.title}</h2>

                <div className="md-item-meta">
                  <span className="cat-chip">
                    <i style={{ background: getCategoryColor(selected.category) }} />
                    <Tag size={12} aria-hidden="true" /> {selected.category}
                  </span>
                  <span>
                    <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> {selected.region}
                  </span>
                  {rowDate(selected) && <span>· Tercatat {rowDate(selected)}</span>}
                </div>
              </header>

              {/* Honest Progress Stepper: NEVER auto-checks unrecorded prior stages */}
              <div className="stack" style={{ gap: 8 }}>
                <div className="case-stepper" aria-label="Progres tahapan layanan">
                  {STAGE_ORDER.map((st, idx) => {
                    const curIdx = STAGE_ORDER.indexOf(selected.stage as (typeof STAGE_ORDER)[number])
                    const isCurrent = st === selected.stage
                    const isRecorded = recordedStages.has(st.toLowerCase())
                    const isUnrecordedPrior = !isCurrent && !isRecorded && idx < curIdx
                    const cls = isCurrent
                      ? 'current'
                      : isRecorded
                        ? 'done'
                        : isUnrecordedPrior
                          ? 'prior-unrecorded'
                          : ''
                    return (
                      <div
                        key={st}
                        className={'case-step ' + cls}
                        title={
                          isCurrent
                            ? `Tahap saat ini: ${st}`
                            : isRecorded
                              ? `Tercatat pada linimasa: ${st}`
                              : isUnrecordedPrior
                                ? `${st}: tidak memiliki catatan riwayat terpisah`
                                : `${st}: tahap selanjutnya`
                        }
                      >
                        <i aria-hidden="true">{isRecorded && !isCurrent ? '✓' : isUnrecordedPrior ? '·' : idx + 1}</i>
                        <span>{st}</span>
                      </div>
                    )
                  })}
                </div>
                {hasUnrecordedPriorStages && (
                  <p className="muted" style={{ fontSize: 12 }}>
                    Tanda centang hanya menampilkan tahap yang memiliki catatan riwayat resmi pada linimasa di bawah.
                  </p>
                )}
              </div>

              <div className="case-body-card">
                <small className="eyebrow-tag">URAIAN ASPIRASI WARGA</small>
                <p style={{ whiteSpace: 'pre-wrap', color: 'var(--ink)', fontSize: 14.5, lineHeight: 1.7 }}>
                  {selected.body}
                </p>
              </div>

              <div className="tl-section">
                <h3>Linimasa Penanganan ({selected.history.length})</h3>
                {selected.history.length ? (
                  <div className="tl-list">
                    {selected.history.map((h, j) => (
                      <div key={j} className="tl-item">
                        <span className="tl-dot" aria-hidden="true">
                          <Check size={11} />
                        </span>
                        <div className="tl-head">
                          <StatusBadge value={h.kind} />
                          <small>{new Date(h.date).toLocaleString('id-ID')}</small>
                        </div>
                        <p className="tl-note">{h.note}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted" style={{ fontSize: 13.5 }}>
                    Belum ada catatan riwayat publik untuk aspirasi ini.
                  </p>
                )}
              </div>

              {(scope === 'moderasi' || scope === 'instansi') && (
                <Action row={selected} scope={scope} refresh={refresh} />
              )}
            </article>
          )}
        </section>
      )}

      {(page > 0 || (collection ? filtered.length > 25 : data && data.length >= 25)) && (
        <div className="row" style={{ alignItems: 'center' }}>
          <button className="btn" disabled={!page} onClick={() => setPage(page - 1)}>
            Sebelumnya
          </button>
          <span>Halaman {page + 1}</span>
          <button
            className="btn"
            disabled={collection ? (page + 1) * 25 >= filtered.length : !data || data.length < 25}
            onClick={() => setPage(page + 1)}
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  )
}
