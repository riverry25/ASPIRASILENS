import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumn,
  ClipboardCheck,
  FileText,
  FolderOpen,
  MapPin,
  Search,
} from 'lucide-react'
import { usePreview } from '../state'
import ProgramOverview from './ProgramOverview'
import './research-v2.css'
import { publicItems } from '../community/data'
import { programs, filterPrograms, periodDates, type Program } from './catalog'

const filterNames = { region: 'Wilayah', category: 'Kategori', period: 'Periode', status: 'Status' }
const pct = (p: Program) => Math.round((100 * p.realized) / p.target)
function Measures({ p }: { p: Program }) {
  return (
    <div className="r-measures">
      <div>
        <strong>
          {p.realized}{' '}
          <small>
            / {p.target} {p.unit}
          </small>
        </strong>
        <span>{pct(p)}%</span>
      </div>
      <div className="r-bullet">
        <progress aria-label={'Capaian ' + p.title} value={p.realized} max={p.target} />
        <i style={{ left: (p.previous / p.target) * 100 + '%' }} aria-hidden="true" />
      </div>
      <small>
        Pemeriksaan antara · {p.previous} {p.unit}
      </small>
    </div>
  )
}
function ProgramDetail({ p, onBack }: { p: Program; onBack: () => void }) {
  const { items } = usePreview()
  const related = publicItems(items).filter((a) => a.category === p.category && a.region === p.region)
  const dates = periodDates(p)
  return (
    <div className="research research-stack">
      <button className="r-back" onClick={onBack}>
        <ArrowLeft />
        Direktori program
      </button>
      <section className="r-feature">
        <div className="r-kicker">
          <FolderOpen />
          Program fiktif · {p.period}
        </div>
        <h2>{p.title}</h2>
        <p>
          {p.description} {p.objective}
        </p>
        <div className="r-legend">
          <MapPin />
          {p.region}
          <span>·</span>
          {p.category}
          <span>·</span>
          {p.status}
        </div>
      </section>
      <ProgramOverview list={[p]} />
      <div className="research-split">
        <section className="panel r-panel">
          <div className="r-kicker">
            <ChartNoAxesColumn />
            Indikator capaian
          </div>
          <h2>Realisasi fisik</h2>
          <Measures p={p} />
          <table>
            <thead>
              <tr>
                <th>Pengukuran</th>
                <th>Jumlah {p.unit}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Pemeriksaan antara</td>
                <td>{p.previous}</td>
              </tr>
              <tr>
                <td>Pemeriksaan akhir</td>
                <td>{p.realized}</td>
              </tr>
              <tr>
                <td>Target periode</td>
                <td>{p.target}</td>
              </tr>
            </tbody>
          </table>
          <h3>Linimasa program</h3>
          <ol className="r-timeline">
            {['Penetapan target', 'Pemeriksaan antara', 'Pembaruan register'].map((s, i) => (
              <li key={s}>
                <small>{dates[i]} 2026</small>
                <strong>{s}</strong>
              </li>
            ))}
          </ol>
        </section>
        <section className="panel r-panel">
          <div className="r-kicker">
            <ClipboardCheck />
            Bukti pelaksanaan
          </div>
          <h2>Catatan pemeriksaan</h2>
          <details className="r-details" open>
            <summary>Lampiran register sintetis</summary>
            <small>{dates[2]} 2026 · Berkas demonstrasi</small>
            <blockquote>
              Register mencatat {p.realized} {p.unit} dari target {p.target} {p.unit}.
            </blockquote>
            <p>Register memuat jumlah unit. Kondisi penggunaan setelah pekerjaan memerlukan bukti lapangan tambahan.</p>
          </details>
          <h3>Tanggapan instansi simulasi</h3>
          <p>{p.response}</p>
          <h3>Tindak lanjut</h3>
          <p>{p.followUp}</p>
        </section>
      </div>
      <section className="panel r-panel">
        <div className="r-kicker">
          <FileText />
          Persepsi masyarakat
        </div>
        <h2>Aspirasi terkait</h2>
        <p className="muted">
          Pencocokan memakai wilayah dan kategori yang sama. Distribusi sentimen menggambarkan isi aspirasi terkait.
        </p>
        <div className="r-mini-grid">
          {['Positif', 'Netral', 'Negatif'].map((s) => (
            <div key={s}>
              <strong>{related.filter((a) => a.sentiment.toLowerCase() === s.toLowerCase()).length}</strong>
              <span>{s}</span>
            </div>
          ))}
        </div>
        {related.length ? (
          <div className="r-index">
            {related.map((a) => (
              <Link key={a.id} to={'/demo/aspirasi?id=' + a.id}>
                <span>{a.title}</span>
                <ArrowRight />
              </Link>
            ))}
          </div>
        ) : (
          <p>Belum ada aspirasi publik dengan wilayah dan kategori ini.</p>
        )}
      </section>
    </div>
  )
}
export default function Programs() {
  const [params, setParams] = useSearchParams(),
    selected = programs.find((p) => p.id === params.get('id'))
  const [query, setQuery] = useState(''),
    [filters, setFilters] = useState({ region: '', category: '', period: '', status: '' })
  const [sort, setSort] = useState('Register')
  if (selected) return <ProgramDetail p={selected} onBack={() => setParams({})} />
  const shown = filterPrograms(query, filters).sort((a, b) =>
    sort === 'Nama A–Z' ? a.title.localeCompare(b.title, 'id') : sort === 'Capaian tertinggi' ? pct(b) - pct(a) : 0,
  )
  return (
    <div className="research research-stack v4-program">
      <div className="v4-register">
        <aside className="v4-register-filters" aria-label="Filter direktori program">
          <div className="r-filters">
            <label className="field r-wide">
              Cari program
              <div className="r-search">
                <Search />
                <input
                  value={query}
                  placeholder="Nama atau kegiatan program"
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </label>
            {(Object.keys(filterNames) as (keyof typeof filters)[]).map((key) => (
              <label className="field" key={key}>
                {filterNames[key]}
                <select value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}>
                  <option value="">Semua</option>
                  {[...new Set(programs.map((p) => p[key]))].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </aside>
        <section className="v4-register-list">
          <div className="r-section">
            <h2>Daftar program</h2>
            <label className="r-inline-select">
              Urutkan
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {['Register', 'Nama A–Z', 'Capaian tertinggi'].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
          </div>
          {shown.map((p) => (
            <article className="r-program" key={p.id}>
              <div>
                <span className="r-kicker">
                  {p.category} · {p.status}
                </span>
                <h3>
                  <Link to={'?id=' + p.id}>{p.title}</Link>
                </h3>
                <p>{p.description}</p>
                <div className="r-legend">
                  <MapPin />
                  {p.region}
                  <CalendarDays />
                  {p.period}
                </div>
              </div>
              <div>
                <Measures p={p} />
                <Link className="r-textlink" to={'?id=' + p.id}>
                  Lihat rincian
                  <ArrowRight />
                </Link>
              </div>
            </article>
          ))}
          {!shown.length && (
            <div className="r-empty">
              <Search />
              <h3>Program belum ditemukan</h3>
              <button
                className="btn"
                onClick={() => {
                  setQuery('')
                  setFilters({ region: '', category: '', period: '', status: '' })
                }}
              >
                Hapus filter
              </button>
            </div>
          )}
        </section>
      </div>
      <ProgramOverview list={shown} onRegion={(region) => setFilters({ ...filters, region })} />
    </div>
  )
}
