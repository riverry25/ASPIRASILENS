import { useMemo, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Maximize2, Minimize2, Search, X } from 'lucide-react'
import { NetworkCanvas } from './NetworkCanvas'
import {
  buildNetwork,
  prepare,
  normalize,
  names,
  modes,
  type Mode,
  type Item,
  type Kind,
  type RecordPath,
} from './needsNetwork'
import type { GeoRow } from './geoData'
import './network.css'

function counts(rows: RecordPath[], kind: Kind) {
  const sums = new Map<string, number>()
  for (const r of rows) sums.set(r[kind], (sums.get(r[kind]) ?? 0) + 1)
  return [...sums].sort((a, b) => b[1] - a[1])
}

export function TopicNetwork({
  items,
  onSelectCategory,
  onSelectRegion,
  onSelectStage,
  sourceLabel,
  exploreBasePath = '/aspirasi',
}: {
  items: GeoRow[]
  selectedCategory: string
  onSelectCategory: (s: string) => void
  onSelectRegion: (s: string) => void
  onSelectStage?: (s: string) => void
  sourceLabel?: string
  exploreBasePath?: string
}) {
  const [mode, setMode] = useState<Mode>('topics')
  const [query, search] = useState('')
  const [all, expand] = useState(false)
  const [id, select] = useState('')
  const [wide, enlarge] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const records = useMemo(() => prepare(items), [items])
  const graph = useMemo(() => buildNetwork(records, mode, all), [records, mode, all])
  const active = graph.index.get(id)
  const [lost, notify] = useState(false)
  const [previous, remember] = useState(graph)
  if (previous !== graph) {
    remember(graph)
    notify(!!id && !active)
    if (id && !active) select('')
  }
  const q = normalize(query)
  const results = useMemo(
    () =>
      q
        ? graph.nodes.filter(
            (n) => normalize(n.label).includes(q) || n.rows.some((r) => normalize(r[n.kind]).includes(q)),
          )
        : [],
    [graph, q],
  )
  const match = useMemo(
    () => (q ? new Set(results.flatMap((n) => n.rows.map((r) => r.row.id))) : undefined),
    [results, q],
  )
  const rows = active?.rows ?? records
  const [limit, setLimit] = useState(10)
  const terms = [...new Set(rows.flatMap((r) => r.terms))]
  const stages = counts(rows, 'stage')
  const amount = (...values: string[]) => stages.reduce((n, [s, v]) => n + (values.includes(s) ? v : 0), 0)
  const apply = { region: onSelectRegion, category: onSelectCategory, stage: onSelectStage, topic: undefined }
  function pick(n: Item) {
    notify(false)
    setLimit(10)
    select(n.id)
    if (window.innerWidth < 800) panel.current?.scrollIntoView({ block: 'nearest' })
  }
  const service = mode === 'service'
  return (
    <section
      className="stn-studio nx"
      aria-label="Jejaring kebutuhan"
      data-wide={wide}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (wide) enlarge(false)
          else select('')
        }
      }}
    >
      <div className="nx-head">
        <div className="nx-modes">
          {(Object.keys(modes) as Mode[]).map((m) => (
            <button key={m} aria-pressed={m === mode} onClick={() => setMode(m)}>
              {modes[m]}
            </button>
          ))}
        </div>
        <button
          aria-label={wide ? 'Kecilkan kanvas' : 'Perluas kanvas'}
          title={wide ? 'Kecilkan kanvas' : 'Perluas kanvas'}
          onClick={() => enlarge(!wide)}
        >
          {wide ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      <div className="nx-body">
        <div className="nx-main">
          <div className="nx-line">
            <label>
              <Search />
              <input
                type="search"
                aria-label="Cari simpul"
                placeholder="Cari simpul…"
                value={query}
                onChange={(e) => {
                  search(e.target.value)
                  select('')
                  notify(false)
                  if (graph.hidden && e.target.value) expand(true)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && results[0]) pick(results[0])
                }}
              />
            </label>
            <span>
              {sourceLabel} · {records.length} laporan unik
            </span>
          </div>
          {q && (
            <div className="nx-results">
              {results.length
                ? results.map((n) => (
                    <button key={n.id} onClick={() => pick(n)}>
                      {names[n.kind]} · {n.label}
                    </button>
                  ))
                : 'Tidak ada simpul yang cocok.'}
            </div>
          )}
          {graph.hidden > 0 || all ? (
            <button className="nx-more" onClick={() => expand(!all)}>
              {all ? 'Ringkas kelompok' : graph.hidden + ' simpul dikelompokkan · Tampilkan semua'}
            </button>
          ) : null}
          {records.length ? (
            <NetworkCanvas
              key={mode}
              graph={graph}
              mode={mode}
              selected={active}
              match={match}
              pick={pick}
              reset={() => {
                search('')
                select('')
                expand(false)
                notify(false)
              }}
            />
          ) : (
            <p className="nx-caption">Tidak ada laporan yang memenuhi filter.</p>
          )}
          {service && records.length > 0 && (
            <details>
              <summary>Bandingkan wilayah dan tahap</summary>
              <div className="nx-table">
                <table>
                  <thead>
                    <tr>
                      <th>Wilayah</th>
                      {stages.map(([s]) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {counts(records, 'region').map(([region]) => (
                      <tr key={region}>
                        <th>{region}</th>
                        {stages.map(([s]) => (
                          <td key={s}>{records.filter((r) => r.region === region && r.stage === s).length}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
          <details>
            <summary>Daftar simpul dan hubungan ({graph.index.size})</summary>
            <div className="nx-index">
              {[...graph.index.values()].map((n) => (
                <button key={n.id} onClick={() => pick(n)}>
                  {'kind' in n ? names[n.kind] : 'Hubungan'} · {n.label} <b>{n.rows.length}</b>
                </button>
              ))}
            </div>
          </details>
        </div>
        <aside className="stn-inspector" ref={panel} aria-label="Detail jejaring">
          <div className="nx-over">
            {active ? ('kind' in active ? names[active.kind] : 'Hubungan terpilih') : 'Cakupan analisis'}
            {active && (
              <button aria-label="Tutup detail" onClick={() => select('')}>
                <X />
              </button>
            )}
          </div>
          {lost && <p role="status">Pilihan sebelumnya tidak tersedia di tampilan ini.</p>}
          <h3 aria-live="polite">
            {active?.label ??
              (service ? 'Penanganan saat ini' : mode === 'needs' ? 'Sebaran kebutuhan' : 'Kebutuhan warga')}
          </h3>
          <p>
            <strong>{rows.length}</strong> dari {records.length} laporan{' '}
            {records.length > 0 &&
              ' · ' +
                ((rows.length * 100) / records.length).toLocaleString('id-ID', { maximumFractionDigits: 1 }) +
                '%'}
          </p>
          <p>
            {service
              ? 'Tahap terakhir tiap laporan, bukan urutan waktu.'
              : mode === 'needs'
                ? 'Setiap laporan masuk ke satu topik utama berdasarkan judul dan uraian.'
                : 'Garis menghubungkan entitas dalam laporan yang sama. Topik dipilih dengan aturan frasa.'}
          </p>
          {records.length > 0 && records.length < 5 && (
            <p>Data masih terbatas. Sebaran ini hanya mencerminkan laporan yang masuk.</p>
          )}
          {active && 'kind' in active && active.raw && apply[active.kind] && (
            <button className="nx-apply" onClick={() => apply[active.kind]?.(active.raw)}>
              Terapkan filter {names[active.kind].toLowerCase()}
            </button>
          )}
          {service && (
            <dl>
              {[
                ['Menunggu respons', amount('Diterima', 'Diteruskan')],
                ['Dalam penanganan', amount('Ditanggapi', 'Ditindaklanjuti')],
                ['Selesai', amount('Diselesaikan')],
              ].map(([key, n]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{n}</dd>
                </div>
              ))}
            </dl>
          )}
          {rows.length > 0 &&
            (['topic', 'category', 'region', 'stage'] as Kind[]).map((k) => {
              if (!active && k !== (service ? 'region' : 'topic')) return null
              if (active && 'kind' in active && active.kind === k && !active.grouped) return null
              const parts = counts(rows, k)
              return (
                <div key={k}>
                  <h4>{names[k]}</h4>
                  {parts.slice(0, 5).map(([name, n]) => {
                    const target = graph.index.get(k + ':' + name.toLocaleLowerCase('id'))
                    return (
                      <div className="nx-row" key={name}>
                        {target ? (
                          <button onClick={() => pick(target)}>{name}</button>
                        ) : (
                          <span>{name || 'Tidak tercatat'}</span>
                        )}
                        <b>{n}</b>
                      </div>
                    )
                  })}
                  {parts.length > 5 && (
                    <details>
                      <summary>{parts.length - 5} lainnya</summary>
                      {parts.slice(5).map(([s, n]) => (
                        <p key={s}>
                          {s} · {n}
                        </p>
                      ))}
                    </details>
                  )}
                </div>
              )
            })}
          {active && terms.length > 0 && <p>Istilah terkait · {terms.slice(0, 6).join(', ')}</p>}
          {rows.length > 0 && (
            <details open={!!active}>
              <summary>Laporan pendukung ({rows.length})</summary>
              {rows.slice(0, limit).map(({ row }) => (
                <Link
                  key={row.id}
                  to={
                    exploreBasePath === '/aspirasi'
                      ? '/laporan/' + encodeURIComponent(row.id)
                      : exploreBasePath + '?id=' + encodeURIComponent(row.id)
                  }
                >
                  {row.title} <ArrowUpRight />
                  <small>
                    {row.region} · {row.stage}
                  </small>
                </Link>
              ))}
              {rows.length > limit && (
                <button onClick={() => setLimit(limit + 20)}>Lihat laporan berikutnya</button>
              )}
            </details>
          )}
        </aside>
      </div>
    </section>
  )
}
