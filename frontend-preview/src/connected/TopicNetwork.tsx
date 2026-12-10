import { useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Compass,
  Filter,
  GitBranch,
  Layers,
  Minus,
  Network,
  Orbit,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react'
import { getCategoryColor, STAGE_COLORS } from '../styles/tokens'
import { type GeoRow } from './geoData'
import './geo.css'
import './v3-studio.css'

type Kind = 'region' | 'category' | 'stage' | 'topic' | 'word'
type LayoutMode = 'radial' | 'flow' | 'relasi'
type Node = {
  id: string
  kind: Kind
  label: string
  rows: GeoRow[]
  x: number
  y: number
  color: string
  ring: number
}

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

function buildGraph(items: GeoRow[], mode: LayoutMode, query: string, expanded: boolean) {
  const entries = new Map<string, Omit<Node, 'x' | 'y' | 'color' | 'ring'>>()
  const weights = new Map<string, { from: string; to: string; count: number }>()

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
        (r.title + ' ' + r.body + ' ' + r.region + ' ' + r.category + ' ' + r.stage)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      )
    : items

  const isTopicGraph = mode !== 'relasi'
  for (const row of rows) {
    const cat = add('category', row.category, row)
    if (isTopicGraph) {
      const topic = add('topic', topicOf(row), row)
      join(cat, topic)
      for (const word of words(topicOf(row) + ' ' + row.body).slice(0, 4)) join(topic, add('word', word, row))
    } else {
      if (row.region.trim()) join(add('region', row.region.trim(), row), cat)
      join(cat, add('stage', row.stage, row))
    }
  }

  const kinds: Kind[] = isTopicGraph ? ['category', 'topic', 'word'] : ['region', 'category', 'stage']
  const limit = expanded ? 12 : 6
  const columns = kinds.map((kind) =>
    [...entries.values()]
      .filter((n) => n.kind === kind)
      .sort((a, b) => b.rows.length - a.rows.length || a.label.localeCompare(b.label, 'id'))
      .slice(0, limit),
  )

  const nodeColor = (n: { kind: Kind; label: string }) =>
    n.kind === 'category'
      ? getCategoryColor(n.label)
      : n.kind === 'stage'
        ? (STAGE_COLORS[n.label] ?? '#38BDF8')
        : n.kind === 'topic'
          ? '#38BDF8'
          : n.kind === 'region'
            ? '#60A5FA'
            : '#A78BFA'

  let nodes: Node[]
  let width = 760
  let height = 430

  if (mode === 'radial') {
    width = 760
    height = 460
    const cx = width / 2
    const cy = height / 2
    const radii = [82, 162, 224]
    nodes = columns.flatMap((col, ringIdx) => {
      const count = col.length
      if (!count) return []
      return col.map((n, i) => {
        const radius = ringIdx === 0 && count === 1 ? 0 : radii[ringIdx]
        const angleOffset = ringIdx === 0 ? -Math.PI / 2 : ringIdx === 1 ? -Math.PI / 3 : -Math.PI / 5
        const angle = angleOffset + (i / count) * Math.PI * 2
        return {
          ...n,
          ring: ringIdx,
          x: cx + Math.cos(angle) * radius * (ringIdx === 2 ? 1.32 : 1.15),
          y: cy + Math.sin(angle) * radius * 0.84,
          color: nodeColor(n),
        }
      })
    })
  } else {
    height = Math.max(320, 86 + Math.max(3, ...columns.map((c) => c.length)) * 62)
    nodes = columns.flatMap((col, idx) =>
      col.map((n, i) => ({
        ...n,
        ring: idx,
        x: 118 + idx * 262,
        y: 58 + ((i + 0.5) * (height - 84)) / Math.max(1, col.length),
        color: nodeColor(n),
      })),
    )
  }

  const index = new Map(nodes.map((n) => [n.id, n]))
  const edges = [...weights.values()].filter((e) => index.has(e.from) && index.has(e.to))
  const topWords = columns[2]?.slice(0, 6) ?? []

  return {
    nodes,
    index,
    edges,
    width,
    height,
    max: Math.max(1, ...nodes.map((n) => n.rows.length)),
    heads: isTopicGraph ? ['Kategori Inti', 'Klaster Topik', 'Istilah Kunci'] : ['Wilayah', 'Kategori', 'Tahap Layanan'],
    topWords,
    topHub: columns[0]?.[0],
  }
}

function summarizeField(rows: GeoRow[], field: 'region' | 'stage') {
  const map = new Map<string, number>()
  for (const row of rows) {
    const val = row[field]
    if (val) map.set(val, (map.get(val) ?? 0) + 1)
  }
  return [...map].sort((a, b) => b[1] - a[1]).slice(0, 5)
}

const KIND_LABELS: Record<Kind, string> = {
  category: 'Kategori',
  topic: 'Klaster Topik',
  word: 'Istilah Kunci',
  region: 'Wilayah',
  stage: 'Tahap Layanan',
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
  const gradPrefix = useId().replace(/:/g, '')
  const [mode, setMode] = useState<LayoutMode>('radial')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const [hoveredId, setHoveredId] = useState('')
  const [scale, setScale] = useState(1)
  const stageRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null)

  const graph = useMemo(() => buildGraph(items, mode, query, expanded), [items, mode, query, expanded])
  const focusId = hoveredId || selectedId
  const active = graph.index.get(selectedId)
  const focusNode = graph.index.get(focusId)

  const connected = useMemo(() => {
    if (!focusNode) return new Set<string>()
    return new Set([
      focusNode.id,
      ...graph.edges.filter((e) => e.from === focusNode.id || e.to === focusNode.id).flatMap((e) => [e.from, e.to]),
    ])
  }, [focusNode, graph.edges])

  function reset() {
    setSelectedId('')
    setHoveredId('')
    setQuery('')
    setScale(1)
    setExpanded(false)
    stageRef.current?.scrollTo(0, 0)
  }

  return (
    <section className="stn-studio" aria-label="Eksplorasi jejaring topik">
      {/* Studio Top Bar */}
      <header className="stn-bar">
        <div className="stn-title-group">
          <span className="stn-live-dot" aria-hidden="true" />
          <div>
            <div className="stn-kicker">
              <Network size={13} /> {sourceLabel}
            </div>
            <h3>Semantic Topic Network</h3>
          </div>
        </div>

        <div className="stn-mode-pills" role="group" aria-label="Jenis jaringan">
          {(
            [
              ['radial', 'Konstelasi Radial', Orbit],
              ['flow', 'Alur Semantik', GitBranch],
              ['relasi', 'Wilayah & Tahap', Compass],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              onClick={() => {
                setMode(key)
                reset()
              }}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </header>

      {/* Search & Controls Strip */}
      <div className="stn-toolbar">
        <label className="stn-search">
          <Search size={15} />
          <input
            aria-label="Cari simpul jaringan"
            placeholder="Cari topik, kategori, kata kunci, atau wilayah…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedId('')
            }}
          />
        </label>

        <div className="stn-tools-group">
          <button
            type="button"
            aria-label="Perkecil jaringan"
            disabled={scale <= 0.75}
            onClick={() => setScale((s) => Math.max(0.75, s - 0.25))}
          >
            <Minus size={14} />
          </button>
          <span className="stn-zoom-val">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            aria-label="Perbesar jaringan"
            disabled={scale >= 2}
            onClick={() => setScale((s) => Math.min(2, s + 0.25))}
          >
            <Plus size={14} />
          </button>
          <button type="button" aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>
            <Layers size={14} /> {expanded ? 'Ringkas' : 'Perluas'}
          </button>
          <button type="button" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* Main Studio Body: Left Obsidian Canvas + Right Semantic Inspector */}
      <div className="stn-body">
        <div
          ref={stageRef}
          className="stn-canvas-wrap"
          tabIndex={0}
          aria-label="Diagram jaringan. Arahkan kursor atau klik simpul untuk menyorot relasi semantik."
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
            if (drag.current) {
              e.currentTarget.scrollTo(
                drag.current.left + drag.current.x - e.clientX,
                drag.current.top + drag.current.y - e.clientY,
              )
            }
          }}
          onPointerUp={() => {
            drag.current = null
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
        >
          {graph.nodes.length ? (
            <svg
              className="stn-svg"
              viewBox={`0 0 ${graph.width} ${graph.height}`}
              style={{ width: `max(${scale * 100}%, ${scale * 620}px)` }}
              role="group"
              aria-label="Simpul dan relasi semantik"
            >
              <defs>
                <radialGradient id={`${gradPrefix}-aura`} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
                  <stop offset="60%" stopColor="#0284C7" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#090D16" stopOpacity="0" />
                </radialGradient>
                <filter id={`${gradPrefix}-glow`} x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                {graph.edges.map((e, idx) => {
                  const a = graph.index.get(e.from)!
                  const b = graph.index.get(e.to)!
                  return (
                    <linearGradient
                      key={idx}
                      id={`${gradPrefix}-e-${idx}`}
                      gradientUnits="userSpaceOnUse"
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                    >
                      <stop offset="0%" stopColor={a.color} />
                      <stop offset="100%" stopColor={b.color} />
                    </linearGradient>
                  )
                })}
              </defs>

              {/* Radial Orbit Guides or Column Headers */}
              {mode === 'radial' ? (
                <g className="stn-orbits" aria-hidden="true">
                  <ellipse cx={graph.width / 2} cy={graph.height / 2} rx="260" ry="190" fill={`url(#${gradPrefix}-aura)`} />
                  <ellipse cx={graph.width / 2} cy={graph.height / 2} rx="94" ry="70" className="stn-orbit-ring" />
                  <ellipse cx={graph.width / 2} cy={graph.height / 2} rx="186" ry="136" className="stn-orbit-ring" />
                  <ellipse cx={graph.width / 2} cy={graph.height / 2} rx="296" ry="188" className="stn-orbit-ring" />
                </g>
              ) : (
                graph.heads.map((h, i) => (
                  <g key={h}>
                    <rect
                      x={46 + i * 262}
                      y={12}
                      width={144}
                      height={26}
                      rx={13}
                      fill="rgba(30,41,59,0.85)"
                      stroke="rgba(148,163,184,0.2)"
                    />
                    <text className="stn-col-head" x={118 + i * 262} y={29} textAnchor="middle">
                      {h}
                    </text>
                  </g>
                ))
              )}

              {/* Gradient Curved Edges */}
              {graph.edges.map((e, idx) => {
                const a = graph.index.get(e.from)!
                const b = graph.index.get(e.to)!
                const isLit = !focusNode || focusNode.id === a.id || focusNode.id === b.id
                const pathD =
                  mode === 'radial'
                    ? `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - 14} ${b.x} ${b.y}`
                    : `M ${a.x} ${a.y} C ${(a.x + b.x) / 2} ${a.y} ${(a.x + b.x) / 2} ${b.y} ${b.x} ${b.y}`
                return (
                  <g key={e.from + '|' + e.to}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke={`url(#${gradPrefix}-e-${idx})`}
                      strokeWidth={isLit ? Math.min(4.8, 1.5 + Math.sqrt(e.count) * 1.1) : 1}
                      opacity={isLit ? 0.85 : 0.1}
                      className={isLit && focusNode ? 'stn-edge-active' : 'stn-edge'}
                    />
                  </g>
                )
              })}

              {/* Glowing Interactive Nodes */}
              {graph.nodes.map((n) => {
                const isSelected = n.id === selectedId
                const isLit = !focusNode || connected.has(n.id)
                const r = (n.ring === 0 ? 15 : n.ring === 1 ? 12 : 9.5) + 6 * Math.sqrt(n.rows.length / graph.max)
                const toggle = () => setSelectedId((prev) => (prev === n.id ? '' : n.id))
                return (
                  <g
                    key={n.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${n.label} · ${n.rows.length} aspirasi`}
                    aria-pressed={isSelected}
                    className="stn-node"
                    opacity={isLit ? 1 : 0.18}
                    onMouseEnter={() => setHoveredId(n.id)}
                    onMouseLeave={() => setHoveredId('')}
                    onClick={toggle}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault()
                        toggle()
                      }
                    }}
                  >
                    <title>{`${KIND_LABELS[n.kind]}: ${n.label} (${n.rows.length} aspirasi)`}</title>
                    <circle cx={n.x} cy={n.y} r={r + 8} fill={n.color} opacity={isSelected ? 0.32 : 0.14} />
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={r}
                      fill={n.color}
                      stroke={isSelected ? '#FFFFFF' : 'rgba(9,13,22,0.85)'}
                      strokeWidth={isSelected ? 2.8 : 2}
                      filter={isSelected || n.ring === 0 ? `url(#${gradPrefix}-glow)` : undefined}
                    />
                    <text x={n.x} y={n.y + 3.5} textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="700">
                      {n.rows.length}
                    </text>
                    <text x={n.x} y={n.y + r + 15} textAnchor="middle" className="stn-node-label">
                      {n.label.length > 22 ? n.label.slice(0, 21) + '…' : n.label}
                    </text>
                  </g>
                )
              })}
            </svg>
          ) : (
            <div className="stn-empty" role="status">
              Tidak ada simpul jaringan yang cocok dengan pencarian Anda.
            </div>
          )}

          {/* Legend Overlay */}
          <div className="stn-legend" aria-hidden="true">
            {mode !== 'relasi' ? (
              <>
                <span>
                  <i style={{ background: '#2563EB' }} /> Kategori
                </span>
                <span>
                  <i style={{ background: '#38BDF8' }} /> Topik
                </span>
                <span>
                  <i style={{ background: '#A78BFA' }} /> Istilah
                </span>
              </>
            ) : (
              <>
                <span>
                  <i style={{ background: '#60A5FA' }} /> Wilayah
                </span>
                <span>
                  <i style={{ background: '#2563EB' }} /> Kategori
                </span>
                <span>
                  <i style={{ background: '#059669' }} /> Tahap
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right Semantic Inspector Panel */}
        <aside className="stn-inspector" aria-label="Inspektor simpul jaringan">
          {active ? (
            <div className="stn-inspector-body">
              <div className="stn-ins-head">
                <span className="stn-ins-kind" style={{ color: active.color, borderColor: `${active.color}55` }}>
                  <i style={{ background: active.color }} /> {KIND_LABELS[active.kind]}
                </span>
                <button type="button" className="stn-ins-close" onClick={() => setSelectedId('')}>
                  Tutup
                </button>
              </div>
              <h4>{active.label}</h4>
              <p className="stn-ins-sub">
                Terhubung pada <strong>{active.rows.length}</strong> aspirasi publik dalam cakupan aktif.
              </p>

              <div className="stn-ins-sec">
                <small>SEBARAN WILAYAH</small>
                <div className="stn-ins-bars">
                  {summarizeField(active.rows, 'region').map(([reg, count]) => (
                    <div key={reg} className="stn-ins-bar-row">
                      <span>{reg}</span>
                      <b>{count}</b>
                    </div>
                  ))}
                </div>
              </div>

              <div className="stn-ins-sec">
                <small>ISTILAH TERKAIT</small>
                <div className="stn-ins-tags">
                  {[...new Set(active.rows.flatMap((r) => words(topicOf(r))))].slice(0, 6).map((w) => (
                    <span key={w}>{w}</span>
                  ))}
                </div>
              </div>

              <div className="stn-ins-sec">
                <small>ASPIRASI TERHUBUNG</small>
                <div className="stn-ins-links">
                  {active.rows.slice(0, 3).map((r) => (
                    <Link key={r.id} to={exploreBasePath + '?id=' + encodeURIComponent(r.id)}>
                      <span>{r.title}</span>
                      <ArrowUpRight size={14} />
                    </Link>
                  ))}
                </div>
              </div>

              {['region', 'category', 'stage'].includes(active.kind) && (
                <button
                  type="button"
                  className="btn primary stn-apply-btn"
                  onClick={() => {
                    if (active.kind === 'region') onSelectRegion(active.label)
                    if (active.kind === 'category')
                      onSelectCategory(active.label === selectedCategory ? '' : active.label)
                    if (active.kind === 'stage') onSelectStage?.(active.label)
                  }}
                >
                  <Filter size={15} /> Terapkan sebagai filter
                </button>
              )}
            </div>
          ) : (
            <div className="stn-inspector-body">
              <div className="stn-ins-kicker">
                <Sparkles size={14} /> RINGKASAN JARINGAN
              </div>
              <h4>Intelijen Keterkaitan Topik</h4>
              <p className="stn-ins-sub">
                Klik atau arahkan kursor pada simpul di kanvas untuk mengisolasi jalur koneksi dan melihat aspirasi
                terkait.
              </p>

              <div className="stn-stat-grid">
                <div>
                  <strong>{graph.nodes.length}</strong>
                  <span>Simpul aktif</span>
                </div>
                <div>
                  <strong>{graph.edges.length}</strong>
                  <span>Relasi terpetakan</span>
                </div>
                <div>
                  <strong>{items.length}</strong>
                  <span>Aspirasi dianalisis</span>
                </div>
              </div>

              {graph.topHub && (
                <div className="stn-ins-sec">
                  <small>KLASTER DOMINAN</small>
                  <button
                    type="button"
                    className="stn-hub-btn"
                    onClick={() => setSelectedId(graph.topHub!.id)}
                  >
                    <span>
                      <i style={{ background: getCategoryColor(graph.topHub.label) }} />
                      {graph.topHub.label}
                    </span>
                    <b>{graph.topHub.rows.length} laporan</b>
                  </button>
                </div>
              )}

              {graph.topWords.length > 0 && (
                <div className="stn-ins-sec">
                  <small>ISTILAH PALING SERING MUNCUL</small>
                  <div className="stn-ins-tags is-interactive">
                    {graph.topWords.map((w) => (
                      <button key={w.id} type="button" onClick={() => setSelectedId(w.id)}>
                        #{w.label} <b>{w.rows.length}</b>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}
