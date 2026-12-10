import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  LoaderCircle,
  ShieldCheck
} from 'lucide-react'
import { roles, usePreview, type Role } from '../state'
import { Brand, PreviewNotice } from '../components/shared'

const accessNotes: Record<Role, string> = {
  Pengunjung: 'Baca aspirasi publik, program, dan informasi yang telah ditinjau.',
  Masyarakat: 'Kirim aspirasi sintetis dan lacak tanggapan untuk kiriman Anda.',
  Instansi: 'Tinjau antrean wilayah tugas dan catat tanggapan simulasi.',
  Moderator: 'Periksa privasi kiriman dan catat keputusan publikasi.',
  Administrator: 'Kelola direktori sumber, eksperimen, dan jejak aktivitas sesi.'
}
const authContent = {
  '/login': {
    title: 'Masuk ke ruang partisipasi',
    desc: 'Pilih akun contoh untuk menjelajahi fitur sesuai perannya.',
    action: 'Masuk dengan akun demo'
  },
  '/registrasi': {
    title: 'Buat akun demonstrasi',
    desc: 'Coba alur pendaftaran dengan identitas warga sintetis.',
    action: 'Daftarkan akun demo'
  },
  '/lupa-sandi': {
    title: 'Pulihkan akses akun',
    desc: 'Pilih akun contoh untuk membuka alur pemulihan lokal.',
    action: 'Siapkan pemulihan'
  },
  '/reset-sandi': {
    title: 'Atur ulang sandi demo',
    desc: 'Gunakan contoh sandi yang disediakan untuk mencoba konfirmasi.',
    action: 'Simpan sandi simulasi'
  }
} as const
export type AuthPath = keyof typeof authContent
export default function Auth({ path }: { path: AuthPath }) {
  const { setRole, notify } = usePreview()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<Role>('Masyarakat')
  const [show, setShow] = useState(false),
    [consent, setConsent] = useState(false),
    [filled, setFilled] = useState(false)
  const [busy, setBusy] = useState(false),
    [success, setSuccess] = useState(false),
    [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const { title, desc, action } = authContent[path]
  const isRecovery = path === '/lupa-sandi',
    isRegister = path === '/registrasi',
    isReset = path === '/reset-sandi'
  const hasPassword = !isRecovery
  function submit(e: FormEvent) {
    e.preventDefault()
    if (hasPassword && !filled) {
      setError('Pilih “Isi sandi contoh” untuk melengkapi simulasi.')
      return
    }
    if (isReset && !confirmed) {
      setError('Konfirmasikan sandi contoh untuk melanjutkan.')
      return
    }
    if (isRegister && !consent) {
      setError('Konfirmasikan penggunaan identitas demonstrasi.')
      return
    }
    setError('')
    setBusy(true)
    timer.current = window.setTimeout(() => {
      setBusy(false)
      setSuccess(true)
      if (path === '/login') {
        setRole(selected)
        notify('Masuk sebagai ' + selected + ' dalam preview.')
      }
    }, 350)
  }
  const next = isRecovery ? '/reset-sandi' : isRegister || isReset ? '/login' : '/dashboard'
  return (
    <main className="op-auth">
      <aside className="op-auth-art">
        <Brand />
        <div className="op-auth-copy">
          <span className="op-auth-kicker">RUANG PARTISIPASI PUBLIK</span>
          <h2>Setiap suara punya tempat.</h2>
          <p>Dari Suara Masyarakat Menjadi Informasi, Bukti, dan Perbaikan.</p>
        </div>
        <svg
          className="op-auth-atlas"
          viewBox="0 0 420 220"
          role="img"
          aria-label="Diagram aliran aspirasi warga menuju pusat informasi"
        >
          <defs>
            <pattern id="authDots" width="16" height="16" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="currentColor" opacity=".3" />
            </pattern>
          </defs>
          <rect width="420" height="220" fill="url(#authDots)" />
          <g fill="none" stroke="currentColor" strokeWidth="1.5">
            {[22, 55, 88, 121, 154, 187].map((y, i) => (
              <g key={y}>
                <path d={`M35 ${y} H${100 + i * 7} C160 ${y},150 109,205 109`} />
                <circle cx="30" cy={y} r="4" />
              </g>
            ))}
            <circle cx="226" cy="109" r="20" />
            <circle cx="226" cy="109" r="29" strokeDasharray="4 5" />
            <path d="M247 109 H316 Q330 109 337 92 L360 54 H395 M247 109 H395 M247 109 H310 Q329 109 336 127 L360 164 H395" />
          </g>
        </svg>
        <small>Independent Civic Intelligence Platform</small>
      </aside>
      <section className="op-auth-main">
        <div className="op-auth-top">
          <Link to="/" className="op-text-action">
            <ArrowLeft size={15} />
            Beranda
          </Link>
          <PreviewNotice />
        </div>
        <div className="op-auth-body">
          {success ? (
            <div className="op-auth-success">
              <CheckCircle2 size={38} />
              <h1>
                {isRecovery
                  ? 'Pemulihan siap dicoba'
                  : isRegister
                    ? 'Akun demo terdaftar'
                    : isReset
                      ? 'Sandi demo diatur ulang'
                      : 'Sesi demo siap'}
              </h1>
              <p>
                {isRecovery
                  ? 'Buka langkah berikutnya untuk mencoba konfirmasi sandi. Tidak ada surel yang dikirim.'
                  : path === '/login'
                    ? 'Peran aktif Anda adalah ' + selected + '.'
                    : 'Lanjutkan ke halaman masuk untuk memilih akun contoh.'}
              </p>
              <button className="btn primary" onClick={() => navigate(next)}>
                {isRecovery ? 'Lanjut atur ulang' : path === '/login' ? 'Buka dashboard' : 'Ke halaman masuk'}
                <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <>
              <div className="op-symbol">{isRecovery || isReset ? <KeyRound /> : <Fingerprint />}</div>
              <h1>{title}</h1>
              <p>{desc}</p>
              <form onSubmit={submit}>
                <label className="field">
                  Akun demonstrasi
                  <select value={selected} disabled={isRegister} onChange={(e) => setSelected(e.target.value as Role)}>
                    {(isRegister ? ['Masyarakat'] : roles).map((r) => (
                      <option key={r} value={r}>
                        Demo · {r}
                      </option>
                    ))}
                  </select>
                </label>
                {path === '/login' && (
                  <p className="op-role-note" aria-live="polite">
                    <ShieldCheck size={16} />
                    {accessNotes[selected]}
                  </p>
                )}
                {hasPassword && (
                  <div className="op-password">
                    <label className="field">
                      Sandi contoh
                      <input
                        type={show ? 'text' : 'password'}
                        value={filled ? 'SIMULASI-LOKAL' : ''}
                        readOnly
                        autoComplete="off"
                        placeholder="Gunakan tombol isi sandi"
                      />
                    </label>
                    <button
                      type="button"
                      className="op-icon op-eye"
                      aria-label={show ? 'Sembunyikan sandi contoh' : 'Tampilkan sandi contoh'}
                      aria-pressed={show}
                      onClick={() => setShow(!show)}
                    >
                      {show ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                    <button
                      type="button"
                      className="op-text-action"
                      onClick={() => {
                        setFilled(true)
                        setError('')
                      }}
                    >
                      Isi sandi contoh
                    </button>
                  </div>
                )}
                {isReset && (
                  <label className="op-check">
                    <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                    Konfirmasi sandi contoh baru.
                  </label>
                )}
                {isRegister && (
                  <label className="op-check">
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    Saya menggunakan identitas demonstrasi.
                  </label>
                )}
                {error && (
                  <p className="op-error" role="alert">
                    {error}
                  </p>
                )}
                <button className="btn primary op-wide" disabled={busy}>
                  {busy ? (
                    <>
                      <LoaderCircle className="op-spin" size={16} />
                      Memproses…
                    </>
                  ) : (
                    <>
                      {action}
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
              <div className="op-auth-links">
                {path === '/login' ? (
                  <>
                    <Link to="/registrasi">Daftar akun demo</Link>
                    <Link to="/lupa-sandi">Lupa sandi?</Link>
                  </>
                ) : (
                  <Link to="/login">Kembali ke halaman masuk</Link>
                )}
              </div>
            </>
          )}
        </div>
        <footer>
          <ShieldCheck size={16} />
          Sesi lokal menggunakan akun dan sandi contoh.
        </footer>
      </section>
    </main>
  )
}
