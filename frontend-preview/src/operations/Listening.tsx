import { useEffect, useRef, useState } from 'react'
import { Database, Download, FileClock, ListFilter, MessageSquareText, Pause, Play, Radio } from 'lucide-react'
import { useMemory, usePreview } from '../state'
import { initialSources, nextComment, sampleComments, type CommentItem, type ManagedRecord } from './services'
import { Empty, Metric, Section } from './parts'
import { DistributionPlot } from './Presentation'

export default function Listening() {
  const { log, notify } = usePreview()
  const [sources] = useMemory<ManagedRecord[]>('op:sources', initialSources)
  const [rows, setRows] = useMemory<CommentItem[]>('op:comments', sampleComments)
  const [paused, setPaused] = useMemory<string[]>('op:paused-sources', [])
  const [selected, setSelected] = useState('Semua')
  const [topic, setTopic] = useState('Semua')
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const current = sources.find((x) => x.id === selected)
  const activeSource = current ?? sources.find((x) => !paused.includes(x.id))
  const filtered = rows.filter(
    (x) =>
      (selected === 'Semua' || x.source === selected) &&
      (topic === 'Semua' || x.topic === topic) &&
      x.text.toLowerCase().includes(query.trim().toLowerCase())
  )
  const topics = Array.from(new Set(rows.map((x) => x.topic)))
  function ingest() {
    if (!activeSource || busy || paused.includes(activeSource.id)) return
    const source = activeSource.id
    setBusy(true)
    timer.current = window.setTimeout(() => {
      setRows((prev) => [nextComment(source, prev), ...prev])
      log('Satu komentar sintetis ditambahkan ke sumber ' + source)
      notify('Satu komentar simulasi ditambahkan.')
      setBusy(false)
    }, 400)
  }
  return (
    <div className="op-workspace">
      <div className="op-banner">
        <div className="op-banner-icon">
          <Radio />
        </div>
        <div>
          <h2>Pemantauan Percakapan Publik</h2>
          <p>Telusuri topik percakapan dan sumbernya dalam aliran komentar simulasi.</p>
        </div>
      </div>
      <div className="op-metrics">
        <Metric name="Sumber terdaftar" value={sources.length} caption="Registri sumber sintetis" />
        <Metric name="Komentar" value={rows.length} caption="Terpisah dari aspirasi warga" />
        <Metric name="Topik percakapan" value={topics.length} caption="Label dari fixture komentar" />
      </div>
      <div className="op-listen-grid">
        <aside className="op-listen-aside">
          <Section title="Kanal sumber" kicker="SOURCE MANAGER">
            <button className={'op-source ' + (selected === 'Semua' ? 'selected' : '')} onClick={() => setSelected('Semua')}>
              <Radio size={18} />
              <span>
                Semua sumber<small>{sources.length} kanal</small>
              </span>
            </button>
            {sources.map((source) => (
              <button
                key={source.id}
                className={'op-source ' + (source.id === selected ? 'selected' : '')}
                onClick={() => setSelected(source.id)}
              >
                <MessageSquareText size={18} />
                <span>
                  {source.name}
                  <small>
                    {source.description} · {paused.includes(source.id) ? 'Dijeda' : 'Simulasi'}
                  </small>
                </span>
              </button>
            ))}
          </Section>
          <Section title="Distribusi kanal">
            <DistributionPlot
              rows={sources.map((s) => ({ name: s.name, count: rows.filter((r) => r.source === s.id).length }))}
            />
          </Section>
          <Section title="Provenance">
            <dl className="op-definition">
              <dt>Asal</dt>
              <dd>Fixture tulisan lokal</dd>
              <dt>Izin penggunaan</dt>
              <dd>Demonstrasi antarmuka</dd>
              <dt>Retensi</dt>
              <dd>Perubahan hanya selama sesi</dd>
              <dt>Integrasi YouTube</dt>
              <dd>Belum terhubung</dd>
            </dl>
          </Section>
        </aside>
        <div>
          <Section title={current?.name ?? 'Penjelajah komentar'} kicker="SOCIAL LISTENING" action={<Database size={20} />}>
            <div className="op-digest">
              <div>
                <small>INGESTION PREVIEW</small>
                <p>{activeSource ? 'Tambahkan contoh dari ' + activeSource.name + '.' : 'Pilih sumber yang tersedia.'}</p>
              </div>
              <button
                className="btn primary"
                disabled={!activeSource || paused.includes(activeSource.id) || busy}
                onClick={ingest}
              >
                <Download size={15} />
                {busy ? 'Memuat contoh…' : 'Simulasikan impor'}
              </button>
            </div>
            {current && (
              <button
                className="op-text-action"
                onClick={() => {
                  setPaused((old) =>
                    old.includes(current.id) ? old.filter((id) => id !== current.id) : [...old, current.id]
                  )
                  log('Status simulasi sumber ' + current.id + ' diubah')
                }}
              >
                {paused.includes(current.id) ? <Play size={14} /> : <Pause size={14} />}{' '}
                {paused.includes(current.id) ? 'Aktifkan sumber' : 'Jeda sumber'}
              </button>
            )}
            <details className="op-topic-explorer">
              <summary>Telusuri distribusi topik</summary>
              <DistributionPlot
                value={topic}
                choose={(name) => setTopic(topic === name ? 'Semua' : name)}
                rows={topics.map((name) => ({
                  name,
                  count: rows.filter((r) => (selected === 'Semua' || r.source === selected) && r.topic === name).length
                }))}
              />
            </details>
            <div className="op-filters">
              <label className="field">
                Cari komentar
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Kata dalam komentar"
                />
              </label>
              <label className="field">
                Topik
                <select aria-label="Topik" value={topic} onChange={(e) => setTopic(e.target.value)}>
                  <option>Semua</option>
                  {topics.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="op-label-line">
              <ListFilter size={15} />
              {filtered.length} komentar ditemukan
            </div>
            {filtered.length ? (
              filtered.map((c) => (
                <article key={c.id} className="op-comment">
                  <div>
                    <span className="op-tag">{c.topic}</span>
                    <small>{c.date}</small>
                  </div>
                  <p>{c.text}</p>
                  <footer>
                    {sources.find((s) => s.id === c.source)?.name ?? c.source} · {c.id}
                  </footer>
                </article>
              ))
            ) : (
              <Empty>Belum ada komentar untuk pilihan ini. Coba topik atau sumber lain.</Empty>
            )}
          </Section>
          <div className="op-technical-note">
            <FileClock />
            <p>
              Sumber dan komentar bersifat sintetis. Penggunaan data eksternal untuk analitik atau pelatihan memerlukan
              pemeriksaan izin, kebijakan sumber, dan retensi.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
