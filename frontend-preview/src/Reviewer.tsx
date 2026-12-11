import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { nav, authRoutes } from './navigation'
import { roles, usePreview, type Role, type Scenario } from './state'
import './styles/guide.css'
import { Overlay } from './components/shared'
export function Guide() {
  const { role, setRole } = usePreview(),
    navigate = useNavigate()
  const [query, setQuery] = useState('')
  const pages = [
    {
      path: '/',
      title: 'Beranda',
      section: 'Mulai',
      desc: 'Pilih ruang data terhubung atau jelajahi simulasi.',
      roles: undefined,
    },
    ...nav.filter((n) => n.path !== '/demo/panduan'),
    ...authRoutes.map(([path, title]) => ({
      path,
      title,
      section: 'Akun',
      desc: 'Coba alur akun demonstrasi.',
      roles: undefined,
    })),
  ]
  const matches = pages.filter((n) =>
    [n.title, n.section, ...(n.roles || [])]
      .join(' ')
      .toLocaleLowerCase('id')
      .includes(query.trim().toLocaleLowerCase('id')),
  )
  return (
    <div className="stack review-atlas">
      <div className="guide-tools">
        <div>
          <h2>Jelajahi alur aplikasi</h2>
          <p>
            Halaman di panduan ini memakai data simulasi. Membuka halaman khusus akan mengaktifkan peran yang sesuai.
          </p>
        </div>
        <label className="field">
          Cari halaman atau peran
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Misalnya, moderator"
          />
        </label>
        <label className="field">
          Peran aktif
          <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </div>
      {!matches.length && (
        <p role="status">
          Tidak ada halaman yang cocok.{' '}
          <button className="btn" onClick={() => setQuery('')}>
            Tampilkan semua
          </button>
        </p>
      )}
      <div className="guide-grid" aria-label="Direktori halaman">
        {matches.map((n) => (
          <button
            key={n.path}
            className="guide-preview"
            onClick={() => {
              if (n.roles && !n.roles.includes(role)) setRole(n.roles[0])
              navigate(n.path)
            }}
          >
            <img
              loading="lazy"
              width="480"
              height="320"
              alt=""
              src={'/review-thumbs/' + (n.path.replace(/^\/demo\//u, '').replaceAll('/', '-') || 'beranda') + '.webp'}
            />
            <span>
              <strong>{n.title}</strong>
              <ArrowUpRight size={16} />
              <small>{n.desc}</small>
              <small>{n.roles?.join(' / ') || 'Semua peran'} · Preview interaktif</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
export function Reviewer({ open, close }: { open: boolean; close: () => void }) {
  const { role, setRole, reset, scenario, setScenario, notify } = usePreview(),
    [confirm, setConfirm] = useState(false),
    navigate = useNavigate()
  function done() {
    setConfirm(false)
    close()
  }
  return (
    <Overlay title="Kontrol preview" open={open} onClose={done}>
      <div className="stack">
        <label className="field">
          Peran simulasi
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value as Role)
              notify('Peran simulasi diperbarui.')
            }}
          >
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Navigasi cepat
          <select
            value=""
            onChange={(e) => {
              const n = nav.find((n) => n.path === e.target.value)
              if (n?.roles && !n.roles.includes(role)) setRole(n.roles[0])
              navigate(e.target.value)
              done()
            }}
          >
            <option value="" disabled>
              Pilih halaman
            </option>
            {nav.map((n) => (
              <option key={n.path} value={n.path}>
                {n.title}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Kondisi halaman aplikasi
          <select value={scenario} onChange={(e) => setScenario(e.target.value as Scenario)}>
            {['Normal', 'Memuat', 'Kosong', 'Gagal', 'Berhasil'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <Link onClick={done} to="/demo/panduan" className="text-link">
          Buka panduan preview <ArrowUpRight size={16} />
        </Link>
        <div className="divider" />
        {confirm ? (
          <div className="stack">
            <p>Hapus perubahan simulasi sesi ini dan kembali sebagai Pengunjung?</p>
            <div className="row">
              <button
                className="btn primary"
                onClick={() => {
                  reset()
                  done()
                }}
              >
                Ya, reset preview
              </button>
              <button className="btn" onClick={() => setConfirm(false)}>
                Batal
              </button>
            </div>
          </div>
        ) : (
          <button className="btn" onClick={() => setConfirm(true)}>
            <RotateCcw size={16} /> Reset Preview Data
          </button>
        )}
      </div>
    </Overlay>
  )
}
export function ReviewButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="review-button" onClick={onClick} title="Kontrol preview">
      <SlidersHorizontal size={17} />
      <span>Kontrol preview</span>
    </button>
  )
}
