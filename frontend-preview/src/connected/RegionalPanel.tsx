import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { STAGE_COLORS, STAGE_ORDER } from '../styles/tokens'
import { CITIES, exploreUrl, rowDate, type GeoRow as Row } from './geoData'

const tabs = [
  { key: 'overview', label: 'Ringkasan' },
  { key: 'categories', label: 'Kategori' },
  { key: 'stages', label: 'Tahap' },
  { key: 'recent', label: 'Terbaru' },
] as const

type Tab = (typeof tabs)[number]['key'] | 'detail'
type Props = {
  id: string
  hidden: boolean
  items: Row[]
  timeFilteredItems: Row[]
  selectedRegion: string
  onSelectRegion: (value: string) => void
  selectedCategory: string
  onSelectCategory?: (value: string) => void
  selectedStage: string
  onSelectStage?: (value: string) => void
  cutoff: string
  exploreBasePath: string
  exploreParams?: URLSearchParams
  sourceLabel: string
  linkedPrograms?: { id: string; title: string; category: string; region: string }[]
  summary?: ReactNode
  timeline?: ReactNode
  detail?: ReactNode
}

export function RegionalPanel({
  id, hidden, items, timeFilteredItems, selectedRegion, onSelectRegion, selectedCategory, onSelectCategory,
  selectedStage, onSelectStage, cutoff, exploreBasePath, exploreParams, sourceLabel, linkedPrograms,
  summary, timeline, detail,
}: Props) {
  const [rightTab, setRightTab] = useState<Tab>('overview')
  const visibleTabs = detail ? [...tabs, { key: 'detail' as const, label: 'Topik' }] : tabs
  const panelKey = selectedRegion.trim().toLowerCase()
  const activeRows = panelKey
    ? timeFilteredItems.filter((row) => row.region.trim().toLowerCase() === panelKey)
    : timeFilteredItems
  const latest = [...activeRows].sort((a, b) => rowDate(b).localeCompare(rowDate(a)))
  const listUrl = (recordId = '') =>
    exploreUrl(exploreBasePath, exploreParams, selectedRegion, selectedCategory, selectedStage, cutoff, recordId)
  const categories = Array.from(
    activeRows.reduce((counts, row) => counts.set(row.category, (counts.get(row.category) ?? 0) + 1), new Map<string, number>()),
  ).sort((a, b) => b[1] - a[1])
  const stages = [...new Set([...STAGE_ORDER, ...items.map((row) => row.stage)])].map((stage) => ({
    stage,
    count: activeRows.filter((row) => row.stage === stage).length,
    color: STAGE_COLORS[stage] ?? 'var(--chart-blue)',
  }))
  const sentiments = new Map<string, number>()
  for (const row of activeRows) {
    if (row.sentiment) sentiments.set(row.sentiment, (sentiments.get(row.sentiment) ?? 0) + 1)
  }

  function stepTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let target: number
    switch (event.key) {
      case 'ArrowRight': target = (index + 1) % visibleTabs.length; break
      case 'ArrowLeft': target = (index - 1 + visibleTabs.length) % visibleTabs.length; break
      case 'Home': target = 0; break
      case 'End': target = visibleTabs.length - 1; break
      default: return
    }
    event.preventDefault()
    const { key } = visibleTabs[target]
    setRightTab(key)
    document.getElementById(id + '-tab-' + key)?.focus()
  }

  return (
    <aside className="cmd-right-panel" id={id} hidden={hidden} aria-label="Panel intelijen wilayah">
      <header className="cmd-region-header v41-inspector-head">
        <div>
          <small>Cakupan analisis</small>
          <h2>{selectedRegion || 'Seluruh Indonesia'}</h2>
        </div>
        {selectedRegion && (
          <button type="button" className="cmd-reset-pill" onClick={() => onSelectRegion('')}>
            <RotateCcw size={12} aria-hidden="true" /> Nasional
          </button>
        )}
      </header>
      <div className="cmd-tabs" role="tablist" aria-label="Tab analisis wilayah">
        {visibleTabs.map(({ key, label }, index) => (
          <button
            key={key}
            id={id + '-tab-' + key}
            type="button"
            role="tab"
            tabIndex={rightTab === key ? 0 : -1}
            aria-selected={rightTab === key}
            aria-controls={id + '-body'}
            className={rightTab === key ? 'active' : ''}
            onClick={() => setRightTab(key)}
            onKeyDown={(event) => stepTab(event, index)}
          >
            {label}
          </button>
        ))}
      </div>
      <div id={id + '-body'} className="cmd-tab-body" role="tabpanel" aria-labelledby={id + '-tab-' + rightTab}>
        {rightTab === 'overview' && (
          <>
            {panelKey && !CITIES.some((city) => city.key === panelKey) && (
              <p className="muted">Koordinat wilayah belum tersedia. Ringkasan tetap mencakup kiriman wilayah ini.</p>
            )}
            {summary ?? (
              <div className="v41-inspector-count"><strong>{activeRows.length.toLocaleString('id-ID')}</strong><span>Aspirasi dalam cakupan peta</span></div>
            )}
            {timeline && <div className="v41-inspector-trend">{timeline}</div>}
            <p className="v41-panel-source">{sourceLabel} · {activeRows.length.toLocaleString('id-ID')} laporan sesuai filter</p>
          </>
        )}
        {rightTab === 'categories' && (
          <>
            <h3>Distribusi kategori</h3>
            {categories.length ? (
              <ul className="v41-direct-list">
                {categories.map(([category, count]) => {
                  const percent = Math.round((count / activeRows.length) * 100)
                  return (
                    <li key={category}>
                      <div className="v41-direct-value">
                        {onSelectCategory ? (
                          <button type="button" aria-pressed={selectedCategory === category}
                            onClick={() => onSelectCategory(selectedCategory === category ? '' : category)}>{category}</button>
                        ) : <span>{category}</span>}
                        <strong>{count} · {percent}%</strong>
                      </div>
                      {categories.length > 1 && <div className="v41-data-track" aria-hidden="true"><span style={{ width: percent + '%', background: 'var(--chart-blue)' }} /></div>}
                    </li>
                  )
                })}
              </ul>
            ) : <p className="muted">Belum ada data kategori.</p>}
            <p className="v41-panel-source">{sourceLabel} · n = {activeRows.length} laporan</p>
          </>
        )}
        {rightTab === 'stages' && (
          <>
            <h3>Tahap penanganan terakhir</h3>
            {activeRows.length > 0 && (
              <div className="v41-stage-strip" aria-hidden="true">
                {stages.filter(({ count }) => count > 0).map(({ stage, count, color }) => (
                  <span key={stage} style={{ flexGrow: count, backgroundColor: color }} />
                ))}
              </div>
            )}
            <ul className="v41-direct-list">
              {stages.map(({ stage, count, color }) => (
                <li className="v41-direct-value" key={stage}>
                  <span className="v41-stage-label">
                    <i aria-hidden="true" style={{ backgroundColor: color }} />
                    {onSelectStage ? (
                      <button type="button" aria-pressed={selectedStage === stage}
                        onClick={() => onSelectStage(selectedStage === stage ? '' : stage)}>{stage}</button>
                    ) : stage}
                  </span>
                  <strong>{count}</strong>
                </li>
              ))}
            </ul>
            <p className="v41-panel-source">{sourceLabel} · n = {activeRows.length} laporan</p>
          </>
        )}
        {rightTab === 'recent' && (
          <>
            <h3>Aspirasi terkini</h3>
            {latest.slice(0, 6).map((row) => (
              <article key={row.id} className="v41-inspector-record">
                <Link to={listUrl(row.id)}>{row.title}</Link>
                <small>{[row.region, row.stage, rowDate(row)].filter(Boolean).join(' · ')}</small>
                <p>{row.body}</p>
                {row.history.at(-1)?.note && <small>{row.history.at(-1)?.note}</small>}
              </article>
            ))}
            {!activeRows.length && <p className="muted">Belum ada aspirasi di wilayah ini.</p>}
          </>
        )}
        {rightTab === 'detail' && detail}
        <details className="geo-source-info">
          <summary>Sumber dan konteks wilayah</summary>
          <div>
            <p>{sourceLabel}. Jumlah menunjukkan laporan publik yang sesuai dengan filter aktif.</p>
            <p>Sentimen: {sentiments.size ? [...sentiments].map(([name, count]) => name + ' (' + count + ')').join(', ') : 'belum tersedia pada sumber ini'}.</p>
            {exploreBasePath.startsWith('/demo/') && linkedPrograms && (
              <p>Program terkait:{' '}
                {linkedPrograms.filter((program) => (!selectedRegion || program.region === selectedRegion) &&
                  (!selectedCategory || program.category === selectedCategory)).map((program) => (
                    <Link key={program.id} to={'/demo/program?id=' + program.id}>{program.title}{' '}</Link>
                  ))}
              </p>
            )}
            <p>Simbol ditempatkan pada pusat kota. Data titik individu dan poligon administrasi kota belum tersedia.</p>
            <a href="/atlas-LICENSE.txt" target="_blank" rel="noreferrer">Natural Earth 1:50m · world-atlas 2.0.2 (ISC)</a>
          </div>
        </details>
      </div>
      <Link className="cmd-cta-btn" to={listUrl()}>
        Lihat Aspirasi Wilayah <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </aside>
  )
}
