import { lazy, Suspense } from 'react'
import { Link, Route, Routes, Navigate, useLocation } from 'react-router-dom'
import Shell from './Shell'
import Landing from './landing/Landing'
import { Guide } from './Reviewer'
import { authRoutes } from './navigation'
const Community = lazy(() => import('./community/Community'))
const Research = lazy(() => import('./research/Research'))
const Operations = lazy(() => import('./operations/Operations'))
const Connected = lazy(() => import('./connected/Connected'))
const groups = [
  { routes: ['/dashboard', '/aspirasi', '/aspirasi/saya', '/aspirasi/baru', '/kebutuhan', '/instansi', '/moderasi'], Page: Community },
  { routes: ['/factcheck', '/assistant', '/program', '/informasi', '/transparansi'], Page: Research },
  { routes: ['/laboratorium', '/social-listening', '/admin', '/profil', '/pengaturan'], Page: Operations },
]
export default function App() {
  const location = useLocation()
  const path = location.pathname.toLowerCase().replace(/\/+$/u, '') || '/'
  if (path !== location.pathname) return <Navigate replace to={{ pathname: path, search: location.search, hash: location.hash }} />
  return (
    <Suspense
      fallback={
        <div className="boot" role="status">
          <img src="/lens.svg" alt="" width="40" />
          Memuat ruang publik…
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/terhubung/*" element={<Connected />} />
        {authRoutes.map(([p]) => (
          <Route key={p} path={p} element={<Operations />} />
        ))}
        <Route
          path="*"
          element={
            <Shell>
              <Routes>
                {groups.flatMap(({ routes, Page }) => routes.map((path) => <Route key={path} path={path} element={<Page />} />))}
                <Route path="/preview-guide" element={<Guide />} />
                <Route
                  path="*"
                  element={
                    <Link className="btn primary" to="/">
                      Kembali ke beranda
                    </Link>
                  }
                />
              </Routes>
            </Shell>
          }
        />
      </Routes>
    </Suspense>
  )
}
