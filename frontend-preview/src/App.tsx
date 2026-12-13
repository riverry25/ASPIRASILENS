import { lazy, Suspense } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { canonicalPaths, type Scope } from './routes'

const Connected = lazy(() => import('./connected/Connected'))
const LivingAtlas = lazy(() => import('./landing-lab/LivingAtlas'))
const demoOnly = ['laboratorium', 'social-listening', 'admin', 'pengaturan', 'lupa-sandi', 'reset-sandi']
const scopes = Object.entries(canonicalPaths) as [Scope, string][]
const developerEnabled = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEVELOPER_ROUTES === 'true'
const DeveloperRoutes = developerEnabled ? lazy(() => import('./DeveloperRoutes')) : null

function NotFound() {
  return <main className="workspace"><h1>Halaman tidak ditemukan</h1><Link to="/">Kembali ke beranda</Link></main>
}

export default function App() {
  const { pathname, search, hash } = useLocation()
  const path = pathname.toLowerCase().replace(/\/+$/u, '') || '/'
  const go = (target: string) => <Navigate replace to={{ pathname: target, search, hash }} />
  if (path !== pathname) return go(path)
  if (path === '/terhubung') return go('/dashboard')
  if (path.startsWith('/terhubung/')) {
    const legacy = path.slice('/terhubung/'.length)
    if (legacy === 'laboratorium' && developerEnabled) return go('/demo/laboratorium')
    const destination = scopes.find(([scope]) => scope === legacy)?.[1]
    return destination ? go(destination) : <NotFound />
  }
  if (['/login', '/registrasi', '/profil'].includes(path)) return go('/akun')
  if (developerEnabled) {
    if (path === '/demo' || path === '/preview-guide') return go('/demo/panduan')
    if (demoOnly.includes(path.slice(1))) return go('/demo' + path)
  }
  if (!developerEnabled && /^\/(demo|uji|review)(\/|$)/u.test(path)) return <NotFound />

  const reportId = /^\/laporan\/([a-z0-9-]+)$/u.exec(path)?.[1]
  const scope = scopes.find((entry) => entry[1] === path)?.[0]
  return (
    <Suspense fallback={<p className="boot" role="status">Memuat ruang publik…</p>}>
      {path === '/' || reportId ? <LivingAtlas home reportId={reportId} />
        : scope ? <Connected scope={scope} />
        : DeveloperRoutes ? <DeveloperRoutes path={path} notFound={<NotFound />} />
        : <NotFound />}
    </Suspense>
  )
}
