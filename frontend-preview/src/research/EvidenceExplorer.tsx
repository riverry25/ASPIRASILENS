import { useState } from 'react'
import { ArrowRight, BookOpenCheck, CalendarDays, Files, ScanText, TextQuote } from 'lucide-react'
import { type FactCase } from './catalog'

const relations = ['Pendukung', 'Bertentangan', 'Sebagian', 'Tidak memadai'] as const
type Relation = (typeof relations)[number]
type Annotation = { parts: string[]; context: string; evidence: Relation[] }
const annotations: Record<string, Annotation> = {
  ruas: {
    parts: ['Delapan ruas', 'Jalur Rimbun', 'tercatat selesai', 'pada semester kedua.'],
    context: 'Jumlah ruas, status pekerjaan, dan periode register.',
    evidence: ['Pendukung', 'Sebagian'],
  },
  'seluruh-ruas': {
    parts: ['Seluruh dua belas ruas', 'Jalur Rimbun', 'telah selesai.'],
    context: 'Klaim mencakup seluruh target dalam register.',
    evidence: ['Bertentangan', 'Tidak memadai'],
  },
  ruang: {
    parts: ['Enam ruang baca tersedia', 'dan semuanya buka setiap malam.'],
    context: 'Dua hal dapat diperiksa terpisah: jumlah ruang dan jadwal malam.',
    evidence: ['Sebagian', 'Tidak memadai'],
  },
  kunjungan: {
    parts: ['Semua warga', 'kini mendapat kunjungan layanan kesehatan', 'setiap pekan.'],
    context: 'Cakupan orang dan frekuensi layanan membutuhkan data per warga.',
    evidence: ['Tidak memadai'],
  },
}
export function ClaimReading({ example }: { example?: FactCase }) {
  if (!example)
    return (
      <p className="r-unmatched">Segmentasi tersedia untuk empat klaim contoh. Masukan bebas memerlukan peninjauan.</p>
    )
  const guide = annotations[example.id]
  return (
    <section className="r-claim-reading">
      <div className="r-kicker">
        <ScanText />
        Segmentasi contoh
      </div>
      <p>
        {guide.parts.map((part, i) => (
          <span key={part}>
            {i > 0 ? ' ' : ''}
            <mark>{part}</mark>
          </span>
        ))}
      </p>
      <small>{guide.context}</small>
    </section>
  )
}
function sortableDate(date: string) {
  const [d, m, y] = date.split(' ')
  const month = 'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'
    .split(' ')
    .indexOf(m)
  return Number(y) * 10000 + (month + 1) * 100 + Number(d)
}
export default function EvidenceExplorer({ example, completed }: { example: FactCase; completed: boolean }) {
  const [filter, setFilter] = useState(''),
    [focused, setFocused] = useState(0)
  const sources = example.evidence.map((item, i) => ({
    ...item,
    relation: annotations[example.id].evidence[i],
    index: i,
  }))
  const visible = sources.filter((s) => !filter || s.relation === filter)
  const selected = visible.find((s) => s.index === focused) ?? visible[0]
  return (
    <div className="r-explorer">
      <div className="r-explorer-head">
        <div className="r-kicker">
          <Files />
          Arsip bukti sintetis
        </div>
        <h2>{completed ? 'Dokumen pembanding' : 'Sumber pada contoh'}</h2>
        <small>
          {sources.length} dokumen sintetis · {example.title}
        </small>
      </div>
      <label className="r-evidence-filter">
        Hubungan dengan klaim
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Semua hubungan</option>
          {relations.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <div className="r-evidence-tabs" aria-label="Dokumen pembanding">
        {visible.map((s) => (
          <button key={s.source} aria-pressed={s.index === selected?.index} onClick={() => setFocused(s.index)}>
            <span className="r-folio">{String(s.index + 1).padStart(2, '0')}</span>
            <span>
              <strong>{s.source}</strong>
              <small>{s.relation}</small>
            </span>
            <ArrowRight size={15} />
          </button>
        ))}
      </div>
      {selected ? (
        <article key={selected.source} className="r-document">
          <div className="r-kicker">
            <TextQuote />
            Kutipan dokumen fiktif
          </div>
          <blockquote>{selected.quote}</blockquote>
          <div className="r-docline">
            <span>{selected.source.split(' · ')[0]}</span>
            <span>
              <CalendarDays />
              {selected.date}
            </span>
          </div>
          <details className="r-details" open>
            <summary>Cakupan sumber</summary>
            <p>{selected.scope}</p>
          </details>
        </article>
      ) : (
        <p className="r-stage-info">Tidak ada dokumen dengan hubungan ini dalam contoh yang dipilih.</p>
      )}
      <details className="r-details">
        <summary>Linimasa dokumen</summary>
        <ol className="r-timeline">
          {sources
            .slice()
            .sort((a, b) => sortableDate(a.date) - sortableDate(b.date))
            .map((s) => (
              <li key={s.source}>
                <small>{s.date}</small>
                <strong>{s.source}</strong>
              </li>
            ))}
        </ol>
      </details>
      {!completed && (
        <p className="r-legend">
          <BookOpenCheck />
          Jalankan pemeriksaan untuk melihat hasil perbandingan.
        </p>
      )}
    </div>
  )
}
