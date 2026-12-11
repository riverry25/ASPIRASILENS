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
  '/demo/login': {
    title: 'Masuk ke ruang partisipasi',
    desc: 'Pilih akun contoh untuk menjelajahi fitur sesuai perannya.',
    action: 'Masuk dengan akun demo'
  },
  '/demo/registrasi': {
    title: 'Buat akun demonstrasi',
    desc: 'Coba alur pendaftaran dengan identitas warga sintetis.',
    action: 'Daftarkan akun demo'
  },
  '/demo/lupa-sandi': {
    title: 'Pulihkan akses akun',
    desc: 'Pilih akun contoh untuk membuka alur pemulihan lokal.',
    action: 'Siapkan pemulihan'
  },
  '/demo/reset-sandi': {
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
  const isRecovery = path === '/demo/lupa-sandi',
    isRegister = path === '/demo/registrasi',
    isReset = path === '/demo/reset-sandi'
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
      if (path === '/demo/login') {
        setRole(selected)
        notify('Masuk sebagai ' + selected + ' dalam preview.')
      }
    }, 350)
  }
  const next = isRecovery ? '/demo/reset-sandi' : isRegister || isReset ? '/demo/login' : '/demo/dashboard'
  return (
    <main className="op-auth v4-auth">
      <section className="op-auth-main">
        <div className="op-auth-top">
          <Brand />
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
                  : path === '/demo/login'
                    ? 'Peran aktif Anda adalah ' + selected + '.'
                    : 'Lanjutkan ke halaman masuk untuk memilih akun contoh.'}
              </p>
              <button className="btn primary" onClick={() => navigate(next)}>
                {isRecovery ? 'Lanjut atur ulang' : path === '/demo/login' ? 'Buka dashboard' : 'Ke halaman masuk'}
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
                {path === '/demo/login' && (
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
                {path === '/demo/login' ? (
                  <>
                    <Link to="/demo/registrasi">Daftar akun demo</Link>
                    <Link to="/demo/lupa-sandi">Lupa sandi?</Link>
                  </>
                ) : (
                  <Link to="/demo/login">Kembali ke halaman masuk</Link>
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
