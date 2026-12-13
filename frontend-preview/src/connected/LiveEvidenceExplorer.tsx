import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, ExternalLink, Files, TextQuote } from 'lucide-react'
import type { EvidenceRelation, FactCheckEvidence } from './factcheckApi'

const relations: EvidenceRelation[] = ['Pendukung', 'Bertentangan', 'Sebagian', 'Tidak memadai']

const sourceLabels: Record<string, string> = {
  wikipedia_id: 'Wikipedia Indonesia',
  berita_web: 'Berita Media Indonesia',
  factcheck_eksternal: 'Cek Fakta Resmi',
  program: 'Program Pemerintah',
  artikel: 'Informasi Publik',
  aspirasi_publik: 'Aspirasi Publik',
  web_eksternal: 'Sumber Web Terbuka',
  youtube_context: 'Konteks YouTube',
}

function formatDate(raw?: string | null) {
  if (!raw) return 'Tanggal tidak tercantum'
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return raw
  return parsed.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

function sortTimestamp(raw?: string | null) {
  if (!raw) return 0
  const ts = Date.parse(raw)
  return Number.isNaN(ts) ? 0 : ts
}

export default function LiveEvidenceExplorer({ evidences }: { evidences: FactCheckEvidence[] }) {
  const [filter, setFilter] = useState('')
  const [focused, setFocused] = useState(0)

  const indexed = evidences.map((item, idx) => ({ ...item, idx }))
  const visible = indexed.filter((item) => !filter || item.relation === filter)
  const selected = visible.find((item) => item.idx === focused) ?? visible[0]

  if (!evidences.length) {
    return (
      <div className="r-explorer">
        <div className="r-explorer-head">
          <div className="r-kicker">
            <Files size={16} />
            Arsip bukti terhubung
          </div>
          <h3>Belum ada dokumen pembanding</h3>
          <small>Korpus internal maupun sumber cek fakta eksternal belum memiliki dokumen yang cocok.</small>
        </div>
      </div>
    )
  }

  return (
    <div className="r-explorer">
      <div className="r-explorer-head">
        <div className="r-kicker">
          <Files size={16} />
          Arsip bukti nyata
        </div>
        <h3>Dokumen pembanding ({evidences.length})</h3>
        <small>Hasil penelusuran langsung dari korpus publik Supabase dan sumber cek fakta terotorisasi.</small>
      </div>

      <label className="r-evidence-filter">
        Hubungan dengan klaim
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Semua hubungan</option>
          {relations.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>

      <div className="r-evidence-tabs" aria-label="Daftar dokumen pembanding">
        {visible.map((item) => (
          <button
            key={`${item.title}-${item.idx}`}
            type="button"
            aria-pressed={item.idx === selected?.idx}
            onClick={() => setFocused(item.idx)}
          >
            <span className="r-folio">{String(item.idx + 1).padStart(2, '0')}</span>
            <span>
              <strong>{item.title}</strong>
              <small>
                {item.relation} · {sourceLabels[item.source_kind] ?? item.source_kind} · relevansi{' '}
                {Math.round(item.relevance_score * 100)}%
              </small>
            </span>
            <ArrowRight size={15} />
          </button>
        ))}
      </div>

      {selected ? (
        <article key={`${selected.title}-${selected.idx}`} className="r-document">
          <div className="r-kicker">
            <TextQuote size={16} />
            Kutipan sumber · {sourceLabels[selected.source_kind] ?? selected.source_kind}
          </div>
          <blockquote>{selected.excerpt}</blockquote>
          <div className="r-docline">
            <span>{selected.publisher}</span>
            <span>
              <CalendarDays size={14} />
              {formatDate(selected.published_at)}
            </span>
          </div>
          {selected.url && (
            <p style={{ marginTop: 8 }}>
              {selected.url.startsWith('http://') || selected.url.startsWith('https://') ? (
                <a href={selected.url} target="_blank" rel="noopener noreferrer" className="btn">
                  <ExternalLink size={14} /> Buka rujukan sumber
                </a>
              ) : (
                <Link to={selected.url} className="btn">
                  <ExternalLink size={14} /> Buka data terkait di AspirasiLens
                </Link>
              )}
            </p>
          )}
          <details className="r-details" open>
            <summary>Cakupan sumber</summary>
            <p>{selected.scope_note || 'Dokumen publik terindeks pada layanan verifikasi.'}</p>
          </details>
        </article>
      ) : (
        <p className="r-stage-info">Tidak ada dokumen dengan hubungan tersebut pada hasil pemeriksaan ini.</p>
      )}

      <details className="r-details">
        <summary>Linimasa dokumen</summary>
        <ol className="r-timeline">
          {indexed
            .slice()
            .sort((a, b) => sortTimestamp(a.published_at) - sortTimestamp(b.published_at))
            .map((item) => (
              <li key={`tl-${item.title}-${item.idx}`}>
                <small>{formatDate(item.published_at)}</small>
                <strong>
                  {item.title} ({item.publisher})
                </strong>
              </li>
            ))}
        </ol>
      </details>
    </div>
  )
}
