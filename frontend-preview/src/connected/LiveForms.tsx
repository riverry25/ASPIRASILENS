import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { categories } from '../community/data'
import { database, message, rpc, type Account } from './api'

export function nextRouteForRole(role: string) {
  if (role === 'Masyarakat') return '/terhubung/baru'
  if (role === 'Moderator' || role === 'Administrator') return '/terhubung/moderasi'
  if (role === 'Instansi') return '/terhubung/instansi'
  return '/terhubung/dashboard'
}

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
        <h2>{register ? 'Daftar akun warga' : 'Masuk ke akun Supabase'}</h2>
        <label className="field">
          Email
          <input type="email" name="email" required autoComplete="email" />
        </label>
        <label className="field">
          Kata sandi
          <input
            type="password"
            name="password"
            required
            minLength={register ? 8 : 1}
            autoComplete={register ? 'new-password' : 'current-password'}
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
        <p role="status">{notice}</p>
      </form>
      <aside className="form-aside">
        <span className="eyebrow-tag">SESI & PRIVASI AKUN</span>
        <h3>Akses Berbasis Peran</h3>
        <ul>
          <li>Sesi login aktif di tab browser ini; muat ulang halaman akan meminta login kembali demi keamanan.</li>
          <li>Pendaftaran baru otomatis mendapat peran <strong>Masyarakat</strong> untuk mengirim dan melacak aspirasi.</li>
          <li>Akun petugas (Moderator, Instansi, Administrator) ditetapkan secara terverifikasi oleh pengelola proyek.</li>
        </ul>
      </aside>
    </div>
  )
}
export function Profile({ account, refresh }: { account: Account; refresh: () => void }) {
  const navigate = useNavigate()
  const [note, setNote] = useState(''),
    [busy, setBusy] = useState(false)
  const nextStep = nextRouteForRole(account.role)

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
    <div className="form-layout">
      <form className="panel stack" onSubmit={save}>
        <h2>Profil akun</h2>
        <p>
          Peran Anda: <strong>{account.role}</strong>
          {account.region ? ' · ' + account.region : ''}
        </p>
        <label className="field">
          Nama tampilan
          <input defaultValue={account.alias ?? ''} name="alias" required maxLength={60} />
        </label>
        <div className="form-actions">
          <button disabled={busy} className="btn primary">
            {busy ? 'Menyimpan…' : 'Simpan profil'}
          </button>
        </div>
        <p role="status">{note}</p>
      </form>
      <aside className="form-aside">
        <span className="eyebrow-tag">IDENTITAS AKUN</span>
        <h3>Privasi Publik</h3>
        <ul>
          <li>Nama tampilan membantu identifikasi internal akun Anda di sesi aplikasi.</li>
          <li>Aspirasi yang disetujui untuk publik tidak menampilkan email maupun identitas pribadi pemilik.</li>
        </ul>
      </aside>
    </div>
  )
}
export function Submission() {
  const [id, setId] = useState(() => crypto.randomUUID()),
    [titleLen, setTitleLen] = useState(0),
    [bodyLen, setBodyLen] = useState(0),
    [regionVal, setRegionVal] = useState(''),
    [notice, setNotice] = useState(''),
    [done, setDone] = useState(false),
    [busy, setBusy] = useState(false)
  const stepDone1 = titleLen >= 8 && regionVal.trim().length > 0
  const stepDone2 = bodyLen >= 24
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
  if (done)
    return (
      <div className="panel stack">
        <h2>Aspirasi diterima</h2>
        <p>Nomor pelacakan: {id}</p>
        <Link className="text-link" to="/terhubung/saya">
          Lacak aspirasi saya
        </Link>
        <button
          className="btn"
          onClick={() => {
            setId(crypto.randomUUID())
            setTitleLen(0)
            setBodyLen(0)
            setRegionVal('')
            setDone(false)
            setNotice('')
          }}
        >
          Tulis aspirasi lain
        </button>
      </div>
    )
  return (
    <div className="form-layout">
      <form className="panel stack" onSubmit={submit}>
        <div className="step-strip" aria-label="Tahapan pengisian formulir">
          <span className={stepDone1 ? 'done' : 'current'}>1. Identitas & Wilayah</span>
          <span className={stepDone2 ? 'done' : stepDone1 ? 'current' : ''}>2. Uraian Aspirasi</span>
          <span className={stepDone1 && stepDone2 ? 'current' : ''}>3. Tinjau & Kirim</span>
        </div>
        <label className="field">
          <span className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
            <span>Judul</span>
            <small className="muted">{titleLen}/160</small>
          </span>
          <input
            name="title"
            required
            minLength={8}
            maxLength={160}
            onChange={(e) => setTitleLen(e.target.value.length)}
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
              onChange={(e) => setRegionVal(e.target.value)}
              placeholder="Misalnya Bandung"
            />
          </label>
          <label className="field" style={{ flex: 1 }}>
            Kategori
            <select name="category">
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          <span className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
            <span>Isi aspirasi</span>
            <small className="muted">{bodyLen}/4000</small>
          </span>
          <textarea
            name="body"
            required
            minLength={24}
            maxLength={4000}
            rows={5}
            onChange={(e) => setBodyLen(e.target.value.length)}
            placeholder="Jelaskan lokasi umum, kondisi yang terjadi, dan kebutuhan perbaikan (min. 24 karakter)."
          />
        </label>
        <div className="form-actions">
          <button className="btn primary" disabled={busy}>
            {busy ? 'Mengirim…' : 'Kirim untuk ditinjau'}
          </button>
        </div>
        <p role="status">{notice}</p>
      </form>
      <aside className="form-aside">
        <span className="eyebrow-tag">PANDUAN PENGIRIMAN</span>
        <h3>Sebelum Mengirim</h3>
        <ul>
          <li>Judul, isi, wilayah, dan kategori dapat dibaca publik setelah lolos tinjauan moderator.</li>
          <li>Hindari mencantumkan nama lengkap warga lain, nomor telepon, NIK, atau alamat rumah presisi.</li>
          <li>Setelah dikirim, Anda menerima nomor pelacakan unik untuk memantau tanggapan instansi.</li>
        </ul>
      </aside>
    </div>
  )
}
