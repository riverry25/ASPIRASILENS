import { Link } from 'react-router-dom'
import { ArrowUpRight, BookOpen, ChartColumn, FileText, Layers3, PanelRightClose } from 'lucide-react'
import { categoryCounts, publicItems, type Aspiration } from '../community/data'
import { getCategoryColor } from '../styles/tokens'
import { articles, programs } from './catalog'
import type { Reply } from './assistant-service'

export type ReplyData = { label: string; rows: { label: string; value: number }[]; unit: string }
export function replyData(reply: Reply, items: Aspiration[]): ReplyData | undefined {
  if (reply.ref?.path === '/demo/kebutuhan' || reply.ref?.path === '/demo/dashboard') {
    const counts = categoryCounts(publicItems(items)).filter((c) => c.value > 0)
    return {
      label: 'Kategori terbanyak saat jawaban dibuat',
      rows: counts.slice(0, 3).map((c) => ({ label: c.name, value: c.value })),
      unit: 'laporan',
    }
  }
  const p = programs.find((p) => reply.ref?.path === '/demo/program?id=' + p.id)
  if (p)
    return {
      label: p.title + ' · ' + p.period,
      rows: [
        { label: 'Realisasi', value: p.realized },
        { label: 'Target', value: p.target },
      ],
      unit: p.unit,
    }
}
export function AnswerChart({ data }: { data: ReplyData }) {
  const max = Math.max(1, ...data.rows.map((r) => r.value))
  return (
    <figure className="r-answer-chart">
      <figcaption>
        <ChartColumn size={16} />
        {data.label}
      </figcaption>
      {data.rows.map((r) => (
        <div key={r.label}>
          <span>{r.label}</span>
          <span className="r-spark">
            <i
              style={{
                width: (r.value / max) * 100 + '%',
                background: data.unit === 'laporan' ? getCategoryColor(r.label) : undefined,
              }}
            />
          </span>
          <strong>
            {r.value} {data.unit}
          </strong>
        </div>
      ))}
    </figure>
  )
}
export default function AssistantContext({
  reply,
  items,
  onClose,
}: {
  reply?: Reply
  items: Aspiration[]
  onClose: () => void
}) {
  const published = publicItems(items)
  const program = programs.find((p) => reply?.ref?.path === '/demo/program?id=' + p.id)
  const top = categoryCounts(published).find((c) => c.value > 0)?.name
  const related = published
    .filter((a) => (program ? a.region === program.region && a.category === program.category : a.category === top))
    .slice(0, 2)
  const article =
    articles.find((a) => (program ? a.href === reply?.ref?.path : '/demo/informasi?id=' + a.id === reply?.ref?.path)) ??
    articles.find((a) => a.id === 'peta-kebutuhan')
  return (
    <aside className="r-context" id="research-context" tabIndex={-1} aria-label="Konteks percakapan">
      <header>
        <div className="r-kicker">
          <Layers3 />
          Konteks
        </div>
        <button type="button" aria-label="Tutup panel konteks" onClick={onClose}>
          <PanelRightClose />
        </button>
      </header>
      <h3>{program?.title ?? 'Koleksi aspirasi'}</h3>
      <p className="muted">
        {program
          ? program.region + ' · ' + program.period
          : published.length + ' aspirasi publik dalam koleksi sintetis sesi ini.'}
      </p>
      <section>
        <h4>Sumber jawaban</h4>
        {reply?.ref ? (
          <Link to={reply.ref.path}>
            <BookOpen />
            Buka sumber · {reply.ref.title}
            <ArrowUpRight />
          </Link>
        ) : (
          <p>Rujukan tersedia setelah pertanyaan contoh dijawab.</p>
        )}
      </section>
      <section>
        <h4>{program ? 'Aspirasi terkait program' : 'Aspirasi pada kategori teratas'}</h4>
        {related.map((a) => (
          <Link key={a.id} to={'/demo/aspirasi?id=' + a.id}>
            <FileText />
            <span>
              {a.title}
              <small>
                {a.region} · {a.category}
              </small>
            </span>
          </Link>
        ))}
        {!related.length && <p>Belum ada aspirasi yang sesuai.</p>}
      </section>
      {!program && top && programs.some((p) => p.category === top) && (
        <section>
          <h4>Program terkait kategori</h4>
          {programs
            .filter((p) => p.category === top)
            .slice(0, 2)
            .map((p) => (
              <Link key={p.id} to={'/demo/program?id=' + p.id}>
                {p.title}
                <ArrowUpRight />
              </Link>
            ))}
        </section>
      )}
      {article && (
        <section>
          <h4>Bacaan terkait</h4>
          <Link to={'/demo/informasi?id=' + article.id}>
            {article.title}
            <ArrowUpRight />
          </Link>
        </section>
      )}
    </aside>
  )
}
