import { lazy, Suspense } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { PreviewProvider } from './state'
import { canonicalPaths, type Scope } from './routes'

const Shell = lazy(() => import('./Shell'))
const Guide = lazy(() => import('./Reviewer').then((module) => ({ default: module.Guide })))
const Community = lazy(() => import('./community/Community'))
const Research = lazy(() => import('./research/Research'))
const Operations = lazy(() => import('./operations/Operations'))
const Connected = lazy(() => import('./connected/Connected'))
const LivingAtlas = lazy(() => import('./landing-lab/LivingAtlas'))
const PreviousLanding = lazy(() => import('./landing/Landing'))
const PublicDatabase = lazy(() => import('./community/PublicDatabase'))
const groups = [
  { routes: ['dashboard', 'aspirasi', 'aspirasi/saya', 'aspirasi/baru', 'kebutuhan', 'instansi', 'moderasi'], Page: Community },
  { routes: ['factcheck', 'assistant', 'program', 'informasi', 'transparansi'], Page: Research },
  { routes: ['laboratorium', 'social-listening', 'admin', 'profil', 'pengaturan'], Page: Operations },
]
const demoOnly = ['factcheck', 'assistant', 'laboratorium', 'social-listening', 'admin', 'pengaturan', 'lupa-sandi', 'reset-sandi']
const authDemo = ['login', 'registrasi', 'lupa-sandi', 'reset-sandi']
const scopes = Object.entries(canonicalPaths) as [Scope, string][]
const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

function NotFound() {
  return <main className="workspace"><h1>Halaman tidak ditemukan</h1><Link to="/">Kembali ke beranda</Link></main>
}

export default function App() {
  const { pathname, search, hash } = useLocation()
  const path = pathname.toLowerCase().replace(/\/+$/u, '') || '/'
  const go = (target: string) => <Navigate replace to={{ pathname: target, search, hash }} />
  if (path !== pathname) return go(path)
  const params = new URLSearchParams(search)
  const id = params.get('id')
  if (['/aspirasi', '/demo/aspirasi'].includes(path) && params.get('sumber') === 'supabase') return go('/uji/aspirasi-uji')
  if (['/aspirasi', '/program', '/informasi'].includes(path) && id && !uuid.test(id)) return go('/demo' + path)
  if (path === '/terhubung') return go('/dashboard')
  if (path.startsWith('/terhubung/')) {
    const legacy = path.slice('/terhubung/'.length)
    if (['factcheck', 'assistant', 'laboratorium'].includes(legacy)) return go('/demo/' + legacy)
    const destination = scopes.find(([scope]) => scope === legacy)?.[1]
    return destination ? go(destination) : <NotFound />
  }
  if (['/login', '/registrasi', '/profil'].includes(path)) return go('/akun')
  if (path === '/demo' || path === '/preview-guide') return go('/demo/panduan')
  if (demoOnly.includes(path.slice(1))) return go('/demo' + path)

  const scope = scopes.find((entry) => entry[1] === path)?.[0]
  const demo = path.startsWith('/demo/') ? path.slice('/demo/'.length) : ''
  const group = groups.find(({ routes }) => routes.includes(demo))
  return (
    <Suspense fallback={<p className="boot" role="status">Memuat ruang publik…</p>}>
      {path === '/' ? <LivingAtlas home />
        : scope ? <Connected scope={scope} />
        : path === '/uji/aspirasi-uji' ? <main className="workspace"><PublicDatabase /></main>
        : path === '/review/atlas/sebelumnya' ? <PreviewProvider key="review-previous"><PreviousLanding /></PreviewProvider>
        : path === '/review/atlas' || path.startsWith('/review/atlas/') ? <PreviewProvider key="review"><LivingAtlas concept={path.split('/')[3]} /></PreviewProvider>
        : demo ? <PreviewProvider key="demo">
          {authDemo.includes(demo) ? <Operations />
            : group ? <Shell><group.Page /></Shell>
            : demo === 'panduan' ? <Shell><Guide /></Shell>
            : <NotFound />}
        </PreviewProvider>
        : <NotFound />}
    </Suspense>
  )
}
