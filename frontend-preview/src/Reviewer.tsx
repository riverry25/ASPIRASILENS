import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { nav, authRoutes } from './navigation'
import { roles, usePreview, type Role, type Scenario } from './state'
import { Overlay } from './components/shared'
export function Guide() {
  const { role, setRole } = usePreview(),
    navigate = useNavigate()
  return (
    <div className="stack">
      <div className="notice">
        Semua halaman menggunakan data sintetis. Akun, tanggapan instansi, FactCheck, dan percakapan AI disimulasikan di memori browser.
        Model ML belum dievaluasi.
      </div>
      <section className="panel">
        <h2>Peran reviewer</h2>
        <label className="field">
          Peran aktif
          <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </section>
      <section className="panel">
        <h2>Direktori halaman</h2>
        <div className="directory">
          {[
            { path: '/', title: 'Beranda', roles: undefined },
            ...nav.filter((n) => n.path != '/preview-guide'),
            ...authRoutes.map(([path, title]) => ({ path, title, roles: undefined })),
          ].map((n) => (
            <button
              key={n.path}
              onClick={() => {
                if (n.roles && !n.roles.includes(role)) setRole(n.roles[0])
                navigate(n.path)
              }}
            >
              <span>
                {n.title}
                <small>{n.roles?.join(' / ') || 'Semua peran'} · Preview interaktif</small>
              </span>
              <ArrowUpRight size={16} />
            </button>
          ))}
        </div>
      </section>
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
        <Link onClick={done} to="/preview-guide" className="text-link">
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
