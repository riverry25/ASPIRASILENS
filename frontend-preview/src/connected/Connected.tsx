import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  Bell,
  Building2,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Landmark,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquareText,
  MessageSquare,
  ScanSearch,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  SquarePen,
  TrendingUp,
  UserRound,
} from 'lucide-react'
import type { Memory } from '../state'
import { canonicalPaths, type Scope } from '../routes'
import { Brand, Overlay } from '../components/shared'
import { DataModePill } from '../components/DataPrimitives'
import { database, type Account } from './api'
import { PublicSearch } from './publicSearch'
import { LiveData } from './LiveData'
import { useRead } from './useRead'
import { LiveDashboard } from './LiveDashboard'
import { LiveNeeds } from './LiveNeeds'
import { Login, nextRouteForRole, Profile, Submission } from './LiveForms'
import '../research/research.css'
import '../operations/operations.css'
import './connected.css'
import './v3-studio.css'

const Assistant = lazy(() => import('../research/Assistant'))
const LiveFactcheck = lazy(() => import('./LiveFactcheck'))
const Transparency = lazy(() => import('../research/Transparency'))

type NavItem = {
  path: Scope
  title: string
  section: string
  subtitle: string
  icon: typeof LayoutDashboard
  roles?: string[]
}

const pages: NavItem[] = [
  {
    path: 'dashboard',
    title: 'Dashboard',
    section: 'Ringkasan',
    subtitle: 'Ringkasan aspirasi yang disetujui dan perkembangan tindak lanjut instansi.',
    icon: LayoutDashboard,
  },
  {
    path: 'publik',
    title: 'Aspirasi Publik',
    section: 'Komunitas',
    subtitle: 'Jelajahi aspirasi masyarakat yang telah disetujui untuk publikasi.',
    icon: MessageSquareText,
  },
  {
    path: 'baru',
    title: 'Sampaikan Aspirasi',
    section: 'Komunitas',
    subtitle: 'Kirim keluhan, saran, atau kebutuhan layanan publik untuk ditinjau.',
    icon: SquarePen,
    roles: ['Masyarakat'],
  },
  {
    path: 'saya',
    title: 'Aspirasi Saya',
    section: 'Komunitas',
    subtitle: 'Lacak status publikasi, tanggapan instansi, dan riwayat kiriman Anda.',
    icon: ClipboardCheck,
    roles: ['Masyarakat'],
  },
  {
    path: 'notifikasi',
    title: 'Notifikasi',
    section: 'Komunitas',
    subtitle: 'Riwayat pembaruan terbaru pada aspirasi milik akun Anda.',
    icon: Bell,
    roles: ['Masyarakat'],
  },
  {
    path: 'kebutuhan',
    title: 'Analisis Kebutuhan',
    section: 'Komunitas',
    subtitle: 'Peta persebaran wilayah dan peringkat kategori kebutuhan layanan publik.',
    icon: TrendingUp,
  },
  {
    path: 'program',
    title: 'Program Pemerintah',
    section: 'Informasi Publik',
    subtitle: 'Pantau target, realisasi, satuan, dan periode program yang diterbitkan.',
    icon: Landmark,
  },
  {
    path: 'artikel',
    title: 'Informasi Publik',
    section: 'Informasi Publik',
    subtitle: 'Artikel, ringkasan kebijakan, dan informasi yang diterbitkan pengelola.',
    icon: FileText,
  },
  {
    path: 'transparansi',
    title: 'Transparansi Data',
    section: 'Informasi Publik',
    subtitle: 'Metodologi, asal data, kebijakan moderasi, dan batas penafsiran.',
    icon: Layers,
  },
  {
    path: 'moderasi',
    title: 'Moderasi',
    section: 'Pengelola',
    subtitle: 'Tinjau kelayakan publikasi, privasi, dan catat alasan keputusan moderasi.',
    icon: ShieldCheck,
    roles: ['Moderator', 'Administrator'],
  },
  {
    path: 'instansi',
    title: 'Tanggapan Instansi',
    section: 'Pengelola',
    subtitle: 'Kelola antrean aspirasi sesuai wilayah kewenangan dan catat tindak lanjut.',
    icon: Building2,
    roles: ['Instansi'],
  },
  {
    path: 'akun',
    title: 'Akun',
    section: 'Akun',
    subtitle: 'Kelola sesi masuk, pendaftaran warga, dan nama tampilan akun Anda.',
    icon: UserRound,
  },
  {
    path: 'factcheck',
    title: 'AI FactCheck',
    section: 'Verifikasi & AI',
    subtitle: 'Verifikasi klaim berbasis bukti nyata dari korpus publik dan model NLP bahasa Indonesia.',
    icon: ScanSearch,
  },
  {
    path: 'assistant',
    title: 'AI Assistant · Demo',
    section: 'Demonstrasi AI',
    subtitle: 'Coba asisten dengan koleksi sintetis dan jawaban terprogram.',
    icon: MessageSquare,
  },
]

function Workspace({
  authRevision,
  compact,
  toggleSidebar,
  scope,
  uid,
  justSignedIn,
  onSignedIn,
  onRedirected,
}: {
  authRevision: number
  compact: boolean
  toggleSidebar: () => void
  scope: Scope
  uid: string | null | undefined
  justSignedIn: boolean
  onSignedIn: () => void
  onRedirected: () => void
}) {
  const navigate = useNavigate()
  const dashboard = scope === 'dashboard'
  const analytical = dashboard || scope === 'kebutuhan'
  const [version, setVersion] = useState(0),
    [mobileNav, setMobileNav] = useState(false),
    [cmdOpen, setCmdOpen] = useState(false),
    [cmdQuery, setCmdQuery] = useState(''),
    [error, setError] = useState('')
  const [memory, setMemory] = useState<Memory>({})
  const simulation = scope === 'assistant'
  const { data: profile, error: readError } = useRead<Account>(uid === undefined ? null : 'al_account', {}, version + authRevision)
  const account = uid || !profile ? profile : { role: 'Pengunjung', region: null, alias: null }
  const active = pages.find((p) => p.path === scope)
  const location = useLocation()
  const returnTo = typeof location.state?.returnTo === "string" ? location.state.returnTo : undefined
  const signInState = active?.roles ? { returnTo: location.pathname + location.search + location.hash } : undefined
  const returnPage = returnTo && pages.find((page) => canonicalPaths[page.path] === returnTo.split(/[?#]/u)[0])
  const destination = returnPage && returnPage.roles?.includes(account?.role ?? '') ? returnTo : undefined
  const visible = pages.filter((p) => !p.roles || p.roles.includes(account?.role ?? ''))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdQuery('')
        setCmdOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = (active?.title || 'Ruang Terhubung') + ' · AspirasiLens'
  }, [scope, active])

  useEffect(() => {
    if (!uid || !justSignedIn || !account) return
    onRedirected()
    if (scope === 'akun' && account.alias) {
      navigate(destination ?? nextRouteForRole(account.role), { replace: true })
    }
  }, [uid, justSignedIn, account, scope, destination, navigate, onRedirected])

  async function logout() {
    try {
      const result = await database().auth.signOut({ scope: 'local' })
      if (result.error) throw result.error
    } catch {
      setError('Gagal keluar. Coba kembali.')
    }
  }

  useEffect(() => {
    if (!mobileNav) return
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeDrawer = () => { if (desktop.matches) setMobileNav(false) }
    desktop.addEventListener('change', closeDrawer)
    closeDrawer()
    return () => desktop.removeEventListener('change', closeDrawer)
  }, [mobileNav])

  const toggleLabel = compact ? 'Buka sidebar' : 'Tutup sidebar'
  const sidebarContent = (
    <>

      <nav className="side-nav" aria-label="Navigasi data terhubung">
        {visible.map((p, i) => (
          <div key={p.path}>
            {visible[i - 1]?.section !== p.section && <small>{p.section}</small>}
            <NavLink to={canonicalPaths[p.path]} end onClick={() => setMobileNav(false)} title={p.title} aria-label={p.title}>
              <p.icon size={18} />
              <span>{p.title}</span>
            </NavLink>
          </div>
        ))}
      </nav>
    </>
  )

  const pageHeading =
    scope === 'instansi' && account?.region
      ? `Tanggapan Instansi — Wilayah ${account.region}`
      : (active?.title ?? 'Halaman tidak tersedia')

  return (
    <>
      <a href="#main-content" className="skip">
        Lewati navigasi
      </a>
      <aside id="main-sidebar" className="sidebar">
        <div className="v4-nav-brand">
          {!compact && <Brand />}
          <button type="button" className="icon-btn desktop-toggle"
            aria-label={toggleLabel} title={toggleLabel}
            aria-controls="main-sidebar" aria-expanded={!compact} onClick={toggleSidebar}>
            {compact && <img className="sidebar-mark" src="/lens.svg" width="27" height="27" alt="" />}
            {compact ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </button>
        </div>
        {sidebarContent}
      </aside>
      <div className="shell-body">
        <header className="topbar">

          <button className="icon-btn mobile-toggle" aria-label="Buka navigasi" onClick={() => setMobileNav(true)}>
            <Menu size={20} />
          </button>
          <div className="v4-mobile-brand"><Brand /></div>
          {dashboard ? <h1 className="v41-toolbar-title">{pageHeading}</h1> : (
            <span className="crumb">
              {analytical ? 'Analitik' : 'Ruang Publik'} <ChevronRight size={14} /> {active?.section ?? 'Terhubung'}
            </span>
          )}
          <div className="top-actions">
            <button
              type="button"
              className="cmd-trigger"
              onClick={() => {
                setCmdQuery('')
                setCmdOpen(true)
              }}
              aria-label="Buka pencarian cepat"
            >
              <Search size={15} />
              <span>Cari halaman dan data…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <DataModePill mode="live" />
            {account?.role === 'Masyarakat' && (
              <Link className="icon-btn" to="/notifikasi" aria-label="Notifikasi">
                <Bell size={18} />
              </Link>
            )}
            {uid === undefined ? <span role="status">Memuat sesi…</span> : uid ? (
              <>
                <Link className="user-pill" to="/akun" aria-label={`Akun ${account?.alias || account?.role || 'Anda'}`}>
                  <UserRound size={15} aria-hidden="true" />
                  <span>
                    {account?.alias || account?.role || 'Akun'}
                    {account?.region ? ` · ${account.region}` : ''}
                  </span>
                </Link>
                <button className="btn" onClick={logout}>
                  <LogOut size={15} /> Keluar
                </button>
              </>
            ) : (
              <Link className="btn primary" to="/akun" state={signInState}>
                <LogIn size={15} /> Masuk atau daftar
              </Link>
            )}
          </div>
        </header>

        <main id="main-content" className={scope === 'dashboard' ? 'workspace atlas-workspace v4-analysis' : 'workspace'} data-view={scope}>
          {!dashboard && <div className="live-page-head">
            <div>
              <h1>{pageHeading}</h1>
              {active?.subtitle && <p>{active.subtitle}</p>}
            </div>
          </div>}

          {error && <p role="alert">{error}</p>}
          {readError && (
            <div className="notice" role="alert">
              {readError}{' '}
              <button className="btn" onClick={() => setVersion((v) => v + 1)}>
                Coba lagi
              </button>
            </div>
          )}

          {scope === 'akun' && uid === null ? (
            <Login onSignedIn={onSignedIn} />
          ) : !account ? (
            !readError && <p role="status">Memeriksa akses…</p>
          ) : !active || (active.roles && !active.roles.includes(account.role)) ? (
            <section className="panel access-gate-card">
              <div className="access-gate-main">
                <span className="eyebrow-tag">
                  {scope === 'baru' ? 'PARTISIPASI WARGA' : 'AKSES PERAN TERBATAS'}
                </span>
                <h2>
                  {!uid
                    ? scope === 'baru' ? 'Masuk untuk menyampaikan aspirasi' : 'Masuk untuk melanjutkan'
                    : 'Akses halaman ini memerlukan peran khusus'}
                </h2>
                <p className="muted">Halaman ini tidak tersedia untuk peran {account.role}.</p>
                {scope === 'baru' && (
                  <p className="muted">
                    Akun warga diperlukan agar setiap kiriman mendapat nomor pelacakan unik, terhubung ke riwayat
                    notifikasi Anda, serta terlindungi selama proses pemeriksaan privasi moderator.
                  </p>
                )}
                <div className="row" style={{ marginTop: 8 }}>
                  {!uid && (
                    <Link className="btn primary" to="/akun" state={signInState}>
                      <LogIn size={15} /> Masuk atau daftar
                    </Link>
                  )}
                  <Link className="btn" to="/aspirasi">
                    Jelajahi aspirasi publik
                  </Link>
                </div>
              </div>
              {scope === 'baru' && (
                <aside className="access-gate-preview" aria-label="Gambaran alur pengiriman">
                  <small>YANG AKAN ANDA ISI SETELAH MASUK</small>
                  <ol className="access-gate-steps">
                    <li>
                      <strong>Judul & wilayah layanan</strong>
                      <span>Cantumkan lokasi umum tanpa alamat rumah pribadi.</span>
                    </li>
                    <li>
                      <strong>Kategori & uraian kondisi</strong>
                      <span>Jelaskan fakta lapangan dan kebutuhan perbaikan secara ringkas.</span>
                    </li>
                    <li>
                      <strong>Pemeriksaan privasi & pelacakan</strong>
                      <span>Moderator meninjau privasi sebelum dipublikasikan ke ruang publik.</span>
                    </li>
                  </ol>
                </aside>
              )}
            </section>
          ) : scope === 'akun' ? (
            <Profile destination={destination} account={account} refresh={() => setVersion((v) => v + 1)} />
          ) : scope === 'baru' ? (
            <Submission />
          ) : scope === 'dashboard' ? (
            <LiveDashboard action={account.role === 'Masyarakat' ? (
              <Link className="btn primary" to="/aspirasi/baru"><SquarePen size={16} /> Sampaikan Aspirasi</Link>
            ) : undefined} />
          ) : scope === 'kebutuhan' ? (
            <LiveNeeds />
          ) : scope === 'factcheck' ? (
            <Suspense fallback={<p role="status">Memuat AI FactCheck…</p>}>
              <LiveFactcheck account={account} />
            </Suspense>
          ) : simulation ? (
            <section aria-label="Fitur demonstrasi">
              <p className="notice">Fitur ini menggunakan data contoh. Hasilnya bukan verifikasi atau analisis aktual.</p>
              <Suspense fallback={<p role="status">Memuat fitur demonstrasi…</p>}>
                <Assistant embedded store={{ memory, setMemory }} />
              </Suspense>
            </section>
          ) : scope === 'transparansi' ? (
            <Suspense fallback={<p role="status">Memuat modul…</p>}><Transparency mode="live" /></Suspense>
          ) : (
            <LiveData key={scope + location.search} scope={scope} account={account} />
          )}
        </main>
      </div>

      <Overlay title="Navigasi AspirasiLens" open={mobileNav} drawer onClose={() => setMobileNav(false)}>
        <div className="v4-nav-brand"><Brand /></div>
        {sidebarContent}
      </Overlay>

      <Overlay title="Pencarian Cepat (Command Palette)" open={cmdOpen} onClose={() => setCmdOpen(false)}>
        <div className="stack">
          <label className="live-search" style={{ width: '100%' }}>
            <Search size={16} />
            <input
              autoFocus
              type="search"
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder="Cari halaman, wilayah, aspirasi, program, atau artikel…"
              aria-label="Cari halaman"
            />
          </label>
          <div className="cmd-list">
            {visible
              .filter((p) =>
                (p.title + ' ' + p.section + ' ' + p.subtitle).toLowerCase().includes(cmdQuery.trim().toLowerCase()),
              )
              .map((p) => (
                <button
                  key={p.path}
                  type="button"
                  className="cmd-item"
                  onClick={() => {
                    setCmdOpen(false)
                    navigate(canonicalPaths[p.path])
                  }}
                >
                  <p.icon size={17} />
                  <div>
                    <strong>{p.title}</strong>
                    <small>
                      {p.section} · {p.subtitle}
                    </small>
                  </div>
                </button>
              ))}
          </div>
          {cmdOpen && cmdQuery.trim().length >= 2 && (
            <PublicSearch
              query={cmdQuery}
              choose={(path) => {
                setCmdOpen(false)
                navigate(path)
              }}
            />
          )}
        </div>
      </Overlay>
    </>
  )
}

const sidebarKey = 'aspirasilens.layout.sidebar'

export default function Connected({ scope }: { scope: Scope }) {
  const dashboard = scope === 'dashboard'
  const analytical = dashboard || scope === 'kebutuhan'
  const [compact, setCompact] = useState(() => {
    try { return localStorage.getItem(sidebarKey) === 'compact' }
    catch { return false }
  })
  function toggleSidebar() {
    setCompact(!compact)
    try { localStorage.setItem(sidebarKey, compact ? 'expanded' : 'compact') }
    catch { /* Keep the in-memory preference when browser storage is unavailable. */ }
  }
  const [session, setSession] = useState<string | null | undefined>(undefined),
    [authRevision, setAuthRevision] = useState(0),
    [justSignedIn, setJustSignedIn] = useState(false),
    [error, setError] = useState('')
  useEffect(() => {
    try {
      const { data } = database().auth.onAuthStateChange((event, current) => {
        setSession(current?.user.id ?? null)
        if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') setAuthRevision(v => v + 1)
        if (!current) setJustSignedIn(false)
      })
      return () => data.subscription.unsubscribe()
    } catch {
      setError('Konfigurasi Supabase belum tersedia.')
    }
  }, [])
  if (error)
    return (
      <main className="workspace notice">
        {error} <Link to="/">Kembali ke beranda</Link>
      </main>
    )
  return (
    <div className={'shell v4-shell ' + (compact ? 'compact' : '')} data-app-shell="main" data-workspace-theme={analytical ? 'analysis' : 'editorial'} data-full-workspace={dashboard || undefined}>
      <Workspace
        key={session === undefined ? 'pending' : session ?? 'anon'}
        scope={scope}
        authRevision={authRevision}
        compact={compact}
        toggleSidebar={toggleSidebar}
        uid={session}
        justSignedIn={justSignedIn}
        onSignedIn={() => setJustSignedIn(true)}
        onRedirected={() => setJustSignedIn(false)}
      />
    </div>
  )
}
