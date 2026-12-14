import { lazy, type ReactNode } from 'react'
import { PreviewProvider } from './state'

const Connected = lazy(() => import('./connected/Connected'))
const Shell = lazy(() => import('./Shell'))
const Guide = lazy(() => import('./Reviewer').then((module) => ({ default: module.Guide })))
const Community = lazy(() => import('./community/Community'))
const Research = lazy(() => import('./research/Research'))
const Operations = lazy(() => import('./operations/Operations'))
const AtlasDemo = lazy(() => import('./landing-lab/AtlasDemo'))
const LivingAtlas = lazy(() => import('./landing-lab/LivingAtlas'))
const PreviousLanding = lazy(() => import('./landing/Landing'))
const PublicDatabase = lazy(() => import('./community/PublicDatabase'))
const groups = [
  { routes: ['dashboard', 'aspirasi', 'aspirasi/saya', 'aspirasi/baru', 'kebutuhan', 'instansi', 'moderasi'], Page: Community },
  { routes: ['factcheck', 'assistant', 'program', 'informasi', 'transparansi'], Page: Research },
  { routes: ['laboratorium', 'social-listening', 'admin', 'profil', 'pengaturan'], Page: Operations },
]
const authDemo = ['login', 'registrasi', 'lupa-sandi', 'reset-sandi']

export default function DeveloperRoutes({ path, notFound }: { path: string; notFound: ReactNode }) {
  if (/^\/demo\/beranda(?:\/[a-f])?$/.test(path)) return <AtlasDemo key={path} />
  if (path === '/review/dashboard') return <Connected scope="dashboard" />
  if (path === '/uji/aspirasi-uji') return <main className="workspace"><PublicDatabase /></main>
  if (path === '/review/atlas/sebelumnya') return <PreviewProvider key="review-previous"><PreviousLanding /></PreviewProvider>
  if (path === '/review/atlas' || path.startsWith('/review/atlas/')) {
    return <PreviewProvider key="review"><LivingAtlas concept={path.split('/')[3]} /></PreviewProvider>
  }
  if (!path.startsWith('/demo/')) return notFound
  const demo = path.slice('/demo/'.length)
  const group = groups.find(({ routes }) => routes.includes(demo))
  return <PreviewProvider key="demo">
    {authDemo.includes(demo) ? <Operations />
      : group ? <Shell><group.Page /></Shell>
      : demo === 'panduan' ? <Shell><Guide /></Shell>
      : notFound}
  </PreviewProvider>
}
