import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom'
import { Brand } from '../components/shared'
import { database, type Account } from './api'
import { LiveData, useRead } from './LiveData'
import { Login, nextRouteForRole, Profile, Submission } from './LiveForms'

const pages = [
  { path: 'dashboard', title: 'Dashboard' },
  { path: 'publik', title: 'Aspirasi Publik' },
  { path: 'program', title: 'Program Pemerintah' },
  { path: 'artikel', title: 'Informasi Publik' },
  { path: 'baru', title: 'Sampaikan Aspirasi', roles: ['Masyarakat'] },
  { path: 'saya', title: 'Aspirasi Saya', roles: ['Masyarakat'] },
  { path: 'notifikasi', title: 'Notifikasi', roles: ['Masyarakat'] },
  { path: 'moderasi', title: 'Moderasi', roles: ['Moderator', 'Administrator'] },
  { path: 'instansi', title: 'Tanggapan Instansi', roles: ['Instansi'] },
  { path: 'akun', title: 'Akun' },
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
  const [version, setVersion] = useState(0),
    [error, setError] = useState('')
  const { data: account, error: readError } = useRead<Account>('al_account', {}, version)
  const active = pages.find((p) => p.path === scope)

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
  return (
    <main className="workspace stack">
      <header className="section-head">
        <Brand />
        <Link className="text-link" to="/">
          Kembali ke preview
        </Link>
      </header>
      <div className="eyebrow">Data terhubung · Supabase</div>
      <nav className="row" aria-label="Navigasi data terhubung">
        {pages
          .filter((p) => !p.roles || p.roles.includes(account?.role ?? ''))
          .map((p) => (
            <NavLink
              key={p.path}
              className={({ isActive }) => 'btn ' + (isActive ? 'primary' : '')}
              to={'/terhubung/' + p.path}
            >
              {p.title}
            </NavLink>
          ))}
      </nav>
      <header className="section-head">
        <h1>{active?.title ?? 'Halaman tidak tersedia'}</h1>
        {uid ? (
          <button className="btn" onClick={logout}>
            Keluar
          </button>
        ) : (
          <Link className="text-link" to="/terhubung/akun">
            Masuk atau daftar
          </Link>
        )}
      </header>
      {error && <p role="alert">{error}</p>}
      {readError && (
        <div className="notice" role="alert">
          {readError} <button onClick={() => setVersion((v) => v + 1)}>Coba lagi</button>
        </div>
      )}
      {scope === 'akun' && !uid ? (
        <Login onSignedIn={onSignedIn} />
      ) : !account ? (
        !readError && <p role="status">Memeriksa akses…</p>
      ) : !active || (active.roles && !active.roles.includes(account.role)) ? (
        <div className="notice stack">
          <p>Halaman ini tidak tersedia untuk peran {account.role}.</p>
          {!uid && (
            <Link className="btn primary" to="/terhubung/akun">
              Masuk atau daftar
            </Link>
          )}
        </div>
      ) : scope === 'akun' ? (
        <Profile account={account} refresh={() => setVersion((v) => v + 1)} />
      ) : scope === 'baru' ? (
        <Submission />
      ) : (
        <LiveData key={scope} scope={scope} account={account} />
      )}
    </main>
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
