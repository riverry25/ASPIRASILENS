import { lazy, Suspense, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import '../connected/connected.css'

const GeoIntelligenceMap = lazy(() => import('../connected/GeoIntelligenceMap'))
import { AreaChart, Area, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCheck,
  Clock3,
  Layers3,
  MapPin,
  MessagesSquare,
  Radio,
  Telescope,
} from 'lucide-react'
import { usePreview } from '../state'
import { programs } from '../research/catalog'
import {
  categories,
  categoryCounts,
  counts,
  daysBefore,
  demoDate,
  formatDate,
  publicItems,
  regions,
  similarItems,
  type Aspiration,
} from './data'
import { Empty, PanelTitle, Row, SelectField } from './parts'
const periods = ['7 hari', '30 hari', '90 hari']
function trend(items: Aspiration[], days: number) {
  const points = Math.min(days, 8)
  return Array.from({ length: points }, (_, i) => {
    const start = daysBefore(days - 1 - Math.floor((i * days) / points))
    const end = i === points - 1 ? demoDate : daysBefore(days - Math.floor(((i + 1) * days) / points))
    return {
      label: formatDate(start).replace(' 2026', ''),
      total: items.filter((a) => a.date >= start && a.date <= end).length,
    }
  })
}
function Trend({ items, days }: { items: Aspiration[]; days: number }) {
  const data = trend(items, days)
  const [visible, setVisible] = useState(true)
  return (
    <section className="panel cm-panel">
      <PanelTitle title="Tren aspirasi" note="Jumlah aspirasi publik per interval" />
      <button aria-pressed={visible} className="cm-legend" onClick={() => setVisible(!visible)}>
        <i />
        Aspirasi masuk
      </button>
      <div className="cm-chart" aria-label="Grafik tren aspirasi">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={data} margin={{ left: -28, top: 8, right: 16, bottom: 0 }}>
            <defs>
              <linearGradient id="cm-trend" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--cm-teal)" stopOpacity={0.26} />
                <stop offset="100%" stopColor="var(--cm-teal)" stopOpacity={0.015} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--cm-line)" strokeDasharray="3 5" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: 'var(--cm-muted)', fontSize: 11 }}
              minTickGap={12}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: 'var(--cm-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                background: 'var(--cm-surface)',
                color: 'var(--cm-ink)',
                border: '1px solid var(--cm-line)',
                borderRadius: 8,
              }}
            />
            {visible && (
              <Area
                dataKey="total"
                name="Aspirasi publik"
                type="monotone"
                stroke="var(--cm-teal)"
                fill="url(#cm-trend)"
                strokeWidth={3}
                animationDuration={250}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <details className="cm-tabular">
        <summary>Angka per interval</summary>
        <dl className="cm-dl">
          {data.map((p) => (
            <div key={p.label}>
              <dt>{p.label}</dt>
              <dd>{p.total}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  )
}
function Distribution({
  title,
  items,
  field,
  onSelect,
}: {
  title: string
  items: Aspiration[]
  field: 'category' | 'sentiment' | 'region'
  onSelect?: (name: string) => void
}) {
  const values = counts(items, field)
  return (
    <section className="panel cm-panel">
      <PanelTitle title={title} note={items.length + ' aspirasi dalam pilihan'} />
      {values.length === 0 ? (
        <Empty />
      ) : (
        <div className="cm-bars">
          {values.map(({ name, value }) => (
            <div key={name}>
              <div className="cm-bar-label">
                {onSelect ? (
                  <button onClick={() => onSelect(name)}>
                    {name}
                    <ArrowUpRight size={12} />
                  </button>
                ) : (
                  <span>{name}</span>
                )}
                <b>{value}</b>
              </div>
              <div className="cm-bar">
                <i style={{ width: (100 * value) / (values[0]?.value || 1) + '%' }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
function RegionMap({
  items,
  selectedRegion,
  pick,
  selectedCategory,
  pickCategory,
}: {
  items: Aspiration[]
  selectedRegion: string
  pick: (v: string) => void
  selectedCategory: string
  pickCategory: (v: string) => void
}) {
  const adapted = items.map((a) => ({
    id: a.id,
    title: a.title,
    body: a.body,
    region: a.region,
    category: a.category,
    publication: 'disetujui',
    stage: a.status,
    created_at: a.date,
    history: a.history.map((h) => ({ kind: h.title, note: h.detail, date: h.date })),
  }))
  return (
    <Suspense
      fallback={
        <section className="cmd-deck">
          <div className="geo-loading" role="status">
            Memuat AspirasiLens Geo Intelligence WebGL 3D…
          </div>
        </section>
      }
    >
      <GeoIntelligenceMap
        items={adapted}
        selectedRegion={selectedRegion}
        onSelectRegion={pick}
        selectedCategory={selectedCategory}
        onSelectCategory={pickCategory}
        exploreBasePath="/aspirasi"
        sourceLabel="Preview · Data Simulasi"
      />
    </Suspense>
  )
}
export default function Analytics({ needs = false }: { needs?: boolean }) {
  const { items } = usePreview(),
    navigate = useNavigate()
  const [period, setPeriod] = useState('30 hari'),
    [region, setRegion] = useState(''),
    [cat, setCat] = useState(''),
    [source, setSource] = useState('')
  const [compare, setCompare] = useState(regions[1]),
    [focus, setFocus] = useState('')
  const days = parseInt(period),
    all = publicItems(items)
  const base = all.filter(
    (a) =>
      (!region || a.region === region) &&
      (!cat || a.category === cat) &&
      (!source || a.source === source),
  )
  const data = base.filter((a) => a.date >= daysBefore(days - 1))
  const previous = base.filter(
    (a) => a.date < daysBefore(days - 1) && a.date >= daysBefore(2 * days - 1),
  )
  const sorted = [...data].sort((a, b) => b.date.localeCompare(a.date))
  const cats = categoryCounts(data),
    locations = counts(data, 'region'),
    matchPrograms = programs.filter(
      (p) => (!region || p.region === region) && (!cat || p.category === cat),
    )
  const sent = counts(data, 'sentiment'),
    topics = Array.from(new Set(data.map((a) => a.title.split(' di ')[0])))
      .map((name) => ({ name, value: data.filter((a) => a.title.split(' di ')[0] === name).length }))
      .sort((a, b) => b.value - a.value)
  const picked = focus || cats[0]?.name
  const related = data.filter((a) => a.category === picked)
  const go = (id: string) => navigate('/aspirasi?id=' + encodeURIComponent(id))
  const stats = [
    { name: 'Aspirasi publik', value: data.length, Icon: MessagesSquare },
    {
      name: 'Dalam peninjauan',
      value: data.filter((x) => x.status === 'Dalam peninjauan').length,
      Icon: Clock3,
    },
    { name: 'Ditanggapi', value: data.filter((x) => x.status === 'Ditanggapi').length, Icon: Radio },
    {
      name: 'Diselesaikan',
      value: data.filter((x) => x.status === 'Diselesaikan').length,
      Icon: CheckCheck,
    },
  ]
  return (
    <div className="cm cm-flow">
      <div className="cm-filter-band">
        <SelectField label="Periode" value={period} options={periods} change={setPeriod} all={false} />
        <SelectField label="Wilayah" value={region} options={regions} change={setRegion} />
        <SelectField label="Kategori" value={cat} options={categories} change={setCat} />
        <SelectField
          label="Sumber"
          value={source}
          options={['Formulir warga', 'Forum simulasi']}
          change={setSource}
        />
        <button
          className="cm-text"
          onClick={() => {
            setPeriod('30 hari')
            setRegion('')
            setCat('')
            setSource('')
            setFocus('')
          }}
        >
          Atur ulang
        </button>
      </div>
      {needs ? (
        <section className="cm-dark-feature">
          <div>
            <span className="cm-overline">
              <Telescope size={16} />
              Kebutuhan paling sering dilaporkan
            </span>
            <h2>{cats[0]?.name ?? 'Belum ada data'}</h2>
            <p>
              {cats[0]?.value ?? 0} dari {data.length} aspirasi dalam filter ini. Frekuensi laporan
              menggambarkan partisipasi pada sampel sintetis.
            </p>
          </div>
          <Layers3 size={66} strokeWidth={1} />
        </section>
      ) : (
        <div className="cm-kpis">
          {stats.map(({ name, value, Icon }) => (
            <div key={name}>
              <div>
                <Icon size={18} />
                <span>{name}</span>
              </div>
              <strong>{value.toLocaleString('id-ID')}</strong>
            </div>
          ))}
        </div>
      )}
      <div className="cm-two">
        <Trend items={data} days={days} />
        <Distribution
          title={needs ? 'Peringkat kebutuhan' : 'Distribusi kategori'}
          items={data}
          field="category"
          onSelect={needs ? setFocus : setCat}
        />
      </div>
      {needs && (
        <section className="panel cm-panel">
          <PanelTitle
            title="Telusuri klaster topik"
            note="Pengelompokan demonstrasi berdasarkan kategori yang sama."
          />
          <div className="cm-pills">
            {cats.map((c) => (
              <button
                className={'cm-chip ' + (picked === c.name ? 'selected' : '')}
                key={c.name}
                onClick={() => setFocus(c.name)}
              >
                {c.name} · {c.value}
              </button>
            ))}
          </div>
          {related[0] && (
            <>
              <p>
                Aspirasi acuan:{' '}
                <button className="cm-text" onClick={() => go(related[0].id)}>
                  {related[0].title}
                </button>
              </p>
              <small>Topik serupa dihitung dari istilah yang sama dan padanan kata sintetis.</small>
              {similarItems(related[0], data)
                .slice(0, 3)
                .map(({ candidate, score }) => (
                  <button key={candidate.id} className="cm-line-link" onClick={() => go(candidate.id)}>
                    <span>
                      {candidate.title}
                      <small>
                        {candidate.region} · kecocokan istilah {Math.round(score * 100)}%
                      </small>
                    </span>
                    <ArrowRight size={15} />
                  </button>
                ))}
            </>
          )}
          {!related.length && <Empty />}
        </section>
      )}
      <RegionMap
        items={all.filter((a) => (!source || a.source === source) && a.date >= daysBefore(days - 1))}
        selectedRegion={region}
        pick={setRegion}
        selectedCategory={cat}
        pickCategory={setCat}
      />
      <div className="cm-two">
        <section className="panel cm-panel">
          <PanelTitle
            title={needs ? 'Perbandingan wilayah' : 'Topik yang dibicarakan'}
            note={
              needs
                ? 'Periode, kategori, dan sumber mengikuti filter.'
                : 'Dikelompokkan dari judul aspirasi sintetis.'
            }
          />
          {needs ? (
            <>
              <SelectField
                label="Pembanding"
                value={compare}
                options={regions}
                change={setCompare}
                all={false}
              />
              <dl className="cm-dl">
                <div>
                  <dt>{region || 'Seluruh wilayah'}</dt>
                  <dd>{data.length} aspirasi</dd>
                </div>
                <div>
                  <dt>{compare}</dt>
                  <dd>
                    {
                      all.filter(
                        (a) =>
                          a.region === compare &&
                          a.date >= daysBefore(days - 1) &&
                          (!cat || a.category === cat) &&
                          (!source || a.source === source),
                      ).length
                    }{' '}
                    aspirasi
                  </dd>
                </div>
                <div>
                  <dt>Periode sebelumnya · {region || 'seluruh wilayah'}</dt>
                  <dd>{previous.length} aspirasi</dd>
                </div>
              </dl>
            </>
          ) : (
            topics.slice(0, 5).map((t) => (
              <button
                className="cm-line-link"
                key={t.name}
                onClick={() => go(data.find((a) => a.title.split(' di ')[0] === t.name)!.id)}
              >
                {t.name}
                <b>{t.value}</b>
              </button>
            ))
          )}
        </section>
      </div>
      <div className="cm-two">
        <section className="panel cm-panel">
          <PanelTitle title="Aspirasi terbaru">
            <Link aria-label="Jelajahi semua aspirasi" className="cm-icon" to="/aspirasi">
              <ArrowUpRight size={18} />
            </Link>
          </PanelTitle>
          {sorted.slice(0, 4).map((a) => (
            <Row key={a.id} item={a} onClick={() => go(a.id)} />
          ))}
          {!data.length && <Empty />}
        </section>
        <Distribution title="Distribusi sentimen" items={data} field="sentiment" />
      </div>
      <div className="cm-two">
        <section className="panel cm-panel">
          <PanelTitle title="Program terkait" note="Capaian indikator program demonstrasi" />
          {matchPrograms.slice(0, 3).map((p) => (
            <Link className="cm-line-link" key={p.id} to={'/program?id=' + p.id}>
              <span>
                {p.title}
                <small>
                  {p.region} · {p.realized} dari {p.target} {p.unit}
                </small>
              </span>
              <ArrowRight size={15} />
            </Link>
          ))}
          {!matchPrograms.length && <Empty message="Belum ada program yang cocok." />}
        </section>
        <section className="panel cm-panel">
          <PanelTitle title="Catatan analisis" note="Ringkasan otomatis · simulasi" />
          <p>
            {cats.length
              ? 'Kategori ' +
                cats[0].name.toLowerCase() +
                ' paling banyak tercatat, dengan ' +
                cats[0].value +
                ' aspirasi publik.'
              : 'Belum ada aspirasi dalam pilihan.'}
          </p>
          <div className="cm-facts">
            <span>
              <MapPin size={16} />
              {locations.length} wilayah
            </span>
            <span>
              <ArrowDownRight size={16} />
              {data.filter((a) => a.status === 'Ditindaklanjuti').length} ditindaklanjuti
            </span>
          </div>
          <p className="muted">
            {sent.length} label sentimen teramati. Frekuensi laporan belum mewakili kebutuhan seluruh
            populasi.
          </p>
          <Link className="cm-text" to="/transparansi">
            Lihat metodologi <ArrowRight size={14} />
          </Link>
        </section>
      </div>
    </div>
  )
}
