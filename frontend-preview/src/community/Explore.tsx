import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bell, ChevronLeft, ChevronRight, AlignJustify, List, Map, Plus, SlidersHorizontal } from 'lucide-react'
import { usePreview } from '../state'
import { categories, counts, demoDate, publicItems, regions, statuses, types, type Aspiration } from './data'
import { Detail, Empty, PanelTitle, Row, SearchField, SelectField } from './parts'
import { ContextPanel } from './RecordContext'
import PublicDatabase from './PublicDatabase'
import type { Row as GeoRow } from '../connected/api'
import '../connected/connected.css'

const GeoMap = lazy(() => import('../connected/GeoIntelligenceMap'))
const views = [
  ['Daftar', List],
  ['Ringkas', AlignJustify],
  ['Peta', Map]
] as const

function periodStart(end: string, days: number) {
  const day = new Date(end + 'T12:00:00Z')
  day.setUTCDate(day.getUTCDate() - days + 1)
  return day.toISOString().slice(0, 10)
}
function datesInWindow(params: URLSearchParams) {
  const cutoff = params.get('hingga') ?? demoDate
  const end = /^\d{4}-\d{2}-\d{2}$/.test(cutoff) && Number.isFinite(Date.parse(cutoff)) ? cutoff : demoDate
  const days = Number(params.get('periode'))
  return { end, start: days > 0 && days <= 36500 ? periodStart(end, days) : null }
}
function daysThrough(start: string, end: string) {
  return String(Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1))
}
export function filterExplorer(all: Aspiration[], params: URLSearchParams) {
  const term = (params.get('q') ?? '').trim().toLocaleLowerCase('id')
  const { end, start } = datesInWindow(params)
  const fields = {
    wilayah: 'region',
    kategori: 'category',
    jenis: 'type',
    sentimen: 'sentiment',
    status: 'status',
    kanal: 'source'
  } as const
  return all
    .filter(
      (a) =>
        (!term || (a.title + ' ' + a.body + ' ' + a.id).toLocaleLowerCase('id').includes(term)) &&
        Object.entries(fields).every(([key, field]) => !params.get(key) || a[field] === params.get(key)) &&
        a.date <= end &&
        (!start || a.date >= start)
    )
    .sort((a, b) =>
      params.get('urut') === 'Judul A–Z'
        ? a.title.localeCompare(b.title, 'id')
        : params.get('urut') === 'Terlama'
          ? a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
          : b.date.localeCompare(a.date) || b.id.localeCompare(a.id)
    )
}
function PersonalSummary({
  items,
  selectStage,
  selectedStage
}: {
  items: Aspiration[]
  selectStage: (stage: string) => void
  selectedStage: string
}) {
  const finished = items.filter((a) => a.status === 'Diselesaikan').length
  return (
    <section className="cm-personal">
      <header>
        <div>
          <span className="eyebrow">Pelacakan pribadi · Warga demo</span>
          <h2>{items.length} aspirasi saya</h2>
          <p>
            {items.length - finished} dalam proses · {finished} selesai
          </p>
        </div>
        <Link className="btn" to="/aspirasi/baru">
          <Plus size={16} />
          Sampaikan aspirasi
        </Link>
      </header>
      <div className="cm-stage-filters" aria-label="Distribusi status pribadi">
        {counts(items, 'status').map((group) => (
          <button
            type="button"
            key={group.name}
            aria-pressed={group.name === selectedStage}
            onClick={() => selectStage(group.name === selectedStage ? '' : group.name)}
          >
            {group.name} <b>{group.value}</b>
          </button>
        ))}
      </div>
    </section>
  )
}

export default function Explore({ mine = false }: { mine?: boolean }) {
  const { items } = usePreview(),
    [params, setParams] = useSearchParams()
  const [page, setPage] = useState(1),
    [extra, setExtra] = useState(false),
    [focus, setFocus] = useState('')
  const visible = useMemo(() => (mine ? items.filter((a) => a.owner === 'saya') : publicItems(items)), [items, mine])
  const [query, setQuery] = useState('')
  const effective = useMemo(() => {
    const p = new URLSearchParams(params)
    if (query) p.set('q', query)
    return p
  }, [params, query])
  const filtered = useMemo(() => filterExplorer(visible, effective), [visible, effective])
  const value = (key: string) => params.get(key) ?? ''
  const latest = useRef(params),
    pending = useRef(new Set<string>())
  useEffect(() => {
    const actual = params.toString()
    if (actual === latest.current.toString()) {
      pending.current.clear()
      return
    }
    if (!pending.current.delete(actual)) latest.current = params
  }, [params])
  function writeParams(p: URLSearchParams, replace = false) {
    latest.current = p
    pending.current.add(p.toString())
    setParams(p, { replace })
  }
  const edit = (key: string, next: string, replace = false) => {
    setPage(1)
    const p = new URLSearchParams(latest.current)
    p.delete('id')
    if (next) p.set(key, next)
    else p.delete(key)
    writeParams(p, replace)
  }
  const select = (id?: string) => {
    if (id) setFocus(id)
    const p = new URLSearchParams(latest.current)
    if (id) p.set('id', id)
    else p.delete('id')
    writeParams(p)
  }
  const selected = visible.find((a) => a.id === value('id')),
    size = 7,
    max = Math.max(1, Math.ceil(filtered.length / size)),
    active = Math.min(page, max)
  const list = filtered.slice((active - 1) * size, active * size)
  const context = list.find((a) => a.id === focus) ?? list[0]
  const mode = value('vista') || 'Daftar'
  const sourceChoices = useMemo(() => Array.from(new Set(visible.map((a) => a.source))).sort(), [visible])
  const geographic = useMemo<GeoRow[]>(() => {
    if (mode !== 'Peta') return []
    const bounds = new URLSearchParams(effective)
    const { start } = datesInWindow(bounds)
    bounds.delete('hingga')
    if (start) bounds.set('periode', daysThrough(start, demoDate))
    for (const key of ['wilayah', 'kategori', 'status']) bounds.delete(key)
    return filterExplorer(visible, bounds).map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      region: a.region,
      category: a.category,
      publication: a.publication,
      stage: a.status,
      created_at: a.date,
      history: a.history.map((h) => ({ date: h.date, kind: h.title, note: h.note }))
    }))
  }, [visible, effective, mode])
  function moveSnapshot(next: string) {
    const p = new URLSearchParams(latest.current),
      { start } = datesInWindow(p)
    if (next) p.set('hingga', next)
    else p.delete('hingga')
    if (start) p.set('periode', daysThrough(start, next || demoDate))
    p.delete('id')
    setPage(1)
    writeParams(p, true)
  }
  const browseParams = new URLSearchParams(params)
  browseParams.delete('vista')
  const last = mine
    ? [...visible].sort(
        (a, b) => (b.history.at(-1)?.date ?? '').localeCompare(a.history.at(-1)?.date ?? '') || b.id.localeCompare(a.id)
      )[0]
    : undefined
  const fields: [string, string, readonly string[]][] = [
    ['wilayah', 'Wilayah', regions],
    ['kategori', 'Kategori', categories],
    ['status', 'Status', statuses]
  ]
  return (
    <div className="cm cm-flow">
      {!mine && (
        <nav className="cm-source-tabs" aria-label="Sumber aspirasi">
          <Link to="/aspirasi" aria-current={value('sumber') !== 'supabase' ? 'page' : undefined}>
            Simulasi lokal
          </Link>
          <Link to="/aspirasi?sumber=supabase" aria-current={value('sumber') === 'supabase' ? 'page' : undefined}>
            Data uji Supabase
          </Link>
        </nav>
      )}
      {!mine && value('sumber') === 'supabase' ? (
        <PublicDatabase />
      ) : (
        <>
          {mine && (
            <PersonalSummary items={visible} selectedStage={value('status')} selectStage={(v) => edit('status', v)} />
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
                  : 'Telusuri isi, konteks wilayah, dan jejak penanganan setiap aspirasi publik.'
              }
            >
              <div className="cm-view-switch" aria-label="Tampilan hasil">
                {views
                  .filter(([name]) => !mine || name !== 'Peta')
                  .map(([name, Icon]) => (
                    <button
                      key={name}
                      aria-pressed={mode === name}
                      onClick={() => edit('vista', name === 'Daftar' ? '' : name)}
                    >
                      <Icon size={16} />
                      {name}
                    </button>
                  ))}
              </div>
            </PanelTitle>
            <div className="cm-search-row">
              <SearchField
                value={query}
                change={(v) => {
                  setQuery(v)
                  setPage(1)
                }}
              />
              <button className={'btn ' + (extra ? 'cm-on' : '')} aria-expanded={extra} onClick={() => setExtra(!extra)}>
                <SlidersHorizontal size={16} />
                Filter lanjutan
              </button>
            </div>
            <div className="cm-filter-band">
              {fields.map(([key, label, choices]) => (
                <SelectField key={key} label={label} value={value(key)} options={choices} change={(v) => edit(key, v)} />
              ))}
              <SelectField
                label="Urutkan"
                value={value('urut') || 'Terbaru'}
                options={['Terbaru', 'Terlama', 'Judul A–Z']}
                change={(v) => edit('urut', v)}
                all={false}
              />
            </div>
            {extra && (
              <div className="cm-filter-band">
                <SelectField
                  label="Jenis aspirasi"
                  value={value('jenis')}
                  options={types}
                  change={(v) => edit('jenis', v)}
                />
                <SelectField
                  label="Sentimen"
                  value={value('sentimen')}
                  options={['Positif', 'Netral', 'Negatif', 'Belum dianalisis']}
                  change={(v) => edit('sentimen', v)}
                />
                <SelectField label="Kanal" value={value('kanal')} options={sourceChoices} change={(v) => edit('kanal', v)} />
                <SelectField
                  label="Periode (hari)"
                  value={value('periode')}
                  options={Array.from(new Set(['7', '30', '90', value('periode')].filter(Boolean))).sort(
                    (a, b) => Number(a) - Number(b)
                  )}
                  change={(v) => edit('periode', v)}
                />
              </div>
            )}
            {(value('periode') || value('hingga') || value('kanal')) && (
              <p className="cm-scope">
                {[
                  value('periode') && value('periode') + ' hari',
                  value('hingga') && 'Hingga ' + value('hingga'),
                  value('kanal')
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            <div className="cm-results">
              <span>{filtered.length} aspirasi ditemukan</span>
              <button
                className="cm-text"
                onClick={() => {
                  setPage(1)
                  setQuery('')
                  writeParams(new URLSearchParams())
                }}
              >
                Hapus filter
              </button>
            </div>
            {mode === 'Peta' && !mine ? (
              <Suspense fallback={<p role="status">Memuat peta wilayah…</p>}>
                <GeoMap
                  items={geographic}
                  selectedRegion={value('wilayah')}
                  onSelectRegion={(v) => edit('wilayah', v)}
                  selectedCategory={value('kategori')}
                  onSelectCategory={(v) => edit('kategori', v)}
                  selectedStage={value('status')}
                  onSelectStage={(v) => edit('status', v)}
                  exploreParams={browseParams}
                  until={value('hingga')}
                  onUntil={moveSnapshot}
                  sourceLabel="Aspirasi publik · Simulasi lokal"
                  exploreBasePath="/aspirasi"
                />
              </Suspense>
            ) : (
              <div className={'cm-explore-grid ' + (mode === 'Ringkas' ? 'cm-compact-results' : '')}>
                <div>
                  {list.map((a) => (
                    <Row
                      key={a.id}
                      item={a}
                      selected={a.id === context?.id}
                      expanded={mode !== 'Ringkas'}
                      onClick={() => select(a.id)}
                    />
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
                </div>
                {context && <ContextPanel item={context} mine={mine} open={() => select(context.id)} />}
              </div>
            )}
          </section>
          {selected && <Detail item={selected} open={select} onClose={() => select()} similar={visible} />}
        </>
      )}
    </div>
  )
}
