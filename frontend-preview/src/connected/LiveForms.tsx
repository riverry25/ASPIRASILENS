import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
  Sparkles,
  SquarePen,
  UserCheck,
} from 'lucide-react'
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
  { name: 'Masyarakat', scope: 'Kirim aspirasi, lacak linimasa, & terima notifikasi', tag: 'Daftar langsung' },
  { name: 'Moderator', scope: 'Tinjau privasi PII & kelayakan publikasi', tag: 'Terverifikasi' },
  { name: 'Instansi', scope: 'Tanggapi & tindaklanjuti aspirasi sesuai wilayah', tag: 'Yurisdiksi' },
  { name: 'Administrator', scope: 'Terbitkan Program Pemerintah & Informasi Publik', tag: 'Pengelola' },
]

export function Login({ onSignedIn }: { onSignedIn?: () => void }) {
  const [register, setRegister] = useState(false),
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
      setNotice('Akun belum dapat diakses. Periksa email, sandi, dan status konfirmasi email.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="form-layout">
      <form className="panel stack" onSubmit={submit}>
        <div>
          <span className="eyebrow-tag">AUTENTIKASI SUPABASE</span>
          <h2>{register ? 'Daftar akun warga' : 'Masuk ke akun Supabase'}</h2>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>
            {register
              ? 'Buat akun baru untuk menyampaikan aspirasi dan memantau tindak lanjutnya.'
              : 'Masuk untuk mengakses fitur sesuai peran yang diverifikasi server.'}
          </p>
        </div>
        <label className="field">
          Email
          <input type="email" name="email" required autoComplete="email" placeholder="nama@email.com" />
        </label>
        <label className="field">
          Kata sandi
          <input
            type="password"
            name="password"
            required
            minLength={register ? 8 : 1}
            autoComplete={register ? 'new-password' : 'current-password'}
            placeholder={register ? 'Minimal 8 karakter' : 'Masukkan kata sandi'}
          />
        </label>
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
        {notice && <p role="status">{notice}</p>}
      </form>

      <aside className="auth-showcase">
        <span className="stn-kicker">
          <ShieldCheck size={14} /> KEAMANAN & MATRIKS PERAN
        </span>
        <h3>Akses Terproteksi Row-Level Security</h3>
        <p>
          Sesi aktif disimpan di memori tab untuk keamanan perangkat bersama. Seluruh hak akses divalidasi langsung di
          level database.
        </p>
        <div className="role-cards">
          {ROLE_GUIDE.map((r) => (
            <div key={r.name} className="role-card-mini">
              <div>
                <strong>{r.name}</strong>
                <small>{r.scope}</small>
              </div>
              <span className="role-badge-pill">{r.tag}</span>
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
      <section className="needs-hero" aria-label="Ringkasan identitas akun">
        <div className="row" style={{ gap: 16 }}>
          <div className="op-avatar" style={{ borderColor: 'rgba(56,189,248,0.5)', color: '#38BDF8' }}>
            {initials || 'AL'}
          </div>
          <div>
            <small>
              <UserCheck size={13} /> AKUN TERVERIFIKASI SUPABASE
            </small>
            <h2>{aliasPreview.trim() || account.alias || 'Pengguna AspirasiLens'}</h2>
            <p>
              Peran aktif: <strong style={{ color: '#ffffff' }}>{account.role}</strong>
              {account.region ? ` · Wilayah kewenangan ${account.region}` : ' · Akses partisipasi publik'}
            </p>
          </div>
        </div>
        <div className="row">
          <Link className="btn primary" to="/terhubung/dashboard">
            <LayoutDashboard size={15} /> Command Center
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

        <aside className="auth-showcase">
          <span className="stn-kicker">
            <ShieldCheck size={14} /> PRIVASI PUBLIK
          </span>
          <h3>Perlindungan Identitas</h3>
          <p>
            Nama tampilan hanya digunakan untuk identifikasi internal sesi Anda. Aspirasi publik tidak pernah mengekspos
            email, UUID akun, maupun kontak pribadi Anda.
          </p>
          <div className="role-card-mini">
            <div>
              <strong>Pratinjau Tampilan Sesi</strong>
              <small>{aliasPreview.trim() || 'Belum diatur'}</small>
            </div>
            <span className="role-badge-pill">{account.role}</span>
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
    [busy, setBusy] = useState(false)

  const stepDone1 = titleVal.trim().length >= 8 && regionVal.trim().length > 0
  const stepDone2 = bodyVal.trim().length >= 24
  const piiDetected = hasPersonalData(titleVal + ' ' + bodyVal)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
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
      <section className="needs-hero" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
        <small>
          <CheckCircle2 size={14} /> KONFIRMASI PENGIRIMAN TERCATAT
        </small>
        <h2>Aspirasi diterima</h2>
        <p>
          Nomor pelacakan: <strong style={{ color: '#38BDF8', fontFamily: 'var(--mono)' }}>{id}</strong>. Kiriman Anda
          masuk ke antrean peninjauan privasi moderator sebelum tampil di ruang publik.
        </p>
        <div className="row">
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
    <div className="form-layout" style={{ maxWidth: 1180 }}>
      <form className="panel stack" onSubmit={submit}>
        <div className="case-stepper" aria-label="Tahapan pengisian formulir" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          <div className={'case-step ' + (stepDone1 ? 'done' : 'current')}>
            <i>{stepDone1 ? '✓' : '1'}</i>
            <span>Identitas & Wilayah</span>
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

        <div className="row" style={{ gap: 14 }}>
          <label className="field" style={{ flex: 1 }}>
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
          <label className="field" style={{ flex: 1 }}>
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

        <div className="stack" style={{ gap: 8 }}>
          <small style={{ fontWeight: 650, color: 'var(--muted)' }}>PILIH KATEGORI CEPAT</small>
          <div className="cat-picker-grid">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                className={'cat-pick-btn ' + (categoryVal === c ? 'active' : '')}
                onClick={() => setCategoryVal(c)}
              >
                <i style={{ background: getCategoryColor(c) }} />
                <span>{c}</span>
              </button>
            ))}
          </div>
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
            placeholder="Jelaskan lokasi umum, kondisi yang terjadi, dampak, dan kebutuhan perbaikan (min. 24 karakter)."
          />
        </label>

        {piiDetected && (
          <div className="notice" role="alert" style={{ background: 'var(--danger-bg)', color: 'var(--danger)', borderLeftColor: 'var(--danger)' }}>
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
            <Eye size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> PRATINJAU KARTU PUBLIK
          </span>
          <div className="preview-live-card" style={{ borderLeftColor: catColor }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="cat-chip">
                <i style={{ background: catColor }} /> {categoryVal}
              </span>
              <span className="st-pill warn">Menunggu tinjauan</span>
            </div>
            <strong>{titleVal.trim() || 'Judul aspirasi Anda akan tampil di sini…'}</strong>
            <p>{bodyVal.trim() || 'Uraian kondisi lapangan dan usulan perbaikan akan terbaca oleh publik setelah lolos pemeriksaan moderator.'}</p>
            <div className="md-item-meta">
              <span>
                <MapPin size={12} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
                {regionVal.trim() || 'Wilayah layanan'}
              </span>
              <span>· Identitas pribadi tersembunyi</span>
            </div>
          </div>
        </aside>

        <aside className="auth-showcase">
          <span className="stn-kicker">
            <Sparkles size={14} /> PANDUAN PENGIRIMAN
          </span>
          <h3>Standar Aspirasi Efektif</h3>
          <div className="role-cards">
            <div className="role-card-mini">
              <div>
                <strong>Lokasi Umum & Spesifik</strong>
                <small>Sebutkan fasilitas atau koridor tanpa alamat rumah pribadi.</small>
              </div>
              <span className="role-badge-pill">Privasi</span>
            </div>
            <div className="role-card-mini">
              <div>
                <strong>Fakta & Usulan Solusi</strong>
                <small>Pisahkan pengamatan kondisi nyata dari harapan perbaikan.</small>
              </div>
              <span className="role-badge-pill">Jelas</span>
            </div>
            <div className="role-card-mini">
              <div>
                <strong>Nomor Pelacakan Unik</strong>
                <small>Pantau moderasi hingga tanggapan instansi di Aspirasi Saya.</small>
              </div>
              <span className="role-badge-pill">Terlacak</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
