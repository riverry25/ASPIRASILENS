import { useId } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  CircleHelp,
  ClipboardList,
  Factory,
  GraduationCap,
  HeartPulse,
  Leaf,
  MessagesSquare,
  Sprout,
  Workflow
} from 'lucide-react'
import { getCategoryColor } from '../styles/tokens'
import { formatDate, type Aspiration } from './data'

const icons = {
  Infrastruktur: Factory,
  Pendidikan: GraduationCap,
  Kesehatan: HeartPulse,
  Lingkungan: Leaf,
  Ekonomi: Sprout,
  'Pelayanan publik': ClipboardList,
  'Perlindungan sosial': MessagesSquare
}
export function CategoryMark({ category }: { category: string }) {
  const Icon = icons[category as keyof typeof icons] ?? CircleHelp
  return (
    <span aria-hidden="true" className="cm-category-mark" style={{ color: getCategoryColor(category) }}>
      <Icon size={18} />
    </span>
  )
}

export function AttachmentPreview({ name }: { name: string }) {
  const id = useId()
  return (
    <details className="cm-proof">
      <summary>{name}</summary>
      <figure>
        <svg aria-labelledby={id} role="img" viewBox="0 0 320 84">
          <title id={id}>Ilustrasi skematis lampiran simulasi</title>
          <rect x="16" y="10" width="60" height="33" rx="4" />
          <rect x="140" y="10" width="75" height="33" rx="4" />
          <rect x="254" y="10" width="49" height="33" rx="4" />
          <path d="M8 61h304M8 71h304M102 4v51m11-51v51" fill="none" />
          <circle cx="101" cy="61" r="5" />
          <path d="M104 54l17-19h12" fill="none" />
        </svg>
        <figcaption>Sketsa demonstrasi. Diagram ini tidak menyimpan titik lokasi individu.</figcaption>
      </figure>
    </details>
  )
}

export function HighlightedBody({ item }: { item: Aspiration }) {
  const exact = new Set((item.title.split(' di ')[0] + ' ' + item.region).toLocaleLowerCase('id').match(/[\p{L}]+/gu))
  return (
    <p className="cm-body">
      {item.body.split(/([\p{L}]+)/gu).map((part, i) =>
        exact.has(part.toLocaleLowerCase('id')) && part.length > 2 ? (
          <mark key={i} title="Istilah yang juga muncul pada judul atau wilayah">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </p>
  )
}

export function ContextPanel({ item, mine, open }: { item: Aspiration; mine: boolean; open: () => void }) {
  const latest = item.history.at(-1)
  return (
    <aside className="cm-context">
      <span className="eyebrow">{mine ? 'Pelacakan pilihan' : 'Sorotan aspirasi'}</span>
      <div className="cm-context-category">
        <CategoryMark category={item.category} />
        <span>{item.category}</span>
      </div>
      <h2>{item.title}</h2>
      <div className="cm-meta">
        {item.region} · {formatDate(item.date)}
      </div>
      <HighlightedBody item={item} />
      <div className="cm-context-status">
        <Workflow size={18} />
        <div>
          <small>Penanganan saat ini</small>
          <strong>{item.status}</strong>
        </div>
      </div>
      {latest && <p className="cm-context-update">{latest.note}</p>}
      <button type="button" className="btn" onClick={open}>
        <BookOpen size={16} />
        Baca detail
        <ArrowUpRight size={15} />
      </button>
    </aside>
  )
}
