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
    case '/dashboard':
    case '/kebutuhan':
      return (
        <Suspense fallback={<p role="status">Memuat grafik simulasi…</p>}>
          <Analytics key={pathname} needs={pathname === '/kebutuhan'} />
        </Suspense>
      )
    case '/aspirasi/baru':
      return <Submit />
    case '/instansi':
    case '/moderasi':
      return <Workqueue key={pathname} moderation={pathname === '/moderasi'} />
    default:
      return <Explore key={pathname} mine={pathname === '/aspirasi/saya'} />
  }
}
