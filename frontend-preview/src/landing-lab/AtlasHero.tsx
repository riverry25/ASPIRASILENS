import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ArrowDown, Search, SlidersHorizontal, RotateCcw, Menu, Compass, X } from 'lucide-react'
import { RegionPanel, Spotlight, detailUrl } from './AtlasSpotlight'
import {
  mountIndonesiaTerrain,
  CAMERA_PRESETS,
  DATA_LAYERS,
  REGIONS,
  type TerrainController,
  type TerrainLayer,
  type CameraPresetKey,
  type ProjectedMarker,
  type RegionInfo,
} from './terrainWebgl'
import './atlas-hero.css'
import type * as Stories from './AtlasStories'
import type { AtlasRecord } from './LivingAtlas'
import './atlas-stories.css'
import './atlas-home.css'

export type HeroProps = { rows: AtlasRecord[]; status?: ReactNode; onPickCity: (city: string) => void }
type Preview = { [K in 'Story' | 'Newsroom']: React.ComponentType<React.ComponentProps<(typeof Stories)[K]>> } & {
  chapters: string[]
} & { variant: 'a' | 'b' | 'c' | 'd' | 'e' | 'f'; selector: ReactNode }
const keys = <T extends object>(o: T) => Object.keys(o) as Array<keyof T>

function Welcome({
  session,
  camera,
  replay,
}: {
  replay?: boolean
  session: string
  camera?: React.RefObject<TerrainController | null>
}) {
  const [playing, play] = useState(() => {
    try {
      return (
        !sessionStorage.getItem(session) &&
        !location.hash &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      )
    } catch {
      return false
    }
  })
  useEffect(() => {
    if (!playing) return
    try {
      sessionStorage.setItem(session, '1')
    } catch {
      /* Private browsing */
    }
    const stop = () => play(false)
    const events = ['pointerdown', 'keydown', 'wheel', 'scroll']
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }))
    return () => events.forEach((e) => window.removeEventListener(e, stop))
  }, [playing, session])
  useEffect(() => {
    if (!playing || !camera) return
    const ctrl = camera.current
    ctrl?.playIntro()
    return () => ctrl?.stopIntro()
  }, [playing, camera])
  return (
    <>
      {playing && (
        <div
          className="ad-welcome"
          aria-hidden="true"
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) play(false)
          }}
        >
          <img src="/lens.svg" alt="" width="50" />
          Selamat datang di AspirasiLens
        </div>
      )}
      {replay && (
        <button
          title="Ulangi animasi selamat datang"
          aria-label="Ulangi animasi selamat datang"
          onClick={() => play(true)}
        >
          <RotateCcw size={15} />
        </button>
      )}
    </>
  )
}

type LabelProjection = {
  project: (markers: ProjectedMarker[]) => void
  label: (islands: { name: string; x: number; y: number }[]) => void
}
// Limit camera frame updates to the projected labels, keeping report content stable.
function AtlasLabels({
  ref,
  city,
  showMarkers,
  showIslands,
  focusIsland,
  pickMarker,
}: {
  ref: React.Ref<LabelProjection>
  city?: string
  showMarkers: boolean
  showIslands: boolean
  focusIsland?: (key: string) => void
  pickMarker: (city: string) => void
}) {
  const [islands, label] = useState<{ name: string; x: number; y: number }[]>([])
  const [markers, project] = useState<ProjectedMarker[]>([])

  useImperativeHandle(ref, () => ({ project, label }), [])
  return (
    <>
      {' '}
      {showIslands &&
        islands
          .filter((pt) => !markers.some((m) => Math.abs(m.sx - pt.x) < 110 && Math.abs(m.sy - pt.y) < 60))
          .map((pt) =>
            focusIsland ? (
              <button
                className="ad-island"
                key={pt.name}
                style={{ left: pt.x, top: pt.y }}
                onClick={() => focusIsland(pt.name)}
              >
                {pt.name.split(' (')[0]}
              </button>
            ) : (
              <span key={pt.name} className="ad-island" style={{ left: pt.x, top: pt.y }}>
                {pt.name.split(' (')[0]}
              </span>
            ),
          )}
      {showMarkers &&
        markers
          .slice()
          .sort((a, b) => a.sy - b.sy)
          .map((m, i) => (
            <button
              key={m.city}
              data-city={m.city}
              aria-pressed={city !== undefined ? city === m.city : undefined}
              className={i % 2 ? 'ad-pin ad-below' : 'ad-pin ad-above'}
              style={{ left: m.sx, top: m.sy + (i % 2 ? 29 : -29) }}
              onClick={() => {
                pickMarker(m.city)
              }}
            >
              <span>
                {m.city} · {m.count}
              </span>
            </button>
          ))}
    </>
  )
}

export default function AtlasHero({ rows, status, onPickCity, preview }: HeroProps & { preview?: Preview }) {
  const variant = preview?.variant ?? 'd'
  const home = !preview
  const [region, setRegion] = useState<RegionInfo | null>(null)
  const [lod, setLod] = useState('')
  const [query, setQuery] = useState('')
  const isStory = variant === 'f'
  const isNews = variant === 'e'
  const isLiving = variant === 'd'
  const initialPreset = isLiving ? 'editorial' : 'overview'
  const [step, setStep] = useState(0)
  const [selectedId, select] = useState('')
  const selected = (selectedId && rows.find((r) => r.id === selectedId)) || rows[0]
  const [city, setCity] = useState('')
  const local = useMemo(() => (city ? rows.filter((r) => r.region === city) : []), [city, rows])
  const focusRegion = isStory && step >= 2 && step <= 4 ? selected?.region : undefined
  const canvas = useRef<HTMLCanvasElement>(null)
  const controller = useRef<TerrainController | null>(null)
  const [layer, setLayer] = useState<TerrainLayer>('aspirasi')
  const [flat, setFlat] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  const labels = useRef<LabelProjection>(null)
  const [active, setActive] = useState(false)
  const [heading, rotate] = useState(0)
  const [preset, choose] = useState<CameraPresetKey>(initialPreset)
  const [message, notify] = useState('')
  const latest = useRef({ rows, layer })
  const tools = useRef<HTMLDetailsElement>(null)
  const menu = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    latest.current = { rows, layer }
    controller.current?.setRows(rows)
    controller.current?.setLayer(layer)
  }, [rows, layer])
  useEffect(() => {
    if (!canvas.current || flat || error) return
    const abort = new AbortController()
    mountIndonesiaTerrain(canvas.current, latest.current.rows, abort.signal, {
      palette: variant,
      initialPreset,
      onLodChange: setLod,
      onProjectMarkers: (points) => labels.current?.project(points),
      onIslands: (points) => labels.current?.label(points),
      onStateChange: (e) => {
        setRegion(e.region)
        setActive(e.mode === 'exploration')
        rotate(e.headingDeg)
      },
    })
      .then((ctrl) => {
        if (abort.signal.aborted) {
          ctrl?.destroy()
          return
        }
        if (!ctrl) {
          setError(true)
          return
        }
        controller.current = ctrl
        if (home && import.meta.env.DEV) window.__REF023_STATS__ = () => ctrl.getStats()
        ctrl.setRows(latest.current.rows)
        ctrl.setLayer(latest.current.layer)
        setReady(true)
      })
      .catch(() => {
        if (!abort.signal.aborted) setError(true)
      })
    return () => {
      abort.abort()
      controller.current?.destroy()
      controller.current = null
      if (home && import.meta.env.DEV) delete window.__REF023_STATS__
    }
  }, [flat, error, variant, initialPreset, home])
  useEffect(() => {
    if (!ready || !isStory) return
    const ctrl = controller.current
    if (focusRegion && ctrl?.focusCity(focusRegion)) return
    ctrl?.returnToPresentation(step === 1 ? 'editorial' : 'overview')
  }, [ready, isStory, focusRegion, step])
  const selectReport = useCallback(
    (row: AtlasRecord) => {
      select(row.id)
      if (!isNews) return
      if (!controller.current?.focusCity(row.region)) {
        choose('overview')
        controller.current?.returnToPresentation('overview')
      }
      document.querySelector('.news-feature')?.scrollIntoView({ block: 'nearest' })
    },
    [isNews],
  )
  function locate(value: string, reportId = '') {
    const q = value.trim()
    if (!q) return
    const match = rows.find((r) => r.region.toLowerCase() === q.toLowerCase())
    const found = controller.current?.focusCity(q)
    if (!found && !match) {
      notify('Lokasi belum tersedia. Coba Jawa atau Bandung.')
      return
    }
    if (home) {
      select(reportId)
      if (reportId) setLayer('aspirasi')
    }
    setQuery(q)
    setCity(match?.region ?? '')
    onPickCity(match?.region ?? '')
    if (!found) controller.current?.returnToPresentation(preset)
    notify(found ? '' : 'Lokasi ini belum memiliki koordinat di peta.')
  }
  function focusIsland(key: string) {
    select('')
    setQuery('')
    setCity('')
    notify('')
    onPickCity('')
    controller.current?.focusRegion(key)
  }
  function pickMarker(region: string) {
    if (home) {
      locate(region)
      return
    }
    if (isLiving) {
      setCity(region)
      controller.current?.focusCity(region)
      return
    }
    const record = rows.find((r) => r.region === region)
    if (record && (isNews || isStory)) {
      selectReport(record)
      if (isStory) document.getElementById('bab-2')?.scrollIntoView()
      return
    }
    onPickCity(region)
    document.getElementById('pulse')?.scrollIntoView()
  }
  useEffect(() => {
    function dismiss(e: Event) {
      for (const el of [tools.current, menu.current]) {
        if (el?.open && !el.contains(e.target as Node)) el.open = false
      }
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [])
  function reset(key: CameraPresetKey) {
    if (home) {
      select('')
      setQuery('')
      onPickCity('')
    }
    setCity('')
    choose(key)
    controller.current?.returnToPresentation(key)
    notify('')
  }
  function explore() {
    if (active) reset(preset)
    else controller.current?.enterExploration()
  }
  const fallback = flat || error
  const reports = status ? '#journey' : '#pulse'
  const nav = (
    <>
      <a href="#start">Beranda</a>
      <Link to="/dashboard">Peta</Link>
      <a href={reports}>Laporan</a>
      <a href="#journey">Cara kerja</a>
      <a href="#trust">Transparansi</a>
    </>
  )
  const followed = useMemo(
    () => rows.filter((r) => ['Ditindaklanjuti', 'Diselesaikan'].includes(r.status)).length,
    [rows],
  )
  const matches = useMemo(() => DATA_LAYERS[layer].filter(rows), [layer, rows])
  const showPanel = home && !fallback && (city || active) && !status
  const places = useMemo(
    () => Array.from(new Set([...Object.values(REGIONS).map((r) => r.name), ...rows.map((r) => r.region)])),
    [rows],
  )
  return (
    <section
      id="atlas"
      aria-label="Atlas interaktif Indonesia"
      className={'ad ad-' + variant + (home ? ' al-home' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && showPanel && !tools.current?.open && !menu.current?.open) reset(initialPreset)
        if (e.key === 'Escape')
          for (const el of [tools.current, menu.current])
            if (el?.open) {
              el.open = false
              el.querySelector('summary')?.focus()
            }
      }}
    >
      <header>
        <a className="ad-brand" href="#start">
          <img src="/lens.svg" width="34" height="34" alt="" />
          AspirasiLens
        </a>
        <nav>{nav}</nav>
        <div className="ad-account">
          <Link to="/akun">
            {home ? 'Akun' : 'Masuk'} <ArrowUpRight size={16} />
          </Link>
          <details ref={menu}>
            <summary aria-label="Buka menu navigasi">
              <Menu size={20} />
            </summary>
            <div
              className="ad-pop"
              onClick={() => {
                if (menu.current) menu.current.open = false
              }}
            >
              <Link to="/dashboard">Dasbor terhubung</Link>
              <Link to="/aspirasi">Aspirasi Publik</Link>
              <Link to="/aspirasi/baru">Sampaikan Aspirasi</Link>
              <a href={reports}>Laporan warga</a>
              <a href="#journey">Cara kerja</a>
              <Link to="/transparansi">Transparansi Data</Link>
              <Link to="/akun">Masuk / Akun</Link>
              <Link to="/kebutuhan">Analisis kebutuhan</Link>
              <Link to="/program">Program pemerintah</Link>
              <Link to="/informasi">Informasi publik</Link>
            </div>
          </details>
        </div>
      </header>
      <div className="ad-stage">
        {isStory && preview ? (
          <preview.Story
            rows={rows}
            status={status}
            selected={selected}
            onSelect={selectReport}
            step={step}
            onStep={setStep}
          />
        ) : isNews && preview ? (
          <preview.Newsroom rows={rows} status={status} selected={selected} onSelect={selectReport} />
        ) : (
          <div className="ad-copy">
            <div className="ad-kicker">{isLiving ? 'Indonesia dalam aspirasi' : 'Atlas partisipasi publik'}</div>
            <h1>
              {isLiving ? 'Setiap suara' : 'Suara warga,'}
              <br />
              <em>{isLiving ? 'punya tempat.' : 'dalam satu peta.'}</em>
            </h1>
            <p>Temukan laporan warga di daerah Anda dan pantau tindak lanjutnya dari instansi terkait.</p>
            <div className="ad-actions">
              <Link to="/aspirasi/baru">
                Sampaikan Aspirasi <ArrowUpRight size={17} />
              </Link>
              {fallback ? (
                <Link to="/dashboard">Buka dasbor</Link>
              ) : (
                <button disabled={!ready} onClick={explore}>
                  <Compass size={18} />
                  {active ? 'Peta nasional' : 'Jelajahi peta'}
                </button>
              )}
            </div>
          </div>
        )}
        <div className="ad-plate">
          {isNews && (
            <div className="news-tag">
              Peta laporan{' '}
              <button disabled={!ready} onClick={() => reset('overview')}>
                Nasional <RotateCcw size={14} />
              </button>
            </div>
          )}
          {isStory && (
            <div className="story-track">
              {preview?.chapters.map((name, i) => (
                <a key={name} aria-label={name} aria-current={step === i ? 'step' : undefined} href={'#bab-' + i}>
                  0{i + 1}
                  <span>{name}</span>
                </a>
              ))}
            </div>
          )}
          <div className={'ad-map' + (active ? ' exploring' : '')} aria-label="Peta Indonesia">
            {fallback ? (
              <img src="/atlas.svg" alt="Peta 2D Indonesia" />
            ) : (
              <canvas ref={canvas} aria-label="Relief 3D Indonesia" />
            )}
            {!fallback && (
              <AtlasLabels
                ref={labels}
                city={isLiving ? city : undefined}
                showMarkers={ready && (!isStory || step !== 0)}
                showIslands={ready && !active && variant !== 'c'}
                focusIsland={home ? focusIsland : undefined}
                pickMarker={pickMarker}
              />
            )}
          </div>
          {showPanel && (
            <RegionPanel
              key={JSON.stringify([city || region?.key, selectedId, layer])}
              initialId={selectedId}
              rows={layer === 'topography' ? rows : matches}
              city={city}
              region={region}
              onPickCity={onPickCity}
              onClose={() => reset(initialPreset)}
              onFocus={focusIsland}
            />
          )}
          {!home && isLiving && local[0] && (
            <aside className="ad-local">
              <button aria-label="Tutup ringkasan wilayah" onClick={() => reset(initialPreset)}>
                <X size={16} />
              </button>
              <small>
                {city} · {local.length} aspirasi publik
              </small>
              <Link to={detailUrl(local[0])}>
                {local[0].title} <ArrowUpRight size={17} />
              </Link>
              <span>
                {local[0].status} · {local[0].responses?.length ?? 0} tanggapan
              </span>
              <a href="#pulse" onClick={() => onPickCity(city)}>
                Lihat laporan wilayah <ArrowDown size={15} />
              </a>
            </aside>
          )}
          {!isStory && (
            <div className="ad-tools">
              {!fallback && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const q = String(new FormData(e.currentTarget).get('q')).trim()
                    if (home) {
                      locate(q)
                      return
                    }
                    const region = rows.find((r) => r.region.toLowerCase() === q.toLowerCase())?.region
                    if (isLiving) setCity(region ?? '')
                    notify(
                      controller.current?.focusCity(q) ? '' : 'Lokasi belum tersedia. Coba Jawa atau Bandung.',
                    )
                  }}
                >
                  <button disabled={!ready} aria-label="Cari lokasi">
                    <Search size={17} />
                  </button>
                  <input
                    name="q"
                    required
                    list="ad-places"
                    aria-label="Cari pulau atau kota"
                    placeholder="Cari wilayah"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      notify('')
                    }}
                  />
                  <datalist id="ad-places">
                    {places.map((v) => (
                      <option key={v} value={v} />
                    ))}
                  </datalist>
                  {message && <small role="status">{message}</small>}
                </form>
              )}
              <details ref={tools}>
                <summary>
                  <SlidersHorizontal size={17} /> Atur peta
                </summary>
                <div className="ad-pop">
                  <button
                    onClick={() => {
                      setReady(false)
                      setActive(false)
                      setError(false)
                      if (home) {
                        onPickCity('')
                        setQuery('')
                      }
                      setFlat(!fallback)
                      setCity('')
                      choose(initialPreset)
                      notify('')
                    }}
                  >
                    {fallback ? 'Aktifkan 3D' : 'Gunakan 2D'}
                  </button>
                  {!fallback && (
                    <>
                      <label>
                        Sudut pandang · {heading}°
                        <select
                          disabled={!ready}
                          value={preset}
                          onChange={(e) => reset(e.target.value as CameraPresetKey)}
                        >
                          {keys(CAMERA_PRESETS).map((k) => (
                            <option key={k} value={k}>
                              {CAMERA_PRESETS[k].label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Lapisan
                        <select
                          aria-label="Lapisan peta"
                          value={layer}
                          onChange={(e) => setLayer(e.target.value as TerrainLayer)}
                        >
                          {keys(DATA_LAYERS).map((k) => (
                            <option key={k} value={k}>
                              {DATA_LAYERS[k].label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <small>
                        {layer === 'topography'
                          ? 'Relief tanpa penanda'
                          : status || matches.length + ' laporan sesuai lapisan'}
                      </small>
                      {home && (
                        <small>
                          {DATA_LAYERS[layer].encoding} {lod}
                        </small>
                      )}
                      <button
                        onClick={() => {
                          reset(initialPreset)
                          setLayer('aspirasi')
                          if (tools.current) tools.current.open = false
                        }}
                      >
                        <RotateCcw size={15} />
                        Reset peta
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => {
                      if (tools.current) tools.current.open = false
                    }}
                  >
                    <X size={15} />
                    Tutup
                  </button>
                </div>
              </details>
            </div>
          )}
          <small className="ad-source">
            {error
              ? '3D tidak tersedia · Peta 2D'
              : flat
                ? 'Peta 2D'
                : ready
                  ? 'NASA SRTM · Natural Earth'
                  : 'Memuat relief Indonesia…'}
          </small>
          {isNews && selected && (
            <div className="news-caption">
              <strong>
                {selected.region} · {selected.status}
              </strong>
              <p>{selected.responses?.at(-1)?.note || 'Belum ada tanggapan instansi yang dipublikasikan.'}</p>
            </div>
          )}
          {isStory && (
            <a className="story-skip" href="#pulse">
              Lewati ke laporan <ArrowDown size={14} />
            </a>
          )}
        </div>
        {home && (
          <div className="al-spot">
            {!status && <Spotlight rows={rows} onLocate={ready && !fallback ? locate : undefined} />}
          </div>
        )}
      </div>
      <div className="ad-foot">
        <div className="ad-stats">
          {status || (
            <>
              <span>
                <b>{rows.length}</b>Aspirasi publik
              </span>
              <span>
                <b>{new Set(rows.map((r) => r.region.trim().toLowerCase())).size}</b>Wilayah
              </span>
              <span>
                <b>{followed}</b>Ditindaklanjuti atau selesai
              </span>
            </>
          )}
        </div>
        <a href={reports}>
          {status ? 'Cara kerja' : 'Lihat laporan'} <ArrowDown size={18} />
        </a>
      </div>
      {preview ? (
        <div className="ad-review">
          {preview.selector}
          <Welcome replay session={'ad-intro-' + variant} camera={isLiving && ready ? controller : undefined} />
        </div>
      ) : (
        <Welcome session="aspirasilens-welcome" camera={ready ? controller : undefined} />
      )}
    </section>
  )
}
