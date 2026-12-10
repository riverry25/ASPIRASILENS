import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, useNavigate, useParams, useLocation } from 'react-router-dom'
import {
  Bell,
  Building2,
  ChevronRight,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Landmark,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquareText,
  PanelLeftClose,
  ScanSearch,
  Search,
  ShieldCheck,
  SquarePen,
  TrendingUp,
  UserRound,
} from 'lucide-react'
import { Brand, Overlay } from '../components/shared'
import { DataModePill } from '../components/DataPrimitives'
import { database, type Account } from './api'
import { PublicSearch } from './publicSearch'
import { LiveData, useRead } from './LiveData'
import { LiveDashboard } from './LiveDashboard'
import { LiveNeeds } from './LiveNeeds'
import { Login, nextRouteForRole, Profile, Submission } from './LiveForms'
import '../research/research.css'
import '../operations/operations.css'
import './connected.css'
import './v3-studio.css'

const Transparency = lazy(() => import('../research/Transparency'))
const Factcheck = lazy(() => import('../research/Factcheck'))
const Assistant = lazy(() => import('../research/Assistant'))
const Laboratory = lazy(() => import('../operations/Lab'))

type NavItem = {
  path: string
  title: string
  section: string
  subtitle: string
  icon: typeof LayoutDashboard
  roles?: string[]
  demo?: boolean
}

const pages: NavItem[] = [
  {
    path: 'dashboard',
    title: 'Dashboard',
    section: 'Ringkasan',
    subtitle: 'Ringkasan aspirasi terverifikasi dan perkembangan tindak lanjut instansi.',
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
    subtitle: 'Artikel, ringkasan kebijakan, dan informasi publik bersumber.',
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
    section: 'Mode Demo (AI)',
    subtitle: 'Simulasi pemeriksaan klaim berbasis bukti (menunggu backend AI).',
    icon: ScanSearch,
    demo: true,
  },
  {
    path: 'assistant',
    title: 'AI Assistant',
    section: 'Mode Demo (AI)',
    subtitle: 'Simulasi asisten informasi publik (menunggu backend AI).',
    icon: MessageSquare,
    demo: true,
  },
  {
    path: 'laboratorium',
    title: 'AI Laboratory',
    section: 'Mode Demo (AI)',
    subtitle: 'Pratinjau pipeline NLP dan registri model (belum dilatih).',
    icon: FlaskConical,
    demo: true,
  },
]

function Workspace({
  uid,
  justSignedIn,
  onSignedIn,
  onRedirected,
}: {
  uid: string | null
  justSignedIn: boolean
  onSignedIn: () => void
  onRedirected: () => void
}) {
  const navigate = useNavigate()
  const scope = useParams()['*'] || 'dashboard'
  const dashboard = scope === 'dashboard'
  const analytical = dashboard || scope === 'kebutuhan'
  const [version, setVersion] = useState(0),
    [compactOverride, setCompactOverride] = useState<boolean>(),
    [mobileNav, setMobileNav] = useState(false),
    [cmdOpen, setCmdOpen] = useState(false),
    [cmdQuery, setCmdQuery] = useState(''),
    [error, setError] = useState('')
  const compact = compactOverride ?? analytical
  const { data: account, error: readError } = useRead<Account>('al_account', {}, version)
  const active = pages.find((p) => p.path === scope)
  const location = useLocation()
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
      navigate(nextRouteForRole(account.role), { replace: true })
    }
  }, [uid, justSignedIn, account, scope, navigate, onRedirected])

  async function logout() {
    try {
      const result = await database().auth.signOut({ scope: 'local' })
      if (result.error) throw result.error
    } catch {
      setError('Gagal keluar. Coba kembali.')
    }
  }

  const sidebarContent = (
    <>
      <div className="v4-nav-brand"><Brand /></div>
      <nav className="side-nav" aria-label="Navigasi data terhubung">
        {visible.map((p, i) => (
          <div key={p.path}>
            {visible[i - 1]?.section !== p.section && <small>{p.section}</small>}
            <NavLink to={'/terhubung/' + p.path} end onClick={() => setMobileNav(false)} title={p.title} aria-label={p.title}>
              <p.icon size={18} />
              <span>{p.title}</span>
              {p.demo && <span className="demo-tag">Demo</span>}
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
    <div className={'shell v4-shell ' + (compact ? 'compact' : '')} data-workspace-theme={analytical ? 'analysis' : 'editorial'} data-full-workspace={dashboard || undefined}>
      <a href="#main-content" className="skip">
        Lewati navigasi
      </a>
      <aside className="sidebar">
        {sidebarContent}
        <button
          className="v4-rail-toggle"
          aria-label={compact ? 'Perluas sidebar' : 'Ringkas sidebar'}
          aria-expanded={!compact}
          onClick={() => setCompactOverride(!compact)}
        >
          <PanelLeftClose size={18} aria-hidden="true" />
          <span>{compact ? 'Perluas' : 'Ringkas sidebar'}</span>
        </button>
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
              <Link className="icon-btn" to="/terhubung/notifikasi" aria-label="Notifikasi">
                <Bell size={18} />
              </Link>
            )}
            {uid ? (
              <>
                <Link className="user-pill" to="/terhubung/akun">
                  <UserRound size={15} />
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
              <Link className="btn primary" to="/terhubung/akun">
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

          {scope === 'akun' && !uid ? (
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
                  {scope === 'baru'
                    ? 'Masuk untuk menyampaikan aspirasi'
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
                    <Link className="btn primary" to="/terhubung/akun">
                      <LogIn size={15} /> Masuk atau daftar
                    </Link>
                  )}
                  <Link className="btn" to="/terhubung/publik">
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
            <Profile account={account} refresh={() => setVersion((v) => v + 1)} />
          ) : scope === 'baru' ? (
            <Submission />
          ) : scope === 'dashboard' ? (
            <LiveDashboard action={account.role === 'Masyarakat' ? (
              <Link className="btn primary" to="/terhubung/baru"><SquarePen size={16} /> Sampaikan Aspirasi</Link>
            ) : undefined} />
          ) : scope === 'kebutuhan' ? (
            <LiveNeeds />
          ) : scope === 'transparansi' || scope === 'factcheck' || scope === 'assistant' || scope === 'laboratorium' ? (
            <Suspense fallback={<p role="status">Memuat modul…</p>}>
              {scope === 'transparansi' ? (
                <Transparency mode="live" />
              ) : scope === 'factcheck' ? (
                <Factcheck />
              ) : scope === 'assistant' ? (
                <Assistant />
              ) : (
                <Laboratory />
              )}
            </Suspense>
          ) : (
            <LiveData key={scope + location.search} scope={scope} account={account} />
          )}
        </main>
      </div>

      <Overlay title="Navigasi AspirasiLens" open={mobileNav} drawer onClose={() => setMobileNav(false)}>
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
                    navigate('/terhubung/' + p.path)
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
                navigate('/terhubung/' + path)
              }}
            />
          )}
        </div>
      </Overlay>
    </div>
  )
}

export default function Connected() {
  const [session, setSession] = useState<string | null | undefined>(undefined),
    [justSignedIn, setJustSignedIn] = useState(false),
    [error, setError] = useState('')
  useEffect(() => {
    try {
      const { data } = database().auth.onAuthStateChange((_event, current) => setSession(current?.user.id ?? null))
      return () => data.subscription.unsubscribe()
    } catch {
      setError('Konfigurasi Supabase belum tersedia.')
    }
  }, [])
  if (error)
    return (
      <main className="workspace notice">
        {error} <Link to="/">Kembali ke preview</Link>
      </main>
    )
  return session === undefined ? (
    <main className="workspace">Memuat sesi…</main>
  ) : (
    <Workspace
      key={session ?? 'anon'}
      uid={session}
      justSignedIn={justSignedIn}
      onSignedIn={() => setJustSignedIn(true)}
      onRedirected={() => setJustSignedIn(false)}
    />
  )
}
