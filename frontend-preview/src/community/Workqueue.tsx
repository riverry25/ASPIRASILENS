import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, ChevronRight, ClipboardCheck, Flag, Inbox, MessageSquare, ShieldCheck } from 'lucide-react'
import { usePreview } from '../state'
import { programs } from '../research/catalog'
import {
  counts,
  formatDate,
  hasPersonalData,
  institutionItems,
  institutionRegion,
  moderate,
  nextStatus,
  respond,
  type Publication
} from './data'
import { Empty, PanelTitle, SearchField, SelectField, StatusTag, Timeline } from './parts'
const decisions: { label: string; value: Publication }[] = [
  { label: 'Setujui publikasi', value: 'Publik' },
  { label: 'Minta revisi', value: 'Revisi' },
  { label: 'Tolak', value: 'Ditolak' },
  { label: 'Eskalasi', value: 'Eskalasi' }
]
export default function Workqueue({ moderation = false }: { moderation?: boolean }) {
  const { items, setItems, role, notify, log } = usePreview()
  const [id, setId] = useState(''),
    [query, setQuery] = useState(''),
    [reason, setReason] = useState(''),
    [error, setError] = useState(''),
    [decision, setDecision] = useState<Publication>('Publik'),
    [tab, setTab] = useState('Antrean'),
    [size, setSize] = useState(12)
  const [stageFilter, setStageFilter] = useState('')
  const scoped = moderation ? items : institutionItems(items)
  const queue = scoped.filter((a) =>
    moderation ? ['Menunggu', 'Eskalasi'].includes(a.publication) : a.status !== 'Diselesaikan'
  )
  const reviewed = scoped.filter((a) =>
    moderation
      ? a.history.some((e) => ['Moderator', 'Administrator'].includes(e.actor))
      : a.history.some(
          (e) => e.actor === 'Unit layanan demo' && ['Ditanggapi', 'Ditindaklanjuti', 'Diselesaikan'].includes(e.title)
        )
  )
  const group = tab === 'Antrean' ? queue : reviewed
  const groupValue = (a: (typeof items)[number]) => (moderation ? a.publication : a.status)
  const groups = Array.from(new Set(group.map(groupValue)))
  const list = group.filter(
    (a) =>
      (!stageFilter || groupValue(a) === stageFilter) &&
      (a.title + ' ' + a.id + ' ' + a.region).toLowerCase().includes(query.toLowerCase().trim())
  )
  const selected = list.find((a) => a.id === id) ?? list[0]
  function resetInput() {
    setReason('')
    setError('')
    setDecision('Publik')
  }
  function process() {
    if (!selected) return
    if (reason.trim().length < 8 || hasPersonalData(reason)) {
      setError('Tuliskan alasan atau tanggapan sedikitnya 8 karakter tanpa informasi kontak.')
      return
    }
    try {
      const updated = moderation ? moderate(selected, decision, reason, role) : respond(selected, reason, role)
      setItems((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
      log(updated.id + ' · ' + (moderation ? updated.publication : updated.status))
      notify(moderation ? 'Keputusan moderasi dicatat' : 'Tanggapan instansi dicatat')
      resetInput()
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const breakdown = counts(queue, moderation ? 'region' : 'category')
  return (
    <div className="cm cm-flow">
      <section className="cm-dark-feature">
        <div>
          <span className="cm-overline">
            {moderation ? <ShieldCheck size={16} /> : <Inbox size={16} />}{' '}
            {moderation ? 'Meja peninjauan' : 'Unit Layanan Bandung · instansi fiktif'}
          </span>
          <h2>
            {queue.length} aspirasi {moderation ? 'menunggu peninjauan' : 'dalam penanganan'}
          </h2>
          <p>
            {moderation
              ? 'Tinjau privasi dan kelayakan publikasi setiap kiriman. Kritik dapat dipublikasikan.'
              : 'Lingkup simulasi mencakup aspirasi publik di ' + institutionRegion + '.'}
          </p>
        </div>
        {moderation ? <ClipboardCheck size={48} strokeWidth={1.2} /> : <MessageSquare size={48} strokeWidth={1.2} />}
      </section>
      <div className="cm-work">
        <aside className="panel cm-panel">
          <PanelTitle title={moderation ? 'Daftar peninjauan' : 'Aspirasi wilayah'} />
          <div className="cm-pills">
            {['Antrean', 'Riwayat'].map((t) => (
              <button
                key={t}
                className={'cm-chip ' + (t === tab ? 'selected' : '')}
                onClick={() => {
                  setStageFilter('')
                  setTab(t)
                  setId('')
                  setSize(12)
                  resetInput()
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <SearchField
            label="Cari di daftar"
            value={query}
            change={(v) => {
              setQuery(v)
              setSize(12)
              resetInput()
            }}
          />
          <SelectField
            label={moderation ? 'Status publikasi' : 'Status penanganan'}
            value={stageFilter}
            options={groups}
            change={(v) => {
              setStageFilter(v)
              setId('')
              setSize(12)
              resetInput()
            }}
          />
          <p className="cm-queue-count">{list.length} rekaman dalam pilihan</p>
          {list.slice(0, size).map((a) => (
            <button
              className={'cm-queue-row ' + (a.id === selected?.id ? 'selected' : '')}
              key={a.id}
              onClick={() => {
                setId(a.id)
                resetInput()
              }}
            >
              <span>
                <small>
                  {a.id} · {a.region}
                </small>
                <strong>{a.title}</strong>
                <StatusTag value={moderation ? a.publication : a.status} />
              </span>
              <ChevronRight size={15} />
            </button>
          ))}
          {list.length > size && (
            <button className="cm-text" onClick={() => setSize(size + 12)}>
              Tampilkan lebih banyak
            </button>
          )}
          {!list.length && <Empty message="Daftar ini kosong." />}
        </aside>
        <section className="panel cm-panel">
          {selected ? (
            <>
              <span className="cm-overline">
                {selected.id} · {formatDate(selected.date)}
              </span>
              <h2>{selected.title}</h2>
              <div className="cm-pills">
                <StatusTag value={selected.status} />
                <span className="tag">{selected.category}</span>
              </div>
              <div className="cm-review-evidence">
                <div>
                  <strong className="cm-overline">Naskah kiriman</strong>
                  <p className="cm-body">{selected.body}</p>
                </div>
                {moderation && (
                  <div className="cm-callout">
                    <Flag size={18} />
                    <div>
                      <b>Pemeriksaan awal simulasi</b>
                      <p>
                        {hasPersonalData(selected.body + ' ' + selected.title)
                          ? 'Pola kontak terdeteksi. Minta revisi sebelum publikasi.'
                          : 'Pola kontak belum terdeteksi. Periksa relevansi dan lampiran secara manual.'}{' '}
                        Indikator spam: {/(.)\1{7,}/.test(selected.body) ? 'perlu ditinjau' : 'tidak terdeteksi'}.
                      </p>
                    </div>
                  </div>
                )}
              </div>
              {tab === 'Antrean' && (
                <form
                  className="cm-review-form"
                  onSubmit={(e) => {
                    e.preventDefault()
                    process()
                  }}
                >
                  <h3>{moderation ? 'Keputusan peninjau' : 'Tanggapan instansi simulasi'}</h3>
                  {moderation ? (
                    <SelectField
                      label="Tindakan moderasi"
                      value={decisions.find((x) => x.value === decision)!.label}
                      change={(v) => setDecision(decisions.find((x) => x.label === v)!.value)}
                      options={decisions.map((x) => x.label)}
                      all={false}
                    />
                  ) : (
                    <p>
                      Setelah dicatat, status menjadi <strong>{nextStatus(selected.status)}</strong>.
                    </p>
                  )}
                  <label className="cm-input">
                    {moderation ? 'Alasan keputusan' : 'Catatan tanggapan atau bukti tindak lanjut'}
                    <textarea
                      value={reason}
                      rows={3}
                      maxLength={800}
                      placeholder={
                        moderation
                          ? 'Jelaskan dasar keputusan sesuai kebijakan konten.'
                          : 'Tuliskan tindak lanjut dalam skenario ini.'
                      }
                      onChange={(e) => {
                        setReason(e.target.value)
                        setError('')
                      }}
                    />
                  </label>
                  {error && (
                    <p className="cm-error" role="alert">
                      {error}
                    </p>
                  )}
                  <button className="btn primary" type="submit">
                    <Check size={16} />
                    {moderation ? 'Simpan keputusan' : 'Catat tanggapan'}
                  </button>
                </form>
              )}
              <h3>Riwayat penanganan</h3>
              <Timeline item={selected} />
            </>
          ) : (
            <Empty message="Belum ada aspirasi terpilih." />
          )}
        </section>
      </div>
      <div className="cm-two">
        <section className="panel cm-panel">
          <PanelTitle
            title={moderation ? 'Wilayah dalam antrean' : 'Kategori dalam lingkup'}
            note={queue.length + ' aspirasi aktif'}
          />
          <dl className="cm-dl">
            {breakdown.map((x) => (
              <div key={x.name}>
                <dt>{x.name}</dt>
                <dd>{x.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="panel cm-panel">
          <PanelTitle title={moderation ? 'Pedoman keputusan' : 'Program wilayah'} />
          {moderation ? (
            <>
              <p>
                Periksa informasi kontak, duplikasi berulang, dan bukti yang disertakan. Catat alasan ketika menahan atau
                menolak kiriman.
              </p>
              <Link className="cm-text" to="/demo/transparansi">
                Kebijakan moderasi <ArrowRight size={14} />
              </Link>
            </>
          ) : (
            programs
              .filter((p) => p.region === institutionRegion)
              .map((p) => (
                <Link className="cm-line-link" key={p.id} to={'/demo/program?id=' + p.id}>
                  {p.title}
                  <ArrowRight size={15} />
                </Link>
              ))
          )}
        </section>
      </div>
    </div>
  )
}
