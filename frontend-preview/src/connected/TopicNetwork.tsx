import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, RotateCcw, Network } from 'lucide-react'
import { getCategoryColor, STAGE_COLORS } from '../styles/tokens'
import { type GeoRow } from './geoData'
import './geo.css'
type Kind = 'region' | 'category' | 'stage' | 'topic' | 'word'
type Node = { id: string; kind: Kind; label: string; rows: GeoRow[]; x: number; y: number; color: string }
const stop = new Set(
  'yang dan di ke dari ini pada untuk atau agar warga belum baru dengan saat perlu dalam sekitar demo simulasi'.split(
    ' ',
  ),
)
function words(title: string) {
  return [...new Set((title.toLocaleLowerCase('id').match(/[\p{L}]{3,}/gu) ?? []).filter((w) => !stop.has(w)))]
}
function topicOf(row: GeoRow) {
  return row.title.split(/\sdi\s/i)[0]?.trim() || row.title
}
function graphFor(items: GeoRow[], mode: string, query: string, expanded: boolean) {
  const entries = new Map<string, Omit<Node, 'x' | 'y' | 'color'>>(),
    weights = new Map<string, { from: string; to: string; count: number }>()
  const add = (kind: Kind, label: string, row: GeoRow) => {
    const id = kind + ':' + label
    const node = entries.get(id) ?? { id, kind, label, rows: [] }
    if (node.rows.at(-1)?.id !== row.id) node.rows.push(row)
    entries.set(id, node)
    return id
  }
  const join = (a: string, b: string) => {
    const id = a + '|' + b
    const edge = weights.get(id) ?? { from: a, to: b, count: 0 }
    edge.count++
    weights.set(id, edge)
  }
  const rows = query
    ? items.filter((r) =>
        (r.title + ' ' + r.region + ' ' + r.category + ' ' + r.stage)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      )
    : items
  for (const row of rows) {
    const cat = add('category', row.category, row)
    if (mode === 'topik') {
      const topic = add('topic', topicOf(row), row)
      join(cat, topic)
      for (const word of words(topicOf(row)).slice(0, 3)) join(topic, add('word', word, row))
    } else {
      if (row.region.trim()) join(add('region', row.region.trim(), row), cat)
      join(cat, add('stage', row.stage, row))
    }
  }
  const kinds: Kind[] = mode === 'topik' ? ['category', 'topic', 'word'] : ['region', 'category', 'stage']
  const columns = kinds.map((kind) =>
    [...entries.values()]
      .filter((n) => n.kind === kind)
      .sort((a, b) => b.rows.length - a.rows.length || a.label.localeCompare(b.label, 'id'))
      .slice(0, expanded ? 12 : 5),
  )
  const height = 70 + Math.max(3, ...columns.map((c) => c.length)) * 56
  const nodes: Node[] = columns.flatMap((col, idx) =>
    col.map((n, i) => ({
      ...n,
      x: 100 + idx * 260,
      y: 45 + ((i + 0.5) * (height - 65)) / Math.max(1, col.length),
      color:
        n.kind === 'category'
          ? getCategoryColor(n.label)
          : n.kind === 'stage'
            ? (STAGE_COLORS[n.label] ?? '#465e80')
            : n.kind === 'topic'
              ? '#0f766e'
              : '#395b75',
    })),
  )
  const index = new Map(nodes.map((n) => [n.id, n]))
  const edges = [...weights.values()].filter((e) => index.has(e.from) && index.has(e.to))
  return {
    nodes,
    index,
    edges,
    height,
    max: Math.max(1, ...nodes.map((n) => n.rows.length)),
    heads: mode === 'topik' ? ['Kategori', 'Topik judul', 'Istilah'] : ['Wilayah', 'Kategori', 'Tahap'],
  }
}
function summary(rows: GeoRow[], field: 'region' | 'sentiment') {
  const map = new Map<string, number>()
  for (const row of rows) {
    const name = row[field]
    if (name) map.set(name, (map.get(name) ?? 0) + 1)
  }
  return [...map]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([n, v]) => n + ' (' + v + ')')
    .join(', ')
}
export function TopicNetwork({
  items,
  selectedCategory,
  onSelectCategory,
  onSelectRegion,
  onSelectStage,
  sourceLabel = 'Aspirasi publik terhubung',
  exploreBasePath = '/terhubung/publik',
}: {
  items: GeoRow[]
  selectedCategory: string
  onSelectCategory: (v: string) => void
  onSelectRegion: (v: string) => void
  onSelectStage?: (v: string) => void
  sourceLabel?: string
  exploreBasePath?: string
}) {
  const [mode, setMode] = useState('topik'),
    [query, setQuery] = useState(''),
    [expanded, setExpanded] = useState(false),
    [id, setId] = useState(''),
    [scale, setScale] = useState(1)
  const stage = useRef<HTMLDivElement>(null),
    drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const graph = useMemo(() => graphFor(items, mode, query, expanded), [items, mode, query, expanded]),
    active = graph.index.get(id)
  const connected = new Set(
    active
      ? [
          active.id,
          ...graph.edges.filter((e) => e.from === active.id || e.to === active.id).flatMap((e) => [e.from, e.to]),
        ]
      : [],
  )
  function reset() {
    setId('')
    setQuery('')
    setScale(1)
    setExpanded(false)
    stage.current?.scrollTo(0, 0)
  }
  const topics = mode === 'topik'
  return (
    <section className="panel stack geo-network" aria-label="Eksplorasi jejaring topik">
      <header>
        <div className="geo-kicker">
          <Network size={16} />
          {sourceLabel}
        </div>
        <h3>{topics ? 'Semantic Topic Network' : 'Jaringan pengetahuan'}</h3>
        <p>
          {topics
            ? 'Hubungan kategori, topik judul, dan kata yang muncul bersama.'
            : 'Hubungan wilayah, kategori, dan tahap pada aspirasi yang sama.'}{' '}
          Ukuran simpul menunjukkan jumlah aspirasi. Garis menunjukkan frekuensi keterkaitan.
        </p>
      </header>
      <div className="geo-net-bar">
        <div role="group" aria-label="Jenis jaringan">
          {[
            ['topik', 'Jejaring topik'],
            ['relasi', 'Wilayah & tahap'],
          ].map(([key, label]) => (
            <button
              type="button"
              key={key}
              aria-pressed={mode === key}
              onClick={() => {
                setMode(key)
                reset()
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          aria-label="Cari simpul jaringan"
          placeholder="Cari topik atau wilayah…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setId('')
          }}
        />
      </div>
      <div className="geo-net-tools">
        <button
          aria-label="Perkecil jaringan"
          disabled={scale <= 0.75}
          onClick={() => setScale((s) => Math.max(0.75, s - 0.25))}
        >
          <Minus size={15} />
        </button>
        <span>{Math.round(scale * 100)}%</span>
        <button
          aria-label="Perbesar jaringan"
          disabled={scale >= 2}
          onClick={() => setScale((s) => Math.min(2, s + 0.25))}
        >
          <Plus size={15} />
        </button>
        <button aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Ringkas klaster' : 'Perluas klaster'}
        </button>
        <button onClick={reset}>
          <RotateCcw size={14} />
          Reset jaringan
        </button>
      </div>
      {graph.nodes.length ? (
        <div
          ref={stage}
          className="geo-net-stage"
          tabIndex={0}
          aria-label="Diagram jaringan. Geser untuk menjelajah atau gunakan tombol panah saat area difokuskan."
          onPointerDown={(e) => {
            if ((e.target as Element).closest('[role=button]')) return
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              left: e.currentTarget.scrollLeft,
              top: e.currentTarget.scrollTop,
            }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (drag.current)
              e.currentTarget.scrollTo(
                drag.current.left + drag.current.x - e.clientX,
                drag.current.top + drag.current.y - e.clientY,
              )
          }}
          onPointerUp={() => {
            drag.current = null
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
        >
          <svg
            viewBox={'0 0 720 ' + graph.height}
            style={{ width: 'max(' + scale * 100 + '%, ' + scale * 580 + 'px)' }}
            role="group"
            aria-label="Simpul dan relasi"
          >
            {graph.heads.map((h, i) => (
              <text className="geo-graph-head" key={h} x={100 + i * 260} y={22} textAnchor="middle">
                {h}
              </text>
            ))}
            {graph.edges.map((e) => {
              const a = graph.index.get(e.from)!,
                b = graph.index.get(e.to)!,
                mid = (a.x + b.x) / 2
              return (
                <path
                  key={e.from + '|' + e.to}
                  d={
                    'M' + a.x + ' ' + a.y + ' C' + mid + ' ' + a.y + ' ' + mid + ' ' + b.y + ' ' + b.x + ' ' + b.y
                  }
                  fill="none"
                  stroke={b.color}
                  strokeWidth={Math.min(5, 1 + Math.sqrt(e.count))}
                  opacity={!active || active.id === a.id || active.id === b.id ? 0.48 : 0.06}
                />
              )
            })}
            {graph.nodes.map((n) => {
              const select = () => setId(id === n.id ? '' : n.id),
                r = 6 + 8 * Math.sqrt(n.rows.length / graph.max)
              return (
                <g
                  key={n.id}
                  role="button"
                  aria-label={n.label + ' · ' + n.rows.length + ' aspirasi'}
                  aria-pressed={n.id === active?.id}
                  tabIndex={0}
                  className="geo-graph-node"
                  opacity={active && !connected.has(n.id) ? 0.35 : 1}
                  onClick={select}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault()
                      select()
                    }
                  }}
                >
                  <title>{n.label}</title>
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={r}
                    fill={n.color}
                    stroke={n.id === active?.id ? '#0b2534' : 'white'}
                    strokeWidth="2"
                  />
                  <text x={n.x} y={n.y + 3} textAnchor="middle" fill="white" fontSize="9">
                    {n.rows.length}
                  </text>
                  <text x={n.x} y={n.y + r + 13} className="geo-node-label" textAnchor="middle">
                    {n.label.length > 25 ? n.label.slice(0, 24) + '…' : n.label}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      ) : (
        <div role="status">Tidak ada simpul yang sesuai.</div>
      )}
      {active && (
        <article className="geo-readout">
          <h4>{active.label}</h4>
          <p>
            {active.rows.length} aspirasi terkait · {summary(active.rows, 'region')}
          </p>
          <p>
            Istilah: {[...new Set(active.rows.flatMap((r) => words(topicOf(r))))].slice(0, 6).join(', ')}.
            Sentimen: {summary(active.rows, 'sentiment') || 'belum tersedia'}.
          </p>
          {active.rows.slice(0, 3).map((r) => (
            <Link key={r.id} to={exploreBasePath + '?id=' + encodeURIComponent(r.id)}>
              {r.title}
            </Link>
          ))}
          {['region', 'category', 'stage'].includes(active.kind) && (
            <button
              className="btn"
              onClick={() => {
                if (active.kind === 'region') onSelectRegion(active.label)
                if (active.kind === 'category')
                  onSelectCategory(active.label === selectedCategory ? '' : active.label)
                if (active.kind === 'stage') onSelectStage?.(active.label)
              }}
            >
              Terapkan sebagai filter
            </button>
          )}
        </article>
      )}
    </section>
  )
}
