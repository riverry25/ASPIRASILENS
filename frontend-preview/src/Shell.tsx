import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  PanelLeftClose,
  Search,
  SlidersHorizontal,
  UserRound,
  ArrowRight,
  Inbox,
  AlertCircle,
  LoaderCircle,
  LogIn,
} from 'lucide-react'
import { motion } from 'motion/react'
import { nav, allowed } from './navigation'
import { usePreview, roles, type Role } from './state'
import { programs, articles } from './research/catalog'
import { publicItems } from './community/data'
import { Brand, Overlay, PreviewNotice } from './components/shared'
import { Reviewer } from './Reviewer'
export default function Shell({ children }: { children: ReactNode }) {
  const { role, setRole, compact: editorialCompact, setCompact: setEditorialCompact, scenario, setScenario, items, logs, memory } = usePreview()
  const { pathname, search } = useLocation(),
    navigate = useNavigate(),
    entry = nav.find((n) => n.path === pathname)
  const dashboard = pathname === '/demo/dashboard'
  const params = new URLSearchParams(search)
  const publicMap = pathname === '/demo/aspirasi' && params.get('vista') === 'Peta' && params.get('sumber') !== 'supabase'
  const analytical = dashboard || pathname === '/demo/kebutuhan' || publicMap
  const [analyticalCompact, setAnalyticalCompact] = useState(true)
  const compact = analytical ? analyticalCompact : editorialCompact
  const setCompact = analytical ? setAnalyticalCompact : setEditorialCompact
  const [popup, setPopup] = useState(''),
    [query, setQuery] = useState('')
  const prefs = memory['op:preferences:' + role] as { updates?: boolean } | undefined
  const events =
    role === 'Administrator'
      ? logs
      : role === 'Masyarakat'
        ? items
            .filter((i) => i.owner === 'saya')
            .map((i) => ({
              date: i.history.at(-1)?.date ?? i.date,
              message: i.id + ' · ' + (i.history.at(-1)?.title ?? i.status),
            }))
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((e) => e.message)
        : []
  const notifications =
    prefs?.updates === false
      ? ['Pemberitahuan sesi dinonaktifkan di Pengaturan.']
      : events.length
        ? events
        : ['Belum ada pemberitahuan baru untuk peran ini.']
  const visible = nav.filter((n) => allowed(n, role)),
    guard = entry && !allowed(entry, role)
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = (entry?.title || 'Halaman') + ' · AspirasiLens'
  }, [pathname, entry])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setQuery('')
        setPopup('search')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const allNav = (
    <>
      <div className="v4-nav-brand"><Brand /></div>
      <nav className="side-nav" aria-label="Navigasi aplikasi">
        {visible.map((n, i) => (
          <div key={n.path}>
            {visible[i - 1]?.section !== n.section && <small>{n.section}</small>}
            <NavLink to={n.path} end onClick={() => setPopup('')} title={n.title} aria-label={n.title}>
              <n.icon size={18} />
              <span>{n.title}</span>
            </NavLink>
          </div>
        ))}
      </nav>
      <button className="side-review" onClick={() => setPopup('review')}>
        <SlidersHorizontal size={18} />
        <span>Kontrol preview</span>
      </button>
    </>
  )
  const term = query.trim().toLocaleLowerCase('id')
  const published = publicItems(items)
  const taxonomy = (field: 'region' | 'category', param: string, type: string) =>
    [...new Set(published.map((a) => a[field]))].map((title) => ({
      title,
      type,
      path: '/demo/aspirasi?' + param + '=' + encodeURIComponent(title),
    }))
  const results = [
    ...visible.map((n) => ({ path: n.path, title: n.title, type: 'Halaman' })),
    ...(term
      ? [
          ...taxonomy('region', 'wilayah', 'Wilayah'),
          ...taxonomy('category', 'kategori', 'Kategori'),
          ...programs.map((p) => ({ path: '/demo/program?id=' + p.id, title: p.title, type: 'Program simulasi' })),
          ...articles.map((a) => ({ path: '/demo/informasi?id=' + a.id, title: a.title, type: 'Artikel simulasi' })),
          ...published.map((a) => ({
            path: '/demo/aspirasi?id=' + a.id,
            title: a.title,
            type: 'Aspirasi publik',
            context: a.region + ' ' + a.category,
          })),
        ]
      : []),
  ]
    .filter((r) => (r.title + ' ' + ('context' in r ? r.context : '')).toLocaleLowerCase('id').includes(term))
    .slice(0, 15)
  return (
    <div className={'shell v4-shell ' + (compact ? 'compact' : '')} data-workspace-theme={analytical ? 'analysis' : 'editorial'} data-full-workspace={dashboard || undefined}>
      <a href="#main-content" className="skip">
        Lewati navigasi
      </a>
      <aside className="sidebar">
        {allNav}
        <button
          className="v4-rail-toggle"
          aria-label={compact ? 'Perluas sidebar' : 'Ringkas sidebar'}
          aria-expanded={!compact}
          onClick={() => setCompact((v) => !v)}
        >
          <PanelLeftClose size={18} aria-hidden="true" />
          <span>{compact ? 'Perluas' : 'Ringkas sidebar'}</span>
        </button>
      </aside>
      <div className="shell-body">
        <header className="topbar">
          <button className="icon-btn mobile-toggle" aria-label="Buka navigasi" onClick={() => setPopup('nav')}>
            <Menu size={20} />
          </button>
          <div className="v4-mobile-brand"><Brand /></div>
          {dashboard ? <h1 className="v41-toolbar-title">{entry?.title}</h1> : (
            <span className="crumb">
              {analytical ? 'Analitik' : 'Ruang publik'} <ChevronRight size={14} />
              {entry?.section}
            </span>
          )}
          <div className="top-actions">
            <PreviewNotice />
            <button
              className="demo-search"
              aria-label="Pencarian global"
              onClick={() => {
                setQuery('')
                setPopup('search')
              }}
            >
              <Search size={17} />
              <span>Cari halaman dan data…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button className="icon-btn bell" aria-label="Notifikasi" onClick={() => setPopup('bell')}>
              <Bell size={18} />
              {events.length > 0 && prefs?.updates !== false && <i />}
            </button>
            <button
              className="user-switch"
              aria-label={role}
              title="Profil dan peran simulasi"
              onClick={() => setPopup('profile')}
            >
              <span className="avatar">
                <UserRound size={16} />
              </span>
              <span>{role}</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>
        <main id="main-content" className={pathname === '/demo/dashboard' ? 'workspace atlas-workspace v4-analysis' : 'workspace'} data-view={entry?.path.slice('/demo/'.length)}>
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
          >
            {!dashboard && <header className="page-head">
              <div className="eyebrow">
                <span className="dash" />
                {entry?.section || 'Navigasi'}
              </div>
              <h1>{entry?.title || 'Halaman tidak ditemukan'}</h1>
              <p>{entry?.desc || 'Alamat ini tidak tersedia dalam preview.'}</p>
            </header>}
            {guard ? (
              <div className="state-box">
                <UserRound />
                <h2>Gunakan peran {entry.roles?.[0]}</h2>
                <p>Halaman ini tersedia untuk {entry.roles?.join(' dan ')} dalam simulasi.</p>
                <button className="btn primary" onClick={() => setRole(entry.roles![0])}>
                  Coba sebagai {entry.roles?.[0]} <ArrowRight size={16} />
                </button>
              </div>
            ) : scenario === 'Normal' || scenario === 'Berhasil' || pathname === '/demo/panduan' ? (
              <>
                {scenario === 'Berhasil' && (
                  <div className="notice" role="status">
                    Simulasi berhasil. <button onClick={() => setScenario('Normal')}>Tutup pesan</button>
                  </div>
                )}
                {children}
              </>
            ) : (
              <div className="state-box" role="status">
                {scenario === 'Memuat' ? (
                  <>
                    <LoaderCircle />
                    <h2>Memuat data simulasi…</h2>
                    <div className="skeleton" />
                  </>
                ) : scenario === 'Kosong' ? (
                  <>
                    <Inbox />
                    <h2>Data belum tersedia</h2>
                    <p>Coba kembalikan tampilan untuk melihat data contoh.</p>
                  </>
                ) : (
                  <>
                    <AlertCircle />
                    <h2>Data simulasi gagal dimuat</h2>
                    <p>Skenario ini dapat dicoba kembali dengan aman.</p>
                  </>
                )}
                <button className="btn" onClick={() => setScenario('Normal')}>
                  {scenario === 'Gagal' ? 'Coba lagi' : 'Tampilkan data'}
                </button>
              </div>
            )}
          </motion.div>
        </main>
      </div>
      <Overlay open={popup === 'nav'} title="Navigasi" drawer onClose={() => setPopup('')}>
        <div className="mobile-side">{allNav}</div>
      </Overlay>
      <Overlay open={popup === 'search'} title="Pencarian global" onClose={() => setPopup('')}>
        <label className="field">
          Halaman atau aspirasi
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari wilayah, kategori, program, artikel…"
          />
        </label>
        <div className="directory">
          {results.map((r) => (
            <Link key={r.path} to={r.path} onClick={() => setPopup('')}>
              <span>
                {r.title}
                <small>{r.type}</small>
              </span>
              <ArrowRight size={15} />
            </Link>
          ))}
        </div>
        {!results.length && <p>Belum ada hasil untuk pencarian ini.</p>}
      </Overlay>
      <Overlay open={popup === 'bell'} title="Notifikasi sesi" onClose={() => setPopup('')}>
        <div className="stack">
          {notifications.slice(0, 12).map((l, i) => (
            <p className="notice" key={i}>
              {l}
            </p>
          ))}
        </div>
      </Overlay>
      <Overlay open={popup === 'profile'} title="Profil dan peran" onClose={() => setPopup('')}>
        <div className="stack">
          <label className="field">
            Peran simulasi
            <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          {[
            ['/demo/profil', 'Lihat profil'],
            ['/demo/pengaturan', 'Pengaturan'],
            ['/demo/login', 'Pilih akun demonstrasi'],
          ].map(([path, text]) => (
            <button
              className="btn"
              key={path}
              onClick={() => {
                navigate(path)
                setPopup('')
              }}
            >
              <LogIn size={16} />
              {text}
            </button>
          ))}
          <button className="btn primary" onClick={() => setPopup('review')}>
            Kontrol preview
          </button>
        </div>
      </Overlay>
      <Reviewer open={popup === 'review'} close={() => setPopup('')} />
    </div>
  )
}
