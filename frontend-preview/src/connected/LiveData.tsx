import { useEffect, useState, type FormEvent } from 'react'
import { rpc, message, type Account, type Row, type Article } from './api'

export function useRead<T>(name: string, args: Record<string, unknown>, version: number) {
  const [result, setResult] = useState<{ data?: T; error?: string }>({})
  const key = JSON.stringify(args)
  useEffect(() => {
    let active = true
    setResult({})
    rpc<T>(name, JSON.parse(key))
      .then((data) => {
        if (active) setResult({ data })
      })
      .catch((err) => {
        if (active) setResult({ error: message(err) })
      })
    return () => {
      active = false
    }
  }, [name, key, version])
  return result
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
    try {
      await rpc('al_action', { p_id: row.id, p_action: fields.get('action'), p_note: fields.get('note') })
      refresh()
    } catch (err) {
      setNote(message(err))
    } finally {
      setBusy(false)
    }
  }
  return choices.length ? (
    <form className="stack" onSubmit={submit}>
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
        <textarea required minLength={8} maxLength={1500} name="note" />
      </label>
      <button disabled={busy} className="btn primary">
        Catat tindakan
      </button>
      <p role="status">{note}</p>
    </form>
  ) : null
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
      <summary>Terbitkan {kind}</summary>
      <form onSubmit={submit} className="stack">
        <label className="field">
          Judul
          <input name="title" required minLength={3} maxLength={160} />
        </label>
        <label className="field">
          Isi dan sumber informasi
          <textarea name="body" required minLength={10} maxLength={8000} />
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
        <p role="status">{notice}</p>
      </form>
    </details>
  )
}
type Entry = Row & Article & { kind: string; note: string; total: number; created_at: string }
export function LiveData({ scope, account }: { scope: string; account: Account }) {
  const [page, setPage] = useState(0),
    [version, setVersion] = useState(0)
  const catalog = scope === 'artikel' || scope === 'program',
    stats = scope === 'dashboard',
    notifications = scope === 'notifikasi'
  const name = stats ? 'al_dashboard' : notifications ? 'al_notifications' : catalog ? 'al_content' : 'al_list'
  const args = stats
    ? {}
    : notifications
      ? { p_page: page }
      : catalog
        ? { p_kind: scope, p_page: page }
        : { p_scope: scope, p_page: page }
  const { data, error } = useRead<Entry[]>(name, args, version)
  const refresh = () => setVersion((v) => v + 1)
  return (
    <div className="stack">
      {catalog && account.role === 'Administrator' && <Publish kind={scope} refresh={refresh} />}
      <section className="panel stack">
        <div className="row">
          <button className="btn" onClick={refresh}>
            Muat ulang
          </button>
        </div>
        {error ? (
          <p role="alert">{error}</p>
        ) : !data ? (
          <p role="status">Memuat data…</p>
        ) : !data.length ? (
          <p>Belum ada data pada halaman ini.</p>
        ) : stats ? (
          <>
            <h2>{data.reduce((sum, r) => sum + Number(r.total), 0)} aspirasi publik</h2>
            {data.map((r) => (
              <p key={r.stage}>
                {r.stage} · {r.total}
              </p>
            ))}
          </>
        ) : (
          data.map((r, i) =>
            notifications ? (
              <article key={i}>
                <h3>{r.title}</h3>
                <p>
                  {r.kind} · {r.note}
                </p>
                <small>{new Date(r.created_at).toLocaleString('id-ID')}</small>
              </article>
            ) : (
              <details key={r.id}>
                <summary>
                  <strong>{r.title}</strong>
                  {!catalog && ' · ' + r.region + ' · ' + r.publication}
                </summary>
                <div className="stack">
                  <p style={{ whiteSpace: 'pre-wrap' }}>{r.body}</p>
                  {scope === 'program' && (
                    <p>
                      {r.period} · Realisasi {r.realized} dari target {r.target} {r.unit}
                    </p>
                  )}
                  {!catalog && (
                    <>
                      <p>
                        {r.category} · {r.stage}
                      </p>
                      <small>Nomor pelacakan {r.id}</small>
                      {r.history.map((h, j) => (
                        <div key={j}>
                          <strong>{h.kind}</strong>
                          <p>{h.note}</p>
                          <small>{new Date(h.date).toLocaleString('id-ID')}</small>
                        </div>
                      ))}
                      {(scope === 'moderasi' || scope === 'instansi') && (
                        <Action row={r} scope={scope} refresh={refresh} />
                      )}
                    </>
                  )}
                </div>
              </details>
            ),
          )
        )}
        {!stats && (
          <div className="row">
            <button className="btn" disabled={!page} onClick={() => setPage(page - 1)}>
              Sebelumnya
            </button>
            <span>Halaman {page + 1}</span>
            <button className="btn" disabled={!data || data.length < 25} onClick={() => setPage(page + 1)}>
              Berikutnya
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
