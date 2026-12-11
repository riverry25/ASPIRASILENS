import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import '../connected/connected.css'
import { TopicNetwork } from '../connected/TopicNetwork'
import { NeedsViews } from '../components/NeedsViews'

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
  const dates = new Set(items.map((item) => item.date).filter(Boolean))
  if (dates.size < 2) return null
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
                <i
                  style={{
                    width: (100 * value) / (values[0]?.value || 1) + '%',
                    background: field === 'category' ? '#087F8C' : undefined,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
function asGeoRows(items: Aspiration[]) {
  return items
    .map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      region: a.region,
      category: a.category,
      publication: 'disetujui',
      stage: a.status,
      created_at: a.date,
      history: a.history.map((h) => ({ kind: h.title, note: h.note, date: h.date })),
    }))
    .map((row, i) => ({ ...row, sentiment: items[i].sentiment }))
}
function RegionMap({
  items,
  selectedRegion,
  pick,
  selectedCategory,
  pickCategory,
  stage,
  pickStage,
  until,
  onUntil,
  params,
  timelineDetail,
  summary,
  filters,
  detail,
}: {
  items: Aspiration[]
  selectedRegion: string
  pick: (v: string) => void
  selectedCategory: string
  pickCategory: (v: string) => void
  stage: string
  pickStage: (v: string) => void
  until: string
  onUntil: (v: string) => void
  params: URLSearchParams
  timelineDetail?: ReactNode
  summary?: ReactNode
  filters?: ReactNode
  detail?: ReactNode
}) {
  const adapted = asGeoRows(items)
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
        linkedPrograms={programs}
        selectedRegion={selectedRegion}
        onSelectRegion={pick}
        selectedCategory={selectedCategory}
        onSelectCategory={pickCategory}
        selectedStage={stage}
        onSelectStage={pickStage}
        until={until}
        onUntil={onUntil}
        exploreParams={params}
        exploreBasePath="/demo/aspirasi"
        sourceLabel="Preview · Data Simulasi"
        timelineDetail={timelineDetail}
        summary={summary}
        filters={filters}
        detail={detail}
      />
    </Suspense>
  )
}
export default function Analytics({ needs = false }: { needs?: boolean }) {
  const { items } = usePreview(),
    navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  function update(key: string, value: string) {
    setParams(
      (old) => {
        const n = new URLSearchParams(old)
        if (value) n.set(key, value)
        else n.delete(key)
        return n
      },
      { replace: true },
    )
  }
  const period = periods.includes((params.get('periode') ?? '30') + ' hari')
    ? (params.get('periode') ?? '30') + ' hari'
    : '30 hari'
  const region = params.get('wilayah') ?? '',
    cat = params.get('kategori') ?? '',
    source = params.get('kanal') ?? '',
    stage = params.get('status') ?? '',
    until = params.get('hingga') ?? ''
  const setRegion = (v: string) => update('wilayah', v),
    setCat = (v: string) => update('kategori', v),
    setSource = (v: string) => update('kanal', v),
    setPeriod = (v: string) => update('periode', String(parseInt(v))),
    setUntil = (v: string) => update('hingga', v),
    setStage = (v: string) => update('status', v)
  const [compare, setCompare] = useState(regions[1]),
    [focus, setFocus] = useState('')
  const days = parseInt(period),
    all = publicItems(items)
  const base = all.filter(
    (a) =>
      (!region || a.region === region) &&
      (!cat || a.category === cat) &&
      (!source || a.source === source) &&
      (!stage || a.status === stage),
  )
  const windowStart = daysBefore(days - 1)
  const data = base.filter((a) => a.date >= windowStart && (!until || a.date <= until))
  const exploreParams = new URLSearchParams(params)
  exploreParams.delete('tampilan')
  exploreParams.set(
    'periode',
    String(until ? Math.max(1, 1 + Math.round((Date.parse(until) - Date.parse(windowStart)) / 86400000)) : days),
  )
  const mapItems = all.filter((a) => (!source || a.source === source) && a.date >= windowStart)
  const previous = base.filter((a) => a.date < daysBefore(days - 1) && a.date >= daysBefore(2 * days - 1))
  const sorted = [...data].sort((a, b) => b.date.localeCompare(a.date))
  const cats = categoryCounts(data),
    locations = counts(data, 'region'),
    matchPrograms = programs.filter((p) => (!region || p.region === region) && (!cat || p.category === cat))
  const sent = counts(data, 'sentiment'),
    topics = Array.from(new Set(data.map((a) => a.title.split(' di ')[0])))
      .map((name) => ({ name, value: data.filter((a) => a.title.split(' di ')[0] === name).length }))
      .sort((a, b) => b.value - a.value)
  const picked = focus || cats[0]?.name
  const related = data.filter((a) => a.category === picked)
  const go = (id: string) => navigate('/demo/aspirasi?id=' + encodeURIComponent(id))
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
  const metrics = (
    <div className="cm-kpis">
      {stats.map(({ name, value, Icon }) => (
        <button
          type="button"
          key={name}
          aria-pressed={name === 'Aspirasi publik' ? !stage : stage === name}
          onClick={() => setStage(name === 'Aspirasi publik' || name === stage ? '' : name)}
        >
          <div>
            <Icon size={18} />
            <span>{name}</span>
          </div>
          <strong>{value.toLocaleString('id-ID')}</strong>
        </button>
      ))}
    </div>
  )
  const filters = (
    <div className="cm-filter-band v41-filter-group">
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
          const view = params.get('tampilan')
          setParams(needs && view ? { tampilan: view } : {}, { replace: true })
          setFocus('')
        }}
      >
        Atur ulang
      </button>
    </div>
  )
  const mapView = (
    <RegionMap
      items={mapItems}
      selectedRegion={region}
      pick={setRegion}
      selectedCategory={cat}
      pickCategory={setCat}
      stage={stage}
      pickStage={setStage}
      until={until}
      onUntil={setUntil}
      params={exploreParams}
      timelineDetail={!needs && <Trend items={data} days={days} />}
      summary={!needs && metrics}
      filters={!needs && filters}
      detail={!needs && (
        <>
          <h3>Topik yang dibicarakan</h3>
          <p className="v41-panel-source">Dikelompokkan dari judul aspirasi sintetis.</p>
          <ul className="v41-direct-list">
            {topics.slice(0, 8).map(({ name, value }) => (
              <li key={name} className="v41-direct-value"><span>{name}</span><strong>{value}</strong></li>
            ))}
          </ul>
          <Link className="cm-text" to="/demo/transparansi">Lihat metodologi <ArrowRight size={14} /></Link>
        </>
      )}
    />
  )
  const networkView = (
    <TopicNetwork
      items={asGeoRows(data)}
      selectedCategory={cat}
      onSelectCategory={setCat}
      onSelectRegion={setRegion}
      onSelectStage={setStage}
      sourceLabel="Aspirasi sintetis"
      exploreBasePath="/demo/aspirasi"
    />
  )
  const summary = (
    <div className="v4-analytics-index">
        <div className="cm-two v4-distribution-row">
          {needs && <Trend items={data} days={days} />}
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
                <SelectField label="Pembanding" value={compare} options={regions} change={setCompare} all={false} />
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
              <Link aria-label="Jelajahi semua aspirasi" className="cm-icon" to="/demo/aspirasi">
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
              <Link className="cm-line-link" key={p.id} to={'/demo/program?id=' + p.id}>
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
              {sent.length} label sentimen teramati. Frekuensi laporan belum mewakili kebutuhan seluruh populasi.
            </p>
            <Link className="cm-text" to="/demo/transparansi">
              Lihat metodologi <ArrowRight size={14} />
            </Link>
          </section>
        </div>
    </div>
  )
  if (!needs) return <div className="cm v41-dashboard">{mapView}</div>
  return (
    <div className="cm cm-flow needs-page">
      {filters}
      <NeedsViews
          map={mapView}
          network={networkView}
          summary={<>
            <section className="cm-dark-feature v4-needs-lead">
              <div>
                <span className="cm-overline">
                  <Telescope size={16} />
                  Kebutuhan paling sering dilaporkan
                </span>
                <h2>{cats[0]?.name ?? 'Belum ada data'}</h2>
                <p>
                  {cats[0]?.value ?? 0} dari {data.length} aspirasi dalam filter ini. Frekuensi laporan menggambarkan
                  partisipasi pada sampel sintetis.
                </p>
              </div>
              <Layers3 size={66} strokeWidth={1} />
            </section>
            {summary}
          </>}
      />
    </div>
  )
}
