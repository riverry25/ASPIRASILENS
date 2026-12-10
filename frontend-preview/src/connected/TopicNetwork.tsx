import { useMemo, useState } from 'react'
import { Network, RotateCcw } from 'lucide-react'
import type { Row } from './api'
import { getCategoryColor, STAGE_COLORS } from '../styles/tokens'

type GraphNode = {
  id: string
  kind: 'region' | 'category' | 'stage'
  label: string
  count: number
  x: number
  y: number
  color: string
}

type GraphEdge = {
  from: string
  to: string
  weight: number
}

export function TopicNetwork({
  items,
  selectedCategory,
  onSelectCategory,
  onSelectRegion,
}: {
  items: Row[]
  selectedCategory: string
  onSelectCategory: (cat: string) => void
  onSelectRegion: (reg: string) => void
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const graph = useMemo(() => {
    const regionMap = new Map<string, { label: string; count: number }>()
    const catMap = new Map<string, number>()
    const stageMap = new Map<string, number>()
    const edgeMap = new Map<string, number>()

    for (const r of items) {
      const regKey = r.region.trim().toLowerCase()
      if (regKey) {
        const prev = regionMap.get(regKey) ?? { label: r.region.trim(), count: 0 }
        prev.count += 1
        regionMap.set(regKey, prev)
      }
      catMap.set(r.category, (catMap.get(r.category) ?? 0) + 1)
      stageMap.set(r.stage, (stageMap.get(r.stage) ?? 0) + 1)

      if (regKey) {
        const k1 = `reg:${regKey}->cat:${r.category}`
        edgeMap.set(k1, (edgeMap.get(k1) ?? 0) + 1)
      }
      const k2 = `cat:${r.category}->stg:${r.stage}`
      edgeMap.set(k2, (edgeMap.get(k2) ?? 0) + 1)
    }

    const regions = Array.from(regionMap.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 6)
    const cats = Array.from(catMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
    const stages = Array.from(stageMap.entries()).sort((a, b) => b[1] - a[1])

    const nodes: GraphNode[] = []
    const placeCol = (count: number, idx: number, height: number) =>
      count <= 1 ? height / 2 : 52 + (idx * (height - 104)) / (count - 1)

    const H = 320
    regions.forEach(([key, val], i) => {
      nodes.push({
        id: `reg:${key}`,
        kind: 'region',
        label: val.label,
        count: val.count,
        x: 110,
        y: placeCol(regions.length, i, H),
        color: '#1E3A4C',
      })
    })
    cats.forEach(([cat, count], i) => {
      nodes.push({
        id: `cat:${cat}`,
        kind: 'category',
        label: cat,
        count,
        x: 360,
        y: placeCol(cats.length, i, H),
        color: getCategoryColor(cat),
      })
    })
    stages.forEach(([stg, count], i) => {
      nodes.push({
        id: `stg:${stg}`,
        kind: 'stage',
        label: stg,
        count,
        x: 610,
        y: placeCol(stages.length, i, H),
        color: STAGE_COLORS[stg] ?? '#64748B',
      })
    })

    const nodeIndex = new Map(nodes.map((n) => [n.id, n]))
    const edges: GraphEdge[] = []
    for (const [k, weight] of edgeMap.entries()) {
      const [from, to] = k.split('->')
      if (nodeIndex.has(from) && nodeIndex.has(to)) edges.push({ from, to, weight })
    }

    return { nodes, nodeIndex, edges }
  }, [items])

  const activeId = selectedId ?? (selectedCategory ? `cat:${selectedCategory}` : null)
  const activeNode = activeId ? graph.nodeIndex.get(activeId) : null

  const connectedIds = useMemo(() => {
    if (!activeId) return new Set<string>()
    const set = new Set<string>([activeId])
    for (const e of graph.edges) {
      if (e.from === activeId) set.add(e.to)
      if (e.to === activeId) set.add(e.from)
    }
    return set
  }, [activeId, graph.edges])

  const handleSelect = (n: GraphNode) => {
    const next = activeId === n.id ? null : n.id
    setSelectedId(next)
    if (n.kind === 'category') onSelectCategory(next ? n.label : '')
    if (n.kind === 'region') onSelectRegion(next ? n.label : '')
  }

  return (
    <section className="panel stack" aria-label="Jaringan Keterkaitan Wilayah, Kategori, dan Tahap">
      <div className="map3d-head">
        <div>
          <span className="eyebrow-tag">
            <Network size={12} style={{ display: 'inline', verticalAlign: '-2px' }} /> KNOWLEDGE GRAPH · KO-OKURENSI DATA NYATA
          </span>
          <h3>Jaringan Hubungan Wilayah → Kategori → Tahap</h3>
          <p className="muted">
            Klik simpul untuk menyorot relasi langsung pada data publik Supabase (bukan embedding AI).
          </p>
        </div>
        {(activeId || selectedCategory) && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setSelectedId(null)
              onSelectCategory('')
            }}
          >
            <RotateCcw size={14} /> Reset Pilihan
          </button>
        )}
      </div>

      <div className="graph-stage">
        <svg viewBox="0 0 720 320" className="graph-svg" role="img" aria-label="Graf hubungan wilayah, kategori, dan tahap">
          <g className="graph-col-heads" aria-hidden="true">
            <text x="110" y="22" textAnchor="middle">WILAYAH</text>
            <text x="360" y="22" textAnchor="middle">KATEGORI KEBUTUHAN</text>
            <text x="610" y="22" textAnchor="middle">TAHAP LAYANAN</text>
          </g>

          {graph.edges.map((e) => {
            const a = graph.nodeIndex.get(e.from)
            const b = graph.nodeIndex.get(e.to)
            if (!a || !b) return null
            const lit = !activeId || e.from === activeId || e.to === activeId
            const cx = (a.x + b.x) / 2
            return (
              <path
                key={e.from + '->' + e.to}
                d={`M ${a.x} ${a.y} C ${cx} ${a.y}, ${cx} ${b.y}, ${b.x} ${b.y}`}
                fill="none"
                stroke={lit ? b.color : '#cbd5e1'}
                strokeWidth={Math.min(6, 1.5 + e.weight * 1.1)}
                strokeOpacity={lit ? 0.65 : 0.16}
              />
            )
          })}

          {graph.nodes.map((n) => {
            const dimmed = activeId !== null && !connectedIds.has(n.id)
            const isSel = activeId === n.id
            const r = Math.min(22, 10 + n.count * 2.2)
            return (
              <g
                key={n.id}
                className="graph-node"
                tabIndex={0}
                role="button"
                aria-label={`${n.label}: ${n.count} aspirasi`}
                aria-pressed={isSel}
                opacity={dimmed ? 0.3 : 1}
                onClick={() => handleSelect(n)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleSelect(n)
                  }
                }}
              >
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={r}
                  fill={n.color}
                  stroke={isSel ? '#0F172A' : '#FFFFFF'}
                  strokeWidth={isSel ? 3 : 2}
                />
                <text x={n.x} y={n.y + 4} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                  {n.count}
                </text>
                <text
                  x={n.x}
                  y={n.y + r + 15}
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize="11.5"
                  fontWeight={isSel ? '700' : '600'}
                >
                  {n.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {activeNode && (
        <div className="graph-readout">
          <strong>{activeNode.label}</strong>
          <span>
            {activeNode.count} aspirasi publik terhubung langsung dalam koleksi saat ini.
          </span>
        </div>
      )}
    </section>
  )
}
