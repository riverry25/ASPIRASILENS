import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bell, ChevronLeft, ChevronRight, Plus, SlidersHorizontal } from 'lucide-react'
import { usePreview } from '../state'
import { categories, publicItems, regions, statuses, types } from './data'
import { Detail, Empty, PanelTitle, Row, SearchField, SelectField } from './parts'
import PublicDatabase from './PublicDatabase'
export default function Explore({ mine = false }: { mine?: boolean }) {
  const { items } = usePreview(),
    [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(''),
    [region, setRegion] = useState(''),
    [cat, setCat] = useState(params.get('kategori') ?? ''),
    [status, setStatus] = useState(''),
    [type, setType] = useState(''),
    [sentiment, setSentiment] = useState(''),
    [sort, setSort] = useState('Terbaru'),
    [page, setPage] = useState(1),
    [extra, setExtra] = useState(false)
  const all = mine ? items.filter((a) => a.owner === 'saya') : publicItems(items)
  const selected = all.find((a) => a.id === params.get('id'))
  const filtered = all
    .filter(
      (a) =>
        (a.title + ' ' + a.body + ' ' + a.id)
          .toLocaleLowerCase('id')
          .includes(query.trim().toLocaleLowerCase('id')) &&
        (!region || a.region === region) &&
        (!cat || a.category === cat) &&
        (!type || a.type === type) &&
        (!sentiment || a.sentiment === sentiment) &&
        (!status || a.status === status),
    )
    .sort((a, b) =>
      sort === 'Judul A–Z'
        ? a.title.localeCompare(b.title, 'id')
        : sort === 'Terlama'
          ? a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
          : b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
    )
  const size = 7,
    max = Math.max(1, Math.ceil(filtered.length / size)),
    active = Math.min(page, max),
    list = filtered.slice((active - 1) * size, active * size)
  function change(fn: (v: string) => void) {
    return (v: string) => {
      setPage(1)
      fn(v)
    }
  }
  const select = (id?: string) =>
    setParams((prev) => {
      if (id) prev.set('id', id)
      else prev.delete('id')
      return prev
    })
  function reset() {
    setQuery('')
    setRegion('')
    setCat('')
    setStatus('')
    setType('')
    setSentiment('')
    setPage(1)
    setSort('Terbaru')
    setParams({})
  }
  const last = [...all].sort(
    (a, b) => b.history.at(-1)!.date.localeCompare(a.history.at(-1)!.date) || b.id.localeCompare(a.id),
  )[0]
  return (
    <div className="cm cm-flow">
      {!mine && <nav className="row" aria-label="Sumber aspirasi">
        <Link className="btn" to="/aspirasi" aria-current={params.get('sumber') !== 'supabase' ? 'page' : undefined}>Simulasi lokal</Link>
        <Link className="btn" to="/aspirasi?sumber=supabase" aria-current={params.get('sumber') === 'supabase' ? 'page' : undefined}>Data uji Supabase</Link>
      </nav>}
      {!mine && params.get('sumber') === 'supabase' ? <PublicDatabase /> : <>
      {mine && (
        <section className="cm-dark-feature">
          <div>
            <span className="cm-overline">Pelacakan pribadi · Warga demo</span>
            <h2>{all.length} aspirasi saya</h2>
            <p>
              {all.filter((a) => a.publication === 'Menunggu').length} menunggu moderasi ·{' '}
              {all.filter((a) => a.status === 'Diselesaikan').length} selesai
            </p>
          </div>
          <Link className="btn" to="/aspirasi/baru">
            <Plus size={16} />
            Sampaikan aspirasi
          </Link>
        </section>
      )}
      {mine && last && (
        <button className="cm-notification" onClick={() => select(last.id)}>
          <Bell size={17} />
          <span>
            <b>Perkembangan terakhir</b> {last.id} · {last.history.at(-1)?.title}
          </span>
          <ChevronRight size={16} />
        </button>
      )}
      <section className="panel cm-panel">
        <PanelTitle
          title={mine ? 'Riwayat aspirasi' : 'Jelajahi aspirasi'}
          note={
            mine
              ? 'Lacak status layanan dan keputusan publikasi setiap kiriman.'
              : 'Aspirasi sintetis yang telah disetujui untuk publikasi.'
          }
        />
        <div className="cm-search-row">
          <SearchField value={query} change={change(setQuery)} />
          <button
            className={'btn ' + (extra ? 'cm-on' : '')}
            aria-expanded={extra}
            onClick={() => setExtra(!extra)}
          >
            <SlidersHorizontal size={16} />
            Filter lanjutan
          </button>
        </div>
        <div className="cm-filter-band">
          <SelectField label="Wilayah" value={region} options={regions} change={change(setRegion)} />
          <SelectField label="Kategori" value={cat} options={categories} change={change(setCat)} />
          <SelectField label="Status" value={status} options={statuses} change={change(setStatus)} />
          <SelectField
            label="Urutkan"
            value={sort}
            options={['Terbaru', 'Terlama', 'Judul A–Z']}
            change={change(setSort)}
            all={false}
          />
        </div>
        {extra && (
          <div className="cm-filter-band">
            <SelectField label="Jenis aspirasi" value={type} options={types} change={change(setType)} />
            <SelectField
              label="Sentimen"
              value={sentiment}
              options={['Positif', 'Netral', 'Negatif', 'Belum dianalisis']}
              change={change(setSentiment)}
            />
          </div>
        )}
        <div className="cm-results">
          <span>{filtered.length} aspirasi ditemukan</span>
          <button className="cm-text" onClick={reset}>
            Hapus filter
          </button>
        </div>
        {list.map((a) => (
          <Row key={a.id} item={a} onClick={() => select(a.id)} />
        ))}
        {!list.length && <Empty />}
        <div className="cm-pagination">
          <span>
            Halaman {active} dari {max}
          </span>
          <button
            className="cm-icon"
            aria-label="Halaman sebelumnya"
            disabled={active === 1}
            onClick={() => setPage(active - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="cm-icon"
            aria-label="Halaman berikutnya"
            disabled={active >= max}
            onClick={() => setPage(active + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </section>
      {selected && <Detail item={selected} open={select} onClose={() => select()} similar={all} />}
      </>}
    </div>
  )
}
