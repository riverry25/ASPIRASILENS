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
      <p className="muted">
        Sesi berjalan di tab ini. Setelah memuat ulang, masuk kembali untuk melihat data tersimpan.
      </p>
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
      <p role="status">{notice}</p>
    </form>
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
    <form className="panel stack" onSubmit={save}>
      <h2>Profil akun</h2>
      <p>
        Peran Anda: {account.role}
        {account.region ? ' · ' + account.region : ''}
      </p>
      <label className="field">
        Nama tampilan
        <input defaultValue={account.alias ?? ''} name="alias" required maxLength={60} />
      </label>
      <button disabled={busy} className="btn primary">
        {busy ? 'Menyimpan…' : 'Simpan profil'}
      </button>
      <p role="status">{note}</p>
    </form>
  )
}
export function Submission() {
  const [id, setId] = useState(() => crypto.randomUUID()),
    [notice, setNotice] = useState(''),
    [done, setDone] = useState(false),
    [busy, setBusy] = useState(false)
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
            setDone(false)
            setNotice('')
          }}
        >
          Tulis aspirasi lain
        </button>
      </div>
    )
  return (
    <form className="panel stack" onSubmit={submit}>
      <p>
        Judul, isi, wilayah, dan kategori dapat dibaca publik setelah moderasi. Hindari identitas pribadi dan alamat
        rumah.
      </p>
      <label className="field">
        Judul
        <input name="title" required minLength={8} maxLength={160} />
      </label>
      <label className="field">
        Wilayah layanan
        <input name="region" required maxLength={100} placeholder="Misalnya Bandung" />
      </label>
      <label className="field">
        Kategori
        <select name="category">
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="field">
        Isi aspirasi
        <textarea name="body" required minLength={24} maxLength={4000} />
      </label>
      <button className="btn primary" disabled={busy}>
        {busy ? 'Mengirim…' : 'Kirim untuk ditinjau'}
      </button>
      <p role="status">{notice}</p>
    </form>
  )
}
