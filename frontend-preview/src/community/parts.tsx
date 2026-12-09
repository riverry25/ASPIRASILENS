import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowRight, ChevronRight, FileText, ListFilter, MapPin, Search, X } from 'lucide-react'
import { formatDate, similarItems, type Aspiration } from './data'
export function SelectField({
  label,
  value,
  options,
  change,
  all = true,
}: {
  label: string
  value: string
  options: readonly string[]
  change: (v: string) => void
  all?: boolean
}) {
  return (
    <label className="cm-select">
      <span>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
        {all && <option value="">Semua</option>}
        {options.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  )
}
export function SearchField({
  value,
  change,
  label = 'Cari aspirasi',
}: {
  value: string
  change: (v: string) => void
  label?: string
}) {
  return (
    <label className="cm-search">
      <Search size={17} />
      <input
        aria-label={label}
        placeholder={label + '…'}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      {value && (
        <button type="button" aria-label="Hapus pencarian" onClick={() => change('')}>
          <X size={16} />
        </button>
      )}
    </label>
  )
}
export function Empty({
  message = 'Tidak ada aspirasi untuk pilihan ini.',
  children,
}: {
  message?: string
  children?: ReactNode
}) {
  return (
    <div className="cm-empty">
      <ListFilter size={24} />
      <strong>{message}</strong>
      <span>Coba pilihan lain atau ubah penyaring.</span>
      {children}
    </div>
  )
}
export function PanelTitle({
  title,
  note,
  children,
}: {
  title: string
  note?: string
  children?: ReactNode
}) {
  return (
    <div className="cm-panel-title">
      <div>
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      {children}
    </div>
  )
}
export function StatusTag({ value }: { value: string }) {
  return (
    <span
      className={
        'cm-status ' +
        (['Diselesaikan', 'Publik', 'Ditanggapi', 'Ditindaklanjuti'].includes(value)
          ? 'cm-positive'
          : ['Dalam peninjauan', 'Menunggu', 'Eskalasi'].includes(value)
            ? 'cm-review'
            : '')
      }
    >
      {value}
    </span>
  )
}
export function Row({ item, onClick }: { item: Aspiration; onClick: () => void }) {
  return (
    <button className="cm-record" onClick={onClick}>
      <span className="cm-file">
        <FileText size={19} />
      </span>
      <span className="cm-record-text">
        <span className="cm-meta">
          {item.category} <i /> {formatDate(item.date)}
        </span>
        <strong>{item.title}</strong>
        <span className="cm-location">
          <MapPin size={13} />
          {item.region} · {item.id}
        </span>
      </span>
      <StatusTag value={item.status} />
      <ChevronRight size={16} />
    </button>
  )
}
export function Drawer({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="cm-drawer"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) {
          const box = ref.current.getBoundingClientRect()
          if (e.clientX < box.left || e.clientX > box.right) onClose()
        }
      }}
    >
      <header>
        <span className="eyebrow">{title}</span>
        <button aria-label="Tutup detail" className="cm-icon" onClick={onClose}>
          <X size={19} />
        </button>
      </header>
      {children}
    </dialog>
  )
}
export function Timeline({ item }: { item: Aspiration }) {
  return (
    <ol className="cm-timeline">
      {item.history.map((h, i) => (
        <li key={i}>
          <details open={i === item.history.length - 1}>
            <summary>
              {h.title} <small>{formatDate(h.date)}</small>
            </summary>
            <p>
              {h.actor} · {h.note}
            </p>
          </details>
        </li>
      ))}
    </ol>
  )
}
export function Detail({
  item,
  similar,
  open,
  onClose,
}: {
  item: Aspiration
  similar: Aspiration[]
  open: (id: string) => void
  onClose: () => void
}) {
  return (
    <Drawer title="Detail aspirasi" onClose={onClose}>
      <div className="cm-drawer-body">
        <span className="cm-meta">
          {item.id} · {formatDate(item.date)}
        </span>
        <h2>{item.title}</h2>
        <div className="cm-pills">
          <StatusTag value={item.status} />
          <span className="tag">{item.publication}</span>
        </div>
        <p className="cm-body">{item.body}</p>
        <dl className="cm-dl">
          {Object.entries({
            Wilayah: item.region,
            Kategori: item.category,
            Jenis: item.type,
            Sumber: item.source,
            'Identitas publik': item.anonymous ? 'Warga anonim' : 'Warga demo',
          }).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <h3>Analisis teks simulasi</h3>
        <p>
          Topik {item.category.toLowerCase()} · Sentimen {item.sentiment.toLowerCase()}. Entitas wilayah
          diambil dari pilihan formulir.
        </p>
        <h3>Lampiran demonstrasi</h3>
        {item.attachments.length ? (
          item.attachments.map((f) => (
            <p key={f}>
              <FileText size={15} /> {f}
            </p>
          ))
        ) : (
          <p>Belum ada lampiran.</p>
        )}
        <h3>Riwayat penanganan</h3>
        <Timeline item={item} />
        <h3>Aspirasi serupa</h3>
        <p>Simulasi kemiripan berdasarkan irisan istilah dan padanan kata pada judul serta kategori.</p>
        {similarItems(item, similar)
          .slice(0, 3)
          .map(({ candidate, overlap, score }) => (
            <button key={candidate.id} className="cm-line-link" onClick={() => open(candidate.id)}>
              <span>
                {candidate.title}
                <small>
                  {overlap.join(', ')} · {Math.round(score * 100)}% kecocokan istilah
                </small>
              </span>
              <ArrowRight size={15} />
            </button>
          ))}
      </div>
    </Drawer>
  )
}
