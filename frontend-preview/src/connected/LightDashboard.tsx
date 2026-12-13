import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, MapPin, Layers, Mountain, List, ArrowRight } from 'lucide-react'
import { DatedTrend } from './DatedTrend'
import Relief from './DashboardTerrain'
import type { Row } from './api'
import { exploreUrl, inSnapshot } from './geoData'
import './LightDashboard.css'

const label = (value: string) => value.trim().replace(/\b\w/g, c => c.toUpperCase())
const options = (values: string[]) => [...new Set(values.filter(Boolean))].sort()
const groups = [
  { name: 'Menunggu respons', stages: ['Diterima', 'Diteruskan'], color: '#d79139' },
  { name: 'Dalam penanganan', stages: ['Ditanggapi', 'Ditindaklanjuti'], color: '#237ea7' },
  { name: 'Selesai', stages: ['Diselesaikan'], color: '#087765' },
]

export default function LightDashboard({
  data, region: selected, category, until, stage, choose, filter, reset, setStage, setUntil, refresh, action, nationalTotal, embedded = false,
}: {
  embedded?: boolean
  data: Row[]
  region: string
  category: string
  until: string
  stage: string
  choose: (region: string) => void
  filter: (category: string) => void
  reset: () => void
  setStage: (value: string) => void
  setUntil: (value: string) => void
  refresh: () => void
  action?: ReactNode
  nationalTotal: number
}) {
  const region = label(selected)
  const [follow, setFollow] = useState(false)
  const [list, showList] = useState(false)
  const all = useMemo(() => data.map(r => ({ ...r, original: r.region, region: label(r.region) })), [data])
  const coverage = useMemo(() => all.filter(r => inSnapshot(r, until) && (!stage || r.stage === stage) && (!category || category === r.category) && (!follow || groups[1].stages.includes(r.stage) || groups[2].stages.includes(r.stage))), [all, category, follow, stage, until])
  const rows = coverage.filter(r => !region || region === r.region)
  const cities = options(all.map(r => r.region))
  const stats = groups.map(g => ({ ...g, count: rows.filter(r => g.stages.includes(r.stage)).length }))
  const original = (name: string) => all.find(r => r.region === name)?.original ?? name
  const query = exploreUrl('/aspirasi', undefined, original(region), category, stage, until)
  return <div className="ld-dashboard">
    <div className="ld-tools">
      {embedded ? <strong>Persebaran kebutuhan</strong> : <>
        <label><MapPin size={16}/><select aria-label="Wilayah" value={region} onChange={e => choose(original(e.target.value))}>
          <option value="">Seluruh Indonesia</option>{cities.map(c => <option key={c}>{c}</option>)}
        </select></label>
        <label><Layers size={16}/><select aria-label="Kategori" value={category} onChange={e => filter(e.target.value)}>
          <option value="">Semua kategori</option>{options(all.map(r => r.category)).map(c => <option key={c}>{c}</option>)}
        </select></label>
        <button className="ld-follow" aria-pressed={follow} onClick={() => setFollow(!follow)}>Sudah direspons</button>
        {(stage || until) && <button onClick={() => { setFollow(false); reset() }}>{[stage, until && 'Hingga ' + until].filter(Boolean).join(' · ')} · Reset</button>}
      </>}
      <div>
        <button aria-pressed={!list} onClick={() => showList(false)}><Mountain size={16}/> Peta 3D</button>
        <button aria-pressed={list} onClick={() => showList(true)}><List size={16}/> Daftar wilayah</button>
      </div>
    </div>
    <section className={list ? 'ld-list' : 'ld-map'}>
      <div className="ld-heading">
        <h2>{region || 'Sebaran aspirasi'}</h2>
        <p>{rows.length} laporan publik · {region ? category || 'Semua kategori' : new Set(coverage.map(r => r.region)).size + ' wilayah'}</p>
      </div>
      {list ? cities.map(city => <button key={city} aria-pressed={city === region} onClick={() => choose(region === city ? '' : original(city))}>
        {city}<b>{coverage.filter(r => r.region === city).length} laporan</b></button>)
        : <Relief rows={coverage} region={region} choose={name => choose(original(name))}/>}
    </section>
    <aside aria-label="Ringkasan wilayah">
      <small>Ringkasan wilayah</small>
      <h2>{region || 'Seluruh Indonesia'}</h2>
      <div className="ld-total"><strong className="kpi-val">{rows.length}</strong> aspirasi publik</div>
      <div className="ld-bar">{stats.map(g => <span key={g.name} style={{ background: g.color, flex: g.count }} />)}</div>
      {stats.map(g => <div key={g.name} className="ld-stat"><i style={{ background: g.color }}/>{g.name}<b>{g.count}</b></div>)}
      {nationalTotal > data.length && <p>Data nasional mencakup {data.length} dari {nationalTotal} laporan.</p>}
      <details className="ld-trend">
        <summary>Tren dan filter lanjutan</summary>
        {!embedded && <label>Tahap penanganan
          <select value={stage} onChange={e => setStage(e.target.value)}>
            <option value="">Semua tahap</option>
            {options(data.map(row => row.stage)).map(value => <option key={value}>{value}</option>)}
          </select>
        </label>}
        <label>Hingga tanggal
          <input type="date" value={until} onChange={e => setUntil(e.target.value)} />
        </label>
        <DatedTrend rows={rows} sourceLabel="Data Publik Langsung" />
        {!embedded && <button onClick={refresh}>Muat ulang</button>}
      </details>
      {action}
      <h3>Laporan terbaru</h3>
      {!rows.length && <p>Belum ada laporan publik.</p>}
      {rows.slice(0, follow ? rows.length : 4).map(row => <Link className="ld-story" key={row.id} to={'/laporan/' + encodeURIComponent(row.id)}>
        <span>{row.region} · {row.category}</span><strong>{row.title}</strong>
        <span>{row.stage}</span><ArrowUpRight size={17}/>
      </Link>)}
      {!follow && <Link className="ld-more" to={query}>Lihat semua aspirasi <ArrowRight size={17}/></Link>}
    </aside>
  </div>
}
