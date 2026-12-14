import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Minus, Plus, Scan, RotateCcw } from 'lucide-react'
import { getCategoryColor, STAGE_COLORS } from '../styles/tokens'
import { names, type Graph, type Item, type Mode, type Entity } from './needsNetwork'

const ink = (n: Entity) =>
  n.kind === 'stage'
    ? (STAGE_COLORS[n.label] ?? 'var(--theme-secondary)')
    : n.kind === 'category'
      ? getCategoryColor(n.label)
      : n.kind === 'topic'
        ? 'var(--chart-mint)'
        : 'var(--chart-blue)'
const summary = (n: Item) =>
  ('kind' in n ? names[n.kind] + ' · ' : '') + n.label + ' · ' + n.rows.length + ' laporan'

function layout(graph: Graph, mode: Mode, width: number) {
  const organic = mode === 'topics'
  const short = width < 540
  const count = Math.max(...graph.columns.map((c) => c.length))
  const total = graph.columns[0].reduce((sum, n) => sum + n.rows.length, 0)
  const gap = short ? 68 : 56
  const height = organic ? Math.max(350, count * 92 + 48) : Math.max(330, 160 + count * gap)
  const unit = Math.min(mode === 'service' ? 26 : 54, (height - 112 - (count - 1) * gap) / total)
  const points = new Map<string, { x: number; y: number; r: number }>()
  const center = width / 2
  const step = width * (short ? 0.33 : 0.35)
  for (const [i, col] of graph.columns.entries()) {
    let y = (height + 40 - unit * total - (col.length - 1) * gap) / 2
    for (const [j, n] of col.entries()) {
      const r =
        count > 3
          ? 14 + 13 * Math.sqrt(n.rows.length / total)
          : (short ? 16 : 20) + (short ? 12 : 20) * Math.sqrt(n.rows.length / total)
      const x = center + (i - 1) * step
      if (organic) {
        const sway = short ? 0 : Math.min(width * 0.032, 32)
        const offset = col.length === 1 ? [18, -42, 20][i] : 0
        points.set(n.id, {
          x: x + sway * Math.sin(2 + j * 3 + i * 2),
          y: ((j + 0.5) / col.length) * (height - 44) + 4 + offset,
          r,
        })
      } else {
        points.set(n.id, { x, y, r: unit * n.rows.length })
        y += gap + unit * n.rows.length
      }
    }
  }
  const out = new Map<string, number>(),
    incoming = new Map<string, number>()
  const routes = graph.edges
    .slice()
    .sort(
      (a, b) =>
        points.get(a.from.id)!.y - points.get(b.from.id)!.y || points.get(a.to.id)!.y - points.get(b.to.id)!.y,
    )
    .map((edge) => {
      const a = points.get(edge.from.id)!,
        b = points.get(edge.to.id)!
      const w = unit * edge.rows.length
      const start = out.get(edge.from.id) ?? a.y,
        end = incoming.get(edge.to.id) ?? b.y
      out.set(edge.from.id, start + w)
      incoming.set(edge.to.id, end + w)
      const mid = (a.x + b.x) / 2
      const path = (size: number) =>
        organic
          ? 'M' +
            a.x +
            ' ' +
            a.y +
            ' Q' +
            mid +
            ' ' +
            ((a.y + b.y) / 2 + (a.y > b.y ? 42 : -42)) +
            ' ' +
            b.x +
            ' ' +
            b.y
          : `M${a.x} ${start} C${mid} ${start} ${mid} ${end} ${b.x} ${end} v${size} C${mid} ${end + size} ${mid} ${start + size} ${a.x} ${start + size}Z`
      return { edge, path, w }
    })
  return { points, routes, height, step, short }
}

export function NetworkCanvas({
  graph,
  mode,
  selected,
  match,
  pick,
  reset,
}: {
  graph: Graph
  mode: Mode
  selected?: Item
  match?: Set<string>
  pick: (n: Item) => void
  reset: () => void
}) {
  const frame = useRef<HTMLDivElement>(null)
  const [size, resize] = useState(720)
  const [zoom, setZoom] = useState(1)
  const [hover, setHover] = useState<Item>()
  const drag = useRef<{ x: number; y: number; left: number; top: number; moving: boolean } | null>(null)
  useLayoutEffect(() => {
    const el = frame.current!
    const observer = new ResizeObserver(() => resize(el.clientWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (!selected) return
    const el = frame.current?.querySelector('[aria-pressed=true]')
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [selected])
  const organic = mode === 'topics'
  const width = Math.max(330, size)
  const { points, routes, height, step, short } = useMemo(() => layout(graph, mode, width), [graph, mode, width])
  const volume = graph.columns[0].reduce((sum, n) => sum + n.rows.length, 0)
  const active = hover && graph.index.get(hover.id) === hover ? hover : selected
  const focus = active ? new Set(active.rows.map((r) => r.row.id)) : match
  const weight = (item: Item) => (focus ? item.rows.filter((r) => focus.has(r.row.id)).length : item.rows.length)
  const factor = zoom === 0 ? Math.min(size / width, Math.min(window.innerHeight * 0.65, 680) / height) : zoom
  function fit() {
    setZoom(0)
    frame.current?.scrollTo(0, 0)
  }
  function interactive(n: Item) {
    const choose = () => {
      if (!drag.current?.moving) pick(n)
    }
    return {
      role: 'button',
      tabIndex: 0,
      'aria-label': summary(n),
      'aria-pressed': selected?.id === n.id,
      onMouseEnter: () => setHover(n),
      onMouseLeave: () => setHover(undefined),
      onFocus: () => setHover(n),
      onBlur: () => setHover(undefined),
      onClick: choose,
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          pick(n)
        }
      },
    }
  }
  return (
    <div className="nx-plot">
      <div className="nx-controls">
        <button aria-label="Perkecil" title="Perkecil" onClick={() => setZoom(Math.max(0.5, factor - 0.25))}>
          <Minus />
        </button>
        <button title="Pas kanvas" aria-label="Pas kanvas" onClick={fit}>
          <Scan />
        </button>
        <button aria-label="Perbesar" title="Perbesar" onClick={() => setZoom(Math.min(3, factor + 0.25))}>
          <Plus />
        </button>
        <button
          title="Atur ulang"
          aria-label="Atur ulang jejaring"
          onClick={() => {
            setZoom(1)
            frame.current?.scrollTo(0, 0)
            reset()
          }}
        >
          <RotateCcw />
        </button>
      </div>
      <div
        className="nx-frame"
        ref={frame}
        tabIndex={0}
        aria-label="Kanvas jejaring, gunakan tombol panah untuk menggeser"
        onPointerDown={(e) => {
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            left: e.currentTarget.scrollLeft,
            top: e.currentTarget.scrollTop,
            moving: false,
          }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || !e.buttons || e.pointerType === 'touch') return
          const dx = e.clientX - d.x,
            dy = e.clientY - d.y
          if (Math.abs(dx) + Math.abs(dy) > 4) {
            d.moving = true
            e.currentTarget.setPointerCapture(e.pointerId)
            e.currentTarget.scrollTo(d.left - dx, d.top - dy)
          }
        }}
        onPointerUp={() => {
          drag.current = null
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
      >
        <svg
          className="stn-svg"
          role="group"
          aria-label="Hubungan laporan"
          width={width * factor}
          height={height * factor}
          viewBox={`0 0 ${width} ${height}`}
        >
          {!organic &&
            graph.kinds.map((kind, i) => (
              <text
                key={kind}
                x={width / 2 + (i - 1) * step}
                y={20}
                textAnchor="middle"
                fontSize={short ? 11 : 13}
                fill="var(--theme-secondary)"
              >
                {short ? names[kind].split(' ')[0] : names[kind]}
              </text>
            ))}
          {routes.map(({ edge, path, w }) => {
            const amount = weight(edge)
            const color = ink(mode === 'service' ? edge.to : edge.from)
            const stroke = 1 + Math.sqrt(edge.rows.length / volume) * 6
            return (
              <g key={edge.id} {...interactive(edge)} className="nx-edge">
                <path
                  d={path(w)}
                  fill={organic ? 'none' : color}
                  stroke={organic ? color : 'none'}
                  strokeWidth={stroke}
                  opacity={focus ? 0.1 : organic ? 0.32 : 0.5}
                />
                {focus && amount > 0 && (
                  <path
                    d={path((w * amount) / edge.rows.length)}
                    fill={organic ? 'none' : color}
                    stroke={organic ? color : 'none'}
                    strokeWidth={stroke}
                    opacity=".8"
                  />
                )}
                <path
                  d={path(w)}
                  fill={organic ? 'none' : 'transparent'}
                  stroke="transparent"
                  strokeWidth={organic ? 18 : 4}
                />
              </g>
            )
          })}
          {graph.nodes.map((n) => {
            const { x, y, r } = points.get(n.id)!
            const color = ink(n),
              chosen = active === n
            const size = short ? 11 : 14
            const label =
              n.label.length > Math.floor(step / (size * 0.66))
                ? n.label.slice(0, Math.floor(step / (size * 0.66)) - 1) + '…'
                : n.label
            const ly = organic ? y + r + 19 : y - 23
            return (
              <g
                key={n.id}
                {...interactive(n)}
                opacity={weight(n) ? 1 : 0.3}
                className="nx-node"
                textAnchor="middle"
                fill="var(--theme-foreground)"
              >
                {organic ? (
                  <>
                    <circle
                      cx={x}
                      cy={y}
                      r={r}
                      fill={n.kind === 'topic' ? color : 'color-mix(in srgb, ' + color + ' 14%, white)'}
                      stroke={color}
                      strokeWidth={chosen ? 4 : 1.5}
                    />
                    <text
                      x={x}
                      y={y + 5}
                      fontSize={short ? 14 : 18}
                      fontWeight="700"
                      fill={n.kind === 'topic' ? 'white' : 'currentColor'}
                    >
                      {n.rows.length}
                    </text>
                  </>
                ) : (
                  <>
                    <rect
                      x={x - 5}
                      y={y}
                      width="10"
                      height={r}
                      fill={color}
                      stroke={chosen ? 'currentColor' : 'none'}
                    />
                    <rect x={x - 14} y={y} width="28" height={Math.max(r, 12)} fill="transparent" />
                  </>
                )}
                <text
                  className="nx-label"
                  x={x}
                  y={ly}
                  textLength={Math.min(label.length * size * 0.57, step * (short ? 0.88 : 0.76))}
                  lengthAdjust="spacingAndGlyphs"
                  fontSize={size}
                  fontWeight="650"
                >
                  {label}
                </text>
                <text
                  className="nx-label"
                  x={x}
                  y={ly + 15}
                  fontSize={short ? 10 : 12}
                  fill="var(--theme-secondary)"
                >
                  {organic ? names[n.kind] : n.rows.length + ' laporan'}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="nx-caption">
        {hover && graph.index.get(hover.id) === hover
          ? summary(hover)
          : organic
            ? 'Lingkaran dan garis membesar sesuai akar jumlah laporan. Pilih hubungan untuk melihat sumber.'
            : 'Lebar pita sebanding dengan jumlah laporan unik. Pilih pita untuk melihat sumber.'}
      </div>
    </div>
  )
}
