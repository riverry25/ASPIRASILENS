import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Clock, Newspaper, Search } from 'lucide-react'
import { useMemory } from '../state'
import { articles, filterArticles, type Article } from './catalog'
import Art from './Art'
import ReadingProgress from './ReadingProgress'
import './research-v2.css'

function Metadata({ a }: { a: Article }) {
  return (
    <div className="r-legend">
      <span>{a.date}</span>
      <span>·</span>
      <Clock />
      {a.minutes} menit baca
    </div>
  )
}
export default function News() {
  const [params, setParams] = useSearchParams(),
    selected = articles.find((a) => a.id === params.get('id'))
  const [saved, setSaved] = useMemory<string[]>('research.news.saved', [])
  const [query, setQuery] = useState(''),
    [category, setCategory] = useState(''),
    [only, setOnly] = useState(false)
  const toggle = (id: string) => setSaved((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]))
  const saveButton = (a: Article) => (
    <button
      className="r-save"
      aria-label={(saved.includes(a.id) ? 'Hapus dari simpanan: ' : 'Simpan artikel: ') + a.title}
      aria-pressed={saved.includes(a.id)}
      onClick={() => toggle(a.id)}
    >
      {saved.includes(a.id) ? <BookmarkCheck /> : <Bookmark />}
    </button>
  )
  if (selected)
    return (
      <div className="research research-stack">
        <button className="r-back" onClick={() => setParams({})}>
          <ArrowLeft />
          Kembali ke redaksi
        </button>
        <article className="panel r-article">
          <ReadingProgress articleId={selected.id} />
          <div className="r-article-mast">
            <div className="r-kicker">
              <Newspaper />
              Demonstrasi · {selected.category}
            </div>
            <h2>{selected.title}</h2>
            <p className="r-lead">{selected.summary}</p>
            <div className="r-section">
              <Metadata a={selected} />
              {saveButton(selected)}
            </div>
          </div>
          <Art kind={selected.art} />
          <div className="r-prose r-journal-prose">
            {selected.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <section className="r-notes">
              <strong>Catatan redaksi simulasi</strong>
              <p>Naskah dan ilustrasi dibuat khusus untuk preview. Rujukan lokal membantu memeriksa konteks artikel.</p>
              <Link className="r-textlink" to={selected.href}>
                {selected.reference}
                <ArrowRight />
              </Link>
            </section>
          </div>
        </article>
        <section className="panel r-panel">
          <h2>Bacaan terkait</h2>
          <div className="r-index">
            {articles
              .filter((a) => a.id !== selected.id)
              .sort((a, b) => Number(b.category === selected.category) - Number(a.category === selected.category))
              .slice(0, 2)
              .map((a) => (
                <Link key={a.id} to={'?id=' + a.id}>
                  <span>
                    <small>
                      {a.category} · {a.minutes} menit baca
                    </small>
                    <strong>{a.title}</strong>
                  </span>
                  <ArrowRight />
                </Link>
              ))}
          </div>
        </section>
      </div>
    )
  const filtered = filterArticles(query, category, only, saved),
    featured = filtered[0]
  return (
    <div className="research research-stack v4-journal">
      <section className="r-newshead">
        <div>
          <div className="r-kicker">
            <Newspaper />
            Redaksi AspirasiLens
          </div>
          <h2>Jurnal Publik</h2>
        </div>
        <span className="r-stamp">Edisi demonstrasi</span>
      </section>
      <div className="r-news-filter">
        <label className="r-search">
          <Search />
          <input
            aria-label="Cari artikel"
            placeholder="Cari artikel"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="r-switch">
          {['', ...new Set(articles.map((a) => a.category))].map((c) => (
            <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>
              {c || 'Semua'}
            </button>
          ))}
        </div>
        <button className="btn" aria-pressed={only} onClick={() => setOnly(!only)}>
          <Bookmark />
          Tersimpan ({saved.length})
        </button>
      </div>
      {featured ? (
        <div className="v4-journal-grid">
          <article className="r-headline panel">
            <Link className="r-artlink" aria-label={'Baca ' + featured.title} to={'?id=' + featured.id}>
              <Art kind={featured.art} />
            </Link>
            <div>
              <div className="r-section">
                <span className="r-kicker">{featured.category}</span>
                {saveButton(featured)}
              </div>
              <h2>
                <Link to={'?id=' + featured.id}>{featured.title}</Link>
              </h2>
              <p>{featured.summary}</p>
              <Metadata a={featured} />
              <Link className="r-textlink" to={'?id=' + featured.id}>
                Baca artikel
                <ArrowRight />
              </Link>
            </div>
          </article>
          {filtered.length > 1 && (
            <section className="r-news-list">
              <h2>Artikel terbaru</h2>
              <div>
                {filtered.slice(1).map((a) => (
                  <article key={a.id}>
                    <Link className="r-artlink" aria-label={'Baca ' + a.title} to={'?id=' + a.id}>
                      <Art kind={a.art} />
                    </Link>
                    <div>
                      <span className="r-kicker">{a.category}</span>
                      <h3>
                        <Link to={'?id=' + a.id}>{a.title}</Link>
                      </h3>
                      <Metadata a={a} />
                    </div>
                    {saveButton(a)}
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="panel r-empty">
          <Bookmark />
          <h3>{only ? 'Belum ada simpanan yang cocok' : 'Artikel belum ditemukan'}</h3>
          <button
            className="btn"
            onClick={() => {
              setQuery('')
              setCategory('')
              setOnly(false)
            }}
          >
            Tampilkan semua artikel
          </button>
        </div>
      )}
    </div>
  )
}
