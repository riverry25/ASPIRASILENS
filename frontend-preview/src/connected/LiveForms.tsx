import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
  SquarePen,
  UserCheck,
} from 'lucide-react'
import { StatusBadge } from '../components/DataPrimitives'
import { categories, hasPersonalData } from '../community/data'
import { getCategoryColor } from '../styles/tokens'
import { database, message, rpc, type Account } from './api'

export function nextRouteForRole(role: string) {
  if (role === 'Masyarakat') return '/terhubung/baru'
  if (role === 'Moderator' || role === 'Administrator') return '/terhubung/moderasi'
  if (role === 'Instansi') return '/terhubung/instansi'
  return '/terhubung/dashboard'
}

const ROLE_GUIDE = [
  { name: 'Masyarakat', scope: 'Sampaikan aspirasi, lacak linimasa, & terima notifikasi', tag: 'Daftar langsung' },
  { name: 'Moderator', scope: 'Tinjau privasi data pribadi & kelayakan publikasi', tag: 'Terverifikasi' },
  { name: 'Instansi', scope: 'Tanggapi & tindaklanjuti aspirasi sesuai wilayah', tag: 'Wilayah kerja' },
  { name: 'Administrator', scope: 'Terbitkan Program Pemerintah & Informasi Publik', tag: 'Pengelola' },
]

export function Login({ onSignedIn }: { onSignedIn?: () => void }) {
  const [register, setRegister] = useState(false),
    [showPassword, setShowPassword] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget,
      data = new FormData(form)
    setBusy(true)
    setNotice('')
    try {
      const credentials = { email: String(data.get('email')).trim(), password: String(data.get('password')) }
      const result = register
        ? await database().auth.signUp({
            ...credentials,
            options: { emailRedirectTo: location.origin + '/terhubung/akun' },
          })
        : await database().auth.signInWithPassword(credentials)
      if (result.error) throw result.error
      form.reset()
      if (!register) onSignedIn?.()
      setNotice(
        register ? 'Permintaan pendaftaran diproses. Periksa email konfirmasi bila diperlukan.' : 'Anda sudah masuk.',
      )
    } catch {
      setNotice('Akun belum dapat diakses. Periksa email, kata sandi, dan status konfirmasi email Anda.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-layout-calm">
      <form className="panel stack auth-card-focused" onSubmit={submit}>
        <div>
          <span className="eyebrow-tag">AKUN ASPIRASILENS</span>
          <h2>{register ? 'Daftar akun warga' : 'Masuk ke akun Anda'}</h2>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>
            {register
              ? 'Buat akun untuk menyampaikan aspirasi, melacak progres, dan menerima pembaruan tindak lanjut.'
              : 'Masuk untuk mengakses ruang partisipasi atau pengelolaan sesuai peran Anda.'}
          </p>
        </div>

        <label className="field">
          Email
          <input type="email" name="email" required autoComplete="email" placeholder="nama@email.com" />
        </label>

        <div className="field">
          <label htmlFor="auth-password-input">Kata sandi</label>
          <div className="password-wrap">
            <input
              id="auth-password-input"
              type={showPassword ? 'text' : 'password'}
              name="password"
              required
              minLength={register ? 8 : 1}
              autoComplete={register ? 'new-password' : 'current-password'}
              placeholder={register ? 'Minimal 8 karakter' : 'Masukkan kata sandi'}
            />
            <button
              type="button"
              className="password-toggle-btn"
              aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="form-actions">
          <button disabled={busy} className="btn primary">
            {busy ? 'Memproses…' : register ? 'Daftar' : 'Masuk'}
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => {
              setRegister(!register)
              setNotice('')
            }}
          >
            {register ? 'Sudah punya akun' : 'Buat akun warga'}
          </button>
        </div>
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
      </form>

      <aside className="panel auth-guide-calm">
        <span className="eyebrow-tag">
          <ShieldCheck size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> KEAMANAN & PERAN AKUN
        </span>
        <h3>Hak akses sesuai peran</h3>
        <p className="muted" style={{ fontSize: 13.5 }}>
          Sesi aktif dijaga per tab demi keamanan perangkat bersama. Identitas pribadi Anda tidak ditampilkan di ruang
          aspirasi publik.
        </p>
        <div className="role-cards-calm">
          {ROLE_GUIDE.map((r) => (
            <div key={r.name} className="role-card-calm">
              <div>
                <strong>{r.name}</strong>
                <small>{r.scope}</small>
              </div>
              <span className="tag">{r.tag}</span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  )
}

export function Profile({ account, refresh }: { account: Account; refresh: () => void }) {
  const navigate = useNavigate()
  const [note, setNote] = useState(''),
    [busy, setBusy] = useState(false)
  const [aliasPreview, setAliasPreview] = useState(account.alias ?? '')
  const nextStep = nextRouteForRole(account.role)

  const initials = (aliasPreview || account.role || 'AL')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const alias = String(new FormData(e.currentTarget).get('alias'))
    setBusy(true)
    setNote('')
    try {
      await rpc('al_profile', { p_alias: alias })
      refresh()
      navigate(nextStep)
    } catch (err) {
      setNote(message(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <section className="panel profile-header-calm" aria-label="Ringkasan identitas akun">
        <div className="row" style={{ gap: 14 }}>
          <div className="profile-avatar-calm">{initials || 'AL'}</div>
          <div>
            <span className="eyebrow-tag">
              <UserCheck size={12} style={{ display: 'inline', verticalAlign: '-1px' }} /> AKUN AKTIF
            </span>
            <h2>{aliasPreview.trim() || account.alias || 'Pengguna AspirasiLens'}</h2>
            <p className="muted" style={{ fontSize: 13.5 }}>
              Peran aktif: <strong>{account.role}</strong>
              {account.region ? ` · Wilayah kerja ${account.region}` : ' · Akses partisipasi publik'}
            </p>
          </div>
        </div>
        <div className="row">
          <Link className="btn primary" to="/terhubung/dashboard">
            <LayoutDashboard size={15} /> Dashboard
          </Link>
          {account.role === 'Masyarakat' && (
            <Link className="btn" to="/terhubung/baru">
              <SquarePen size={15} /> Tulis aspirasi baru
            </Link>
          )}
        </div>
      </section>

      <div className="form-layout">
        <form className="panel stack" onSubmit={save}>
          <div>
            <span className="eyebrow-tag">PENGATURAN IDENTITAS</span>
            <h2>Profil akun</h2>
            <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>
              Peran Anda: <strong>{account.role}</strong>
              {account.region ? ' · ' + account.region : ''}
            </p>
          </div>
          <label className="field">
            Nama tampilan
            <input
              defaultValue={account.alias ?? ''}
              name="alias"
              required
              maxLength={60}
              onChange={(e) => setAliasPreview(e.target.value)}
              placeholder="Contoh: Warga Bandung"
            />
          </label>
          <div className="form-actions">
            <button disabled={busy} className="btn primary">
              {busy ? 'Menyimpan…' : 'Simpan profil'}
            </button>
          </div>
          {note && <p role="status">{note}</p>}
        </form>

        <aside className="panel auth-guide-calm">
          <span className="eyebrow-tag">
            <ShieldCheck size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> PRIVASI PUBLIK
          </span>
          <h3>Perlindungan Identitas</h3>
          <p className="muted" style={{ fontSize: 13.5 }}>
            Nama tampilan hanya digunakan untuk identifikasi internal sesi Anda. Aspirasi publik tidak pernah mengekspos
            email, kode akun, maupun kontak pribadi Anda.
          </p>
          <div className="role-card-calm">
            <div>
              <strong>Pratinjau Tampilan Sesi</strong>
              <small>{aliasPreview.trim() || 'Belum diatur'}</small>
            </div>
            <span className="tag">{account.role}</span>
          </div>
        </aside>
      </div>
    </div>
  )
}

export function Submission() {
  const [id, setId] = useState(() => crypto.randomUUID()),
    [titleVal, setTitleVal] = useState(''),
    [bodyVal, setBodyVal] = useState(''),
    [regionVal, setRegionVal] = useState(''),
    [categoryVal, setCategoryVal] = useState(categories[0]),
    [notice, setNotice] = useState(''),
    [done, setDone] = useState(false),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(false)

  const stepDone1 = titleVal.trim().length >= 8 && regionVal.trim().length > 0
  const stepDone2 = bodyVal.trim().length >= 24
  const piiDetected = hasPersonalData(titleVal + ' ' + bodyVal)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const fields = new FormData(e.currentTarget)
    setBusy(true)
    try {
      await rpc('al_submit', {
        p_id: id,
        p_title: fields.get('title'),
        p_body: fields.get('body'),
        p_region: fields.get('region'),
        p_category: fields.get('category'),
      })
      setDone(true)
    } catch (err) {
      setNotice(message(err))
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <section className="panel stack" style={{ maxWidth: 700, borderLeft: '4px solid var(--st-resolved)' }}>
        <div className="row" style={{ gap: 10 }}>
          <CheckCircle2 size={22} style={{ color: 'var(--st-resolved)' }} />
          <span className="eyebrow-tag" style={{ marginBottom: 0, color: 'var(--st-resolved)' }}>
            PENGIRIMAN TERCATAT
          </span>
        </div>
        <h2>Aspirasi diterima</h2>
        <p className="muted">
          Kiriman Anda masuk ke antrean pemeriksaan privasi moderator sebelum tampil di ruang publik. Simpan nomor
          pelacakan berikut untuk memantau perkembangan:
        </p>
        <div className="row" style={{ gap: 10 }}>
          <code className="track-code-box">{id}</code>
          <button
            type="button"
            className="btn"
            onClick={() => {
              navigator.clipboard?.writeText(id).then(() => {
                setCopied(true)
                window.setTimeout(() => setCopied(false), 2000)
              })
            }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Tersalin' : 'Salin ID'}
          </button>
        </div>
        <div className="row" style={{ marginTop: 4 }}>
          <Link className="btn primary" to="/terhubung/saya">
            Lacak aspirasi saya <ArrowRight size={15} />
          </Link>
          <button
            className="btn"
            onClick={() => {
              setId(crypto.randomUUID())
              setTitleVal('')
              setBodyVal('')
              setRegionVal('')
              setDone(false)
              setNotice('')
            }}
          >
            Tulis aspirasi lain
          </button>
        </div>
      </section>
    )
  }

  const catColor = getCategoryColor(categoryVal)

  return (
    <div className="form-layout" style={{ maxWidth: 1160 }}>
      <form className="panel stack" onSubmit={submit}>
        <div
          className="case-stepper"
          aria-label="Tahapan pengisian formulir"
          style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
        >
          <div className={'case-step ' + (stepDone1 ? 'done' : 'current')}>
            <i>{stepDone1 ? '✓' : '1'}</i>
            <span>Judul & Wilayah</span>
          </div>
          <div className={'case-step ' + (stepDone2 ? 'done' : stepDone1 ? 'current' : '')}>
            <i>{stepDone2 ? '✓' : '2'}</i>
            <span>Uraian Aspirasi</span>
          </div>
          <div className={'case-step ' + (stepDone1 && stepDone2 ? 'current' : '')}>
            <i>3</i>
            <span>Tinjau & Kirim</span>
          </div>
        </div>

        <label className="field">
          <span className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
            <span>Judul</span>
            <small className="muted">{titleVal.length}/160</small>
          </span>
          <input
            name="title"
            required
            minLength={8}
            maxLength={160}
            value={titleVal}
            onChange={(e) => setTitleVal(e.target.value)}
            placeholder="Ringkas dan spesifik (min. 8 karakter)"
          />
        </label>

        <div className="split">
          <label className="field">
            Wilayah layanan
            <input
              name="region"
              required
              maxLength={100}
              value={regionVal}
              onChange={(e) => setRegionVal(e.target.value)}
              placeholder="Misalnya Bandung, Semarang, Surabaya"
            />
          </label>
          <label className="field">
            Kategori
            <select name="category" value={categoryVal} onChange={(e) => setCategoryVal(e.target.value)}>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
            <span>Isi aspirasi</span>
            <small className="muted">{bodyVal.length}/4000</small>
          </span>
          <textarea
            name="body"
            required
            minLength={24}
            maxLength={4000}
            rows={5}
            value={bodyVal}
            onChange={(e) => setBodyVal(e.target.value)}
            placeholder="Jelaskan lokasi umum, kondisi lapangan, dampak bagi warga, dan kebutuhan perbaikan (min. 24 karakter)."
          />
        </label>

        {piiDetected && (
          <div
            className="notice"
            role="alert"
            style={{ background: 'var(--danger-bg)', color: 'var(--danger)', borderLeftColor: 'var(--danger)' }}
          >
            Pola nomor telepon, email, atau NIK terdeteksi. Hapus informasi pribadi demi keamanan Anda sebelum mengirim.
          </div>
        )}

        <div className="form-actions">
          <button disabled={busy} className="btn primary">
            {busy ? 'Mengirim…' : 'Kirim untuk ditinjau'}
          </button>
        </div>
        {notice && <p role="status">{notice}</p>}
      </form>

      <div className="stack">
        <aside className="panel stack">
          <span className="eyebrow-tag">
            <Eye size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> PRATINJAU TAMPILAN PUBLIK
          </span>
          <div className="preview-live-card">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="cat-chip">
                <i style={{ background: catColor }} /> {categoryVal}
              </span>
              <StatusBadge value="Menunggu" />
            </div>
            <strong>{titleVal.trim() || 'Judul aspirasi Anda akan tampil di sini…'}</strong>
            <p>
              {bodyVal.trim() ||
                'Uraian kondisi lapangan dan usulan perbaikan akan terbaca oleh publik setelah lolos pemeriksaan privasi moderator.'}
            </p>
            <div className="md-item-meta">
              <span>
                <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
                {regionVal.trim() || 'Wilayah layanan'}
              </span>
              <span>· Identitas pribadi tidak ditampilkan</span>
            </div>
          </div>
        </aside>

        <aside className="panel auth-guide-calm">
          <span className="eyebrow-tag">PANDUAN PENGIRIMAN</span>
          <h3>Standar aspirasi efektif</h3>
          <div className="role-cards-calm">
            <div className="role-card-calm">
              <div>
                <strong>Lokasi umum & spesifik</strong>
                <small>Sebutkan fasilitas atau koridor tanpa alamat rumah pribadi.</small>
              </div>
              <span className="tag">Privasi</span>
            </div>
            <div className="role-card-calm">
              <div>
                <strong>Fakta & usulan perbaikan</strong>
                <small>Pisahkan pengamatan kondisi nyata dari harapan tindak lanjut.</small>
              </div>
              <span className="tag">Jelas</span>
            </div>
            <div className="role-card-calm">
              <div>
                <strong>Pelacakan transparan</strong>
                <small>Pantau hasil tinjauan hingga tanggapan di halaman Aspirasi Saya.</small>
              </div>
              <span className="tag">Terlacak</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
