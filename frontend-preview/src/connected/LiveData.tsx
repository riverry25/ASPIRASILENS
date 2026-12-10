import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  Check,
  Clock3,
  FileText,
  Inbox,
  Landmark,
  LayoutList,
  List,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react'
import { readCollection } from './readCollection'
import { inSnapshot } from './geoData'
import { getCategoryColor, STAGE_ORDER } from '../styles/tokens'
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
          <section className="empty-showcase">
            <div className="empty-hero-v3">
              <div>
                <span className="stn-kicker">
                  {scope === 'program' ? <Landmark size={14} /> : <FileText size={14} />}{' '}
                  {scope === 'program' ? 'PEMANTAUAN PROGRAM PEMERINTAH' : 'MEJA REDAKSI INFORMASI PUBLIK'}
                </span>
                <h3>Belum ada {scope === 'program' ? 'program' : 'artikel'} diterbitkan di database</h3>
                <p>
                  {scope === 'program'
                    ? 'Program pemerintah akan muncul secara otomatis di halaman ini begitu Administrator menerbitkannya lengkap dengan target, realisasi, satuan capaian, dan periode.'
                    : 'Artikel kebijakan, ringkasan layanan, dan edukasi publik bersumber akan tampil di sini begitu diterbitkan oleh Administrator.'}
                </p>
              </div>
              <div className="row">
                <Link className="btn primary" to="/terhubung/dashboard">
                  Buka Command Center <ArrowRight size={15} />
                </Link>
                <Link className="btn" to={scope === 'program' ? '/program' : '/informasi'}>
                  Lihat Contoh Demo
                </Link>
              </div>
            </div>
            <div className="empty-blueprint-grid">
              {(scope === 'program'
                ? [
                    ['STRUKTUR INDIKATOR', 'Target & Realisasi Terukur', 'Setiap program wajib mencantumkan angka target, capaian terkini, dan satuan unit yang jelas.'],
                    ['BUKTI & PROVENANCE', 'Sumber & Periode Terverifikasi', 'Progres realisasi disandingkan dengan periode pemantauan dan catatan pemeriksaan lapangan.'],
                    ['SUARA TERDAMPAK', 'Tersambung ke Aspirasi Warga', 'Aspirasi masyarakat pada wilayah dan kategori yang sama dapat dibaca berdampingan secara terpisah.'],
                  ]
                : [
                    ['PROVENANCE JELAS', 'Artikel & Ringkasan Bersumber', 'Memisahkan fakta terverifikasi, informasi program, dan panduan edukasi partisipasi warga.'],
                    ['HAK KOREKSI', 'Transparansi Tanggal & Revisi', 'Setiap publikasi mencatat tanggal terbit dan pembaruan agar pembaca dapat menelusuri konteksnya.'],
                    ['INTEGRASI DATA', 'Terhubung ke Peta & Program', 'Pembaca dapat melompat langsung dari artikel ke dashboard wilayah atau rincian program terkait.'],
                  ]
              ).map(([k, t, p]) => (
                <article key={t} className="empty-blueprint-card">
                  <small>{k}</small>
                  <strong>{t}</strong>
                  <p>{p}</p>
                </article>
              ))}
            </div>
          </section>
        ) : (
          <section className="empty-box">
            <span className="empty-icon" aria-hidden="true">
              <Inbox size={20} />
            </span>
            <strong>Belum ada data pada halaman ini.</strong>
            <p className="muted" style={{ maxWidth: 460 }}>
              {scope === 'notifikasi'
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
                  <strong>
                    {r.title} · <span className={'st-pill ' + stageTone(r.kind)}>{r.kind}</span>
                  </strong>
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
        <section className={scope === 'artikel' ? 'catalog-grid editorial-list' : 'catalog-grid program-register'}>
          {displayed.map((r) => {
            const pct =
              scope === 'program' && r.target && r.target > 0 ? Math.round(((r.realized ?? 0) / r.target) * 100) : null
            return (
              <article key={r.id} className="spotlight-card">
                <div
                  className="spotlight-banner"
                  style={{ '--spot-accent': scope === 'program' ? '#059669' : '#2563EB' } as React.CSSProperties}
                >
                  <span className="spotlight-icon">
                    {scope === 'program' ? <Landmark size={18} /> : <FileText size={18} />}
                  </span>
                  <span className="spotlight-pill">
                    {r.period || (r.updated_at ? new Date(r.updated_at).toLocaleDateString('id-ID') : 'Terbit')}
                  </span>
                </div>
                <div className="spotlight-body">
                  <small>{scope === 'program' ? 'PROGRAM PEMERINTAH' : 'INFORMASI PUBLIK'}</small>
                  <strong style={{ fontSize: 19 }}>{r.title}</strong>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{r.body}</p>
                  {scope === 'program' && pct !== null && (
                    <div className="stack" style={{ gap: 6, marginTop: 8 }}>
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
                </div>
              </article>
            )
          })}
        </section>
      ) : (
        <section className="md-grid">
          <div className="md-list" role="list" aria-label="Daftar aspirasi">
            {displayed.map((r) => {
              const catColor = getCategoryColor(r.category)
              return (
                <button
                  key={r.id}
                  type="button"
                  className={'md-item ' + (selected?.id === r.id ? 'active ' : '') + (compactView ? 'is-compact' : '')}
                  style={{ borderLeftColor: selected?.id === r.id ? 'var(--action)' : catColor }}
                  onClick={() => setSelectedId(r.id)}
                >
                  <span className="md-item-title">{r.title}</span>
                  {!compactView && (r.history.at(-1)?.note || r.body.length > 70) && (
                    <span className="rich-feed-body">
                      {r.history.at(-1)?.note ?? r.body.slice(0, 70) + '…'}
                    </span>
                  )}
                  <div className="md-item-meta">
                    <span className={'st-pill ' + stageTone(r.stage)}>{r.stage}</span>
                    {!compactView && (
                      <span className="cat-chip">
                        <i style={{ background: catColor }} />
                        {r.category}
                      </span>
                    )}
                    <span>
                      <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> {r.region}
                    </span>
                    {!compactView && r.history.length > 0 && <span>· {r.history.length} linimasa</span>}
                  </div>
                </button>
              )
            })}
          </div>

          {selected && (
            <article className="md-detail">
              <div className="case-banner">
                <div className="case-banner-top">
                  <span className="stn-kicker">
                    <Sparkles size={13} /> BERKAS ASPIRASI TERLACAK
                  </span>
                  <span className="case-track-pill">Nomor pelacakan {selected.id}</span>
                </div>
                <h2>{selected.title}</h2>
                <div className="md-item-meta" style={{ color: '#cbd5e1' }}>
                  <span className={'st-pill ' + stageTone(selected.stage)}>{selected.stage}</span>
                  <span className={'st-pill ' + stageTone(selected.publication)}>{selected.publication}</span>
                  <span className="cat-chip" style={{ color: '#f8fafc' }}>
                    <i style={{ background: getCategoryColor(selected.category) }} />
                    <Tag size={12} /> {selected.category}
                  </span>
                  <span>
                    <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> {selected.region}
                  </span>
                </div>
              </div>

              <div className="case-stepper" aria-label="Progres tahapan layanan">
                {STAGE_ORDER.map((st, idx) => {
                  const curIdx = STAGE_ORDER.indexOf(selected.stage as (typeof STAGE_ORDER)[number])
                  const state = idx < curIdx ? 'done' : idx === curIdx ? 'current' : ''
                  return (
                    <div key={st} className={'case-step ' + state}>
                      <i>{idx < curIdx ? '✓' : idx + 1}</i>
                      <span>{st}</span>
                    </div>
                  )
                })}
              </div>

              <div className="preview-live-card" style={{ borderLeftColor: getCategoryColor(selected.category) }}>
                <small style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--action)' }}>
                  URAIAN ASPIRASI WARGA
                </small>
                <p style={{ whiteSpace: 'pre-wrap', color: 'var(--ink)', fontSize: 14.5 }}>{selected.body}</p>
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
