import { useEffect, useRef, type ReactNode } from 'react'
import {
  ArrowRight,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  Forward,
  ListFilter,
  MapPin,
  MessageCircle,
  ScanText,
  Search,
  ShieldCheck,
  Wrench,
  X
} from 'lucide-react'
import { AttachmentPreview, CategoryMark, HighlightedBody } from './RecordContext'
import { formatDate, similarItems, statuses, type Aspiration } from './data'
export function SelectField({
  label,
  value,
  options,
  change,
  all = true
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
  label = 'Cari aspirasi'
}: {
  value: string
  change: (v: string) => void
  label?: string
}) {
  return (
    <label className="cm-search">
      <Search size={17} />
      <input aria-label={label} placeholder={label + '…'} value={value} onChange={(e) => change(e.target.value)} />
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
  children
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
export function PanelTitle({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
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
  const icon = {
    Diterima: CircleDashed,
    Dianalisis: ScanText,
    'Dalam peninjauan': ShieldCheck,
    Diteruskan: Forward,
    Ditanggapi: MessageCircle,
    Ditindaklanjuti: Wrench,
    Diselesaikan: CircleCheck
  }
  const Icon = icon[value as keyof typeof icon]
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
      {Icon && <Icon aria-hidden="true" size={13} />} {value}
    </span>
  )
}
export function Row({
  item,
  onClick,
  selected = false,
  expanded = false
}: {
  item: Aspiration
  onClick: () => void
  selected?: boolean
  expanded?: boolean
}) {
  return (
    <button
      className={'cm-record' + (selected ? ' cm-selected-record' : '')}
      aria-current={selected || undefined}
      onClick={onClick}
    >
      <span className="cm-file">
        <CategoryMark category={item.category} />
      </span>
      <span className="cm-record-text">
        <span className="cm-meta">
          {item.category} <i /> {formatDate(item.date)}
        </span>
        <strong>{item.title}</strong>
        {expanded && <span className="cm-record-blurb">{item.body}</span>}
        <span className="cm-location">
          <MapPin size={13} />
          {item.region} · {item.id}
          {expanded && (
            <>
              {' '}
              · {item.type} · {item.sentiment}
            </>
          )}
        </span>
      </span>
      <StatusTag value={item.status} />
      <ChevronRight size={16} />
    </button>
  )
}
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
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
    <div className="cm-history">
      <ol className="cm-timeline">
        {item.history.map((h, i) => (
          <li key={i} className={i === item.history.length - 1 ? 'cm-current-event' : undefined}>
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
      {item.status !== 'Diselesaikan' && (
        <details className="cm-future">
          <summary>Tahap layanan berikutnya</summary>
          <p>{statuses.slice(statuses.indexOf(item.status) + 1).join(' → ')}. Waktu bergantung pada tindak lanjut.</p>
        </details>
      )}
    </div>
  )
}
export function Detail({
  item,
  similar,
  open,
  onClose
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
        <HighlightedBody item={item} />
        <dl className="cm-dl">
          {Object.entries({
            Wilayah: item.region,
            Kategori: item.category,
            Jenis: item.type,
            Sumber: item.source,
            'Identitas publik': item.anonymous ? 'Warga anonim' : 'Warga demo'
          }).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="cm-intel">
          <span className="eyebrow">Analisis teks simulasi</span>
          <h3>{item.title.split(' di ')[0]}</h3>
          <dl className="cm-dl">
            <div>
              <dt>Kategori</dt>
              <dd>{item.category}</dd>
            </div>
            <div>
              <dt>Sentimen</dt>
              <dd>{item.sentiment}</dd>
            </div>
            <div>
              <dt>Entitas wilayah</dt>
              <dd>{item.region} · isian formulir</dd>
            </div>
          </dl>
          <small>
            Sorotan menandai kata persis dari judul atau wilayah. Ekstraksi klaim dan kebutuhan belum tersedia untuk rekaman
            ini.
          </small>
        </div>
        <h3>Lampiran demonstrasi</h3>
        {item.attachments.length ? (
          item.attachments.map((f) => <AttachmentPreview key={f} name={f} />)
        ) : (
          <p>Belum ada lampiran.</p>
        )}
        <h3>Tanggapan instansi</h3>
        {item.history.filter((h) => h.title === 'Ditanggapi').length ? (
          item.history
            .filter((h) => h.title === 'Ditanggapi')
            .map((h, i) => (
              <blockquote key={i}>
                {h.note}
                <small>
                  {h.actor} · {formatDate(h.date)}
                </small>
              </blockquote>
            ))
        ) : (
          <p>Belum ada tanggapan yang tercatat.</p>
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
