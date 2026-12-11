import { canonicalPaths } from '../routes'
import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { message, type Row, type Article } from './api'
import { readCollection } from './readCollection'

type Hit = { label: string; kind: string; path: string }

async function aspirationHits(active: () => boolean): Promise<Hit[]> {
  const rows = await readCollection<Row>('al_list', { p_scope: 'publik' }, active)
  const labels = (field: 'region' | 'category', kind: string, param: string) =>
    [...new Set(rows.map((row) => row[field]).filter(Boolean))].map((label) => ({
      label,
      kind,
      path: canonicalPaths.publik + '?' + param + '=' + encodeURIComponent(label),
    }))
  return [
    ...rows.map((row) => ({
      label: row.title,
      kind: 'Aspirasi publik',
      path: canonicalPaths.publik + '?id=' + encodeURIComponent(row.id),
    })),
    ...labels('region', 'Wilayah', 'wilayah'),
    ...labels('category', 'Kategori', 'kategori'),
  ]
}

export function PublicSearch({ query, choose }: { query: string; choose: (path: string) => void }) {
  const [hits, setHits] = useState<Hit[]>([])
  const [notice, setNotice] = useState('Memuat indeks publik…')
  useEffect(() => {
    let active = true
    const isActive = () => active
    const catalogHits = async (kind: 'program' | 'artikel') => {
      const rows = await readCollection<Article>('al_content', { p_kind: kind }, isActive)
      return rows.map((row) => ({ label: row.title, kind, path: canonicalPaths[kind] + '?id=' + encodeURIComponent(row.id) }))
    }
    Promise.allSettled([aspirationHits(isActive), catalogHits('program'), catalogHits('artikel')]).then((blocks) => {
      if (!active) return
      setHits(blocks.flatMap((block) => (block.status === 'fulfilled' ? block.value : [])))
      const failed = blocks.find((block) => block.status === 'rejected')
      setNotice(failed ? message(failed.reason) : '')
    })
    return () => {
      active = false
    }
  }, [])
  const term = query.trim().toLocaleLowerCase('id')
  const results = hits.filter((hit) => hit.label.toLocaleLowerCase('id').includes(term)).slice(0, 15)
  return (
    <section className="stack">
      <h3>Data publik</h3>
      {notice && <small role="status">{notice}</small>}
      {!notice && !results.length && <p>Tidak ditemukan dalam data publik.</p>}
      <div className="cmd-list">
        {results.map((hit) => (
          <button key={hit.path} className="cmd-item" onClick={() => choose(hit.path)}>
            <ArrowUpRight size={16} />
            <span>
              {hit.label}
              <small>{hit.kind}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
