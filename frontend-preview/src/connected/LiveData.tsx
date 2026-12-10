import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bell, Check, Inbox, LayoutList, List, MapPin, RefreshCw, Search, Tag } from 'lucide-react'
import { readCollection } from './readCollection'
import { inSnapshot } from './geoData'
import { getCategoryColor } from '../styles/tokens'
import { rpc, message, type Account, type Row, type Article } from './api'

export function useRead<T>(name: string, args: Record<string, unknown>, version: number, collection = false) {
  const [result, setResult] = useState<{ data?: T; error?: string }>({})
  const key = JSON.stringify(args)
  useEffect(() => {
    let active = true
    setResult({})
    const pending = collection
      ? (readCollection(name, JSON.parse(key), () => active) as Promise<T>)
      : rpc<T>(name, JSON.parse(key))
    pending
      .then((data) => {
        if (active) setResult({ data })
      })
      .catch((err) => {
        if (active) setResult({ error: message(err) })
      })
    return () => {
      active = false
    }
  }, [name, key, version, collection])
  return result
}

export function useAllPublic(version: number) {
  return useRead<Row[]>('al_list', { p_scope: 'publik' }, version, true)
}

export function stageTone(value: string) {
  const v = value.toLowerCase()
  if (v === 'diselesaikan' || v === 'disetujui') return 'ok'
  if (v === 'ditanggapi' || v === 'ditindaklanjuti') return 'info'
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
          <>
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
          </>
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

export function LiveData({ scope, account }: { scope: string; account: Account }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = useState(0),
    [version, setVersion] = useState(0),
    [query, setQuery] = useState(''),
    [stageFilter, setStageFilter] = useState(() => searchParams.get('tahap') || 'Semua'),
    [compactView, setCompactView] = useState(false),
    [selectedId, setSelectedId] = useState<string | null>(searchParams.get('id'))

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
  }, [data, catalog, notifications, query, stageFilter, cross])

  const displayed = collection ? filtered.slice(page * 25, (page + 1) * 25) : filtered
  const selected = useMemo(() => {
    if (!displayed.length) return null
    return displayed.find((r) => r.id === selectedId) ?? displayed[0]
  }, [displayed, selectedId])

  return (
    <div className="stack">
      {catalog && account.role === 'Administrator' && <Publish kind={scope} refresh={refresh} />}

      {Object.values(cross).some(Boolean) && (
        <div className="row">
          <strong>Filter aktif</strong>
          <span>{Object.values(cross).filter(Boolean).join(' · ')}</span>
          <button className="btn" onClick={clearLinkFilters}>
            Lepas filter tautan
          </button>
        </div>
      )}
      <div className="filter-bar">
        {!catalog && !notifications ? (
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
                <Search size={16} />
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
              <Search size={16} />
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
        <section className="empty-box">
          <span className="empty-icon" aria-hidden="true">
            <Inbox size={20} />
          </span>
          <strong>Belum ada data pada halaman ini.</strong>
          <p className="muted" style={{ maxWidth: 460 }}>
            {scope === 'program'
              ? 'Program pemerintah akan muncul di sini setelah diterbitkan oleh Administrator lengkap dengan target, realisasi, satuan, dan periode.'
              : scope === 'artikel'
                ? 'Artikel dan informasi publik akan muncul di sini setelah diterbitkan oleh Administrator.'
                : scope === 'notifikasi'
                  ? 'Pembaruan status moderasi dan tanggapan instansi atas aspirasi Anda akan tercatat otomatis di sini.'
                  : 'Belum ada kiriman yang cocok dengan filter aktif pada cakupan ini.'}
          </p>
          {query || stageFilter !== 'Semua' ? (
            <button
              className="btn"
              onClick={() => {
                setQuery('')
                setStageFilter('Semua')
              }}
            >
              Reset filter
            </button>
          ) : null}
        </section>
      ) : notifications ? (
        <section className="panel tl-list">
          {displayed.map((r, i) => (
            <article key={i} className="tl-item">
              <span className="tl-dot" aria-hidden="true">
                <Bell size={11} />
              </span>
              <div className="tl-head">
                <strong>
                  {r.title} · <span className={'st-pill ' + stageTone(r.kind)}>{r.kind}</span>
                </strong>
                <small>{new Date(r.created_at).toLocaleString('id-ID')}</small>
              </div>
              <p className="tl-note">{r.note}</p>
            </article>
          ))}
        </section>
      ) : catalog ? (
        <section className={scope === 'artikel' ? 'catalog-grid editorial-list' : 'catalog-grid program-register'}>
          {displayed.map((r) => {
            const pct =
              scope === 'program' && r.target && r.target > 0 ? Math.round(((r.realized ?? 0) / r.target) * 100) : null
            return (
              <article key={r.id} className="panel stack">
                <div className="md-item-meta">
                  <span className="st-pill info">
                    {scope === 'program' ? 'Program Pemerintah' : 'Informasi Publik'}
                  </span>
                  {r.period && <span>{r.period}</span>}
                  {r.updated_at && <span>· {new Date(r.updated_at).toLocaleDateString('id-ID')}</span>}
                </div>
                <h3>{r.title}</h3>
                <p style={{ whiteSpace: 'pre-wrap' }} className="muted">
                  {r.body}
                </p>
                {scope === 'program' && pct !== null && (
                  <div className="stack" style={{ gap: 6 }}>
                    <div className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                      <span>
                        Realisasi {r.realized} dari target {r.target} {r.unit}
                      </span>
                      <strong>{pct}%</strong>
                    </div>
                    <div className="prog-track">
                      <div className="prog-fill" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </section>
      ) : (
        <section className="md-grid">
          <div className="md-list" role="list" aria-label="Daftar aspirasi">
            {displayed.map((r) => (
              <button
                key={r.id}
                type="button"
                className={'md-item ' + (selected?.id === r.id ? 'active ' : '') + (compactView ? 'is-compact' : '')}
                onClick={() => setSelectedId(r.id)}
              >
                <span className="md-item-title">{r.title}</span>
                <div className="md-item-meta">
                  <span className={'st-pill ' + stageTone(r.stage)}>{r.stage}</span>
                  {!compactView && (
                    <span className="cat-chip">
                      <i style={{ background: getCategoryColor(r.category) }} />
                      {r.category}
                    </span>
                  )}
                  <span>
                    <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> {r.region}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {selected && (
            <article className="md-detail">
              <div className="md-detail-head">
                <div className="stack" style={{ gap: 6 }}>
                  <h2>{selected.title}</h2>
                  <div className="md-item-meta">
                    <span className={'st-pill ' + stageTone(selected.stage)}>{selected.stage}</span>
                    <span className={'st-pill ' + stageTone(selected.publication)}>{selected.publication}</span>
                    <span className="cat-chip">
                      <i style={{ background: getCategoryColor(selected.category) }} />
                      <Tag size={12} /> {selected.category}
                    </span>
                    <span>
                      <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> {selected.region}
                    </span>
                  </div>
                </div>
                <span className="md-track">Nomor pelacakan {selected.id}</span>
              </div>

              <p style={{ whiteSpace: 'pre-wrap' }}>{selected.body}</p>

              <div className="tl-section">
                <h3>Linimasa Penanganan</h3>
                {selected.history.length ? (
                  <div className="tl-list">
                    {selected.history.map((h, j) => (
                      <div key={j} className="tl-item">
                        <span className="tl-dot" aria-hidden="true">
                          <Check size={11} />
                        </span>
                        <div className="tl-head">
                          <strong>{h.kind}</strong>
                          <small>{new Date(h.date).toLocaleString('id-ID')}</small>
                        </div>
                        <p className="tl-note">{h.note}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted">Belum ada catatan riwayat publik.</p>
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
