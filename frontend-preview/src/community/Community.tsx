import { lazy, Suspense } from 'react'
import { useLocation } from 'react-router-dom'
import Explore from './Explore'
import Submit from './Submit'
import Workqueue from './Workqueue'
import './community.css'
import './community-workflows.css'
const Analytics = lazy(() => import('./Analytics'))
export default function Community() {
  const { pathname } = useLocation()
  switch (pathname) {
    case '/demo/dashboard':
    case '/demo/kebutuhan':
      return (
        <Suspense fallback={<p role="status">Memuat grafik simulasi…</p>}>
          <Analytics key={pathname} needs={pathname === '/demo/kebutuhan'} />
        </Suspense>
      )
    case '/demo/aspirasi/baru':
      return <Submit />
    case '/demo/instansi':
    case '/demo/moderasi':
      return <Workqueue key={pathname} moderation={pathname === '/demo/moderasi'} />
    default:
      return <Explore key={pathname} mine={pathname === '/demo/aspirasi/saya'} />
  }
}
