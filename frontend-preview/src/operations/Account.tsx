import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, Check, Fingerprint, KeyRound, PanelLeft, RotateCcw, ShieldCheck, UserRound } from 'lucide-react'
import { usePreview, useMemory, type Role } from '../state'
import { Dialog, Section } from './parts'
import { demoAliases } from './services'

const roleAliases: Record<Role, string[]> = {
  Pengunjung: ['Pembaca Angsana', 'Pembaca Kenari'],
  Masyarakat: demoAliases,
  Instansi: ['Unit Layanan Demo', 'Meja Tindak Lanjut'],
  Moderator: ['Peninjau Angsana', 'Peninjau Kenari'],
  Administrator: ['Pengelola Angsana', 'Pengelola Kenari']
}
function CheckRow({
  name,
  detail,
  value,
  change
}: {
  name: string
  detail: string
  value: boolean
  change: (value: boolean) => void
}) {
  return (
    <label className="op-switch-row">
      <span>
        <strong>{name}</strong>
        <small>{detail}</small>
      </span>
      <input role="switch" type="checkbox" checked={value} onChange={(e) => change(e.target.checked)} />
    </label>
  )
}
export default function Account({ settings }: { settings: boolean }) {
  const { role, notify, log, compact, setCompact, reset, setRole } = usePreview()
  const navigate = useNavigate()
  const [prefs, setPrefs] = useMemory('op:preferences:' + role, {
    updates: true,
    privateAlias: true,
    alias: roleAliases[role][0]
  })
  const [draft, setDraft] = useState(prefs)
  const [small, setSmall] = useState(compact)
  const [confirm, setConfirm] = useState(false)
  const initials = prefs.alias
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
  const save = (e: FormEvent) => {
    e.preventDefault()
    setPrefs(draft)
    if (settings) setCompact(small)
    log('Preferensi akun demo diperbarui')
    notify('Pengaturan tersimpan untuk sesi ini.')
  }
  return (
    <div className="op-workspace">
      <div className="op-account-strip">
        <div className="op-avatar">{initials}</div>
        <div>
          <small>AKUN DEMONSTRASI</small>
          <h2>{prefs.alias}</h2>
          <p>{role} · Profil sintetis</p>
        </div>
        <span className="op-account-symbol">
          <Fingerprint size={52} />
        </span>
      </div>
      <nav className="op-tabs" aria-label="Navigasi akun">
        <Link to="/demo/profil" aria-current={!settings ? 'page' : undefined}>
          Profil
        </Link>
        <Link to="/demo/pengaturan" aria-current={settings ? 'page' : undefined}>
          Pengaturan
        </Link>
      </nav>
      <div className="op-cols">
        <form onSubmit={save} className="op-form-stack">
          {!settings ? (
            <Section title="Identitas publik" kicker="PROFIL SESI" action={<UserRound size={20} />}>
              <label className="field">
                Alias demonstrasi
                <select value={draft.alias} onChange={(e) => setDraft({ ...draft, alias: e.target.value })}>
                  {roleAliases[role].map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <CheckRow
                name="Sembunyikan alias di pratinjau profil"
                detail="Tampilkan sebutan Warga anonim pada contoh profil publik."
                value={draft.privateAlias}
                change={(v) => setDraft({ ...draft, privateAlias: v })}
              />
              <div className="op-inline-preview">
                <small>PRATINJAU PUBLIK</small>
                <strong>{draft.privateAlias ? 'Warga anonim' : draft.alias}</strong>
              </div>
            </Section>
          ) : (
            <>
              <Section title="Notifikasi" action={<Bell size={19} />}>
                <CheckRow
                  name="Pemberitahuan sesi"
                  detail="Tampilkan pemberitahuan di pusat notifikasi."
                  value={draft.updates}
                  change={(v) => setDraft({ ...draft, updates: v })}
                />
              </Section>
              <Section title="Tampilan" action={<PanelLeft size={19} />}>
                <div
                  aria-label={small ? 'Pratinjau sidebar ringkas' : 'Pratinjau sidebar penuh'}
                  role="img"
                  className={'op-theme-preview ' + (small ? 'compact' : '')}
                >
                  <i />
                  <span />
                  <b />
                  <em />
                </div>
                <CheckRow
                  name="Sidebar ringkas"
                  detail="Gunakan navigasi desktop yang ringkas."
                  value={small}
                  change={setSmall}
                />
                <dl className="op-definition">
                  <dt>Tema</dt>
                  <dd>Ruang kerja terang · navigasi tenang</dd>
                  <dt>Bahasa</dt>
                  <dd>Bahasa Indonesia</dd>
                </dl>
              </Section>
            </>
          )}
          <div>
            <button className="btn primary">
              <Check size={16} />
              Simpan {settings ? 'pengaturan' : 'profil'}
            </button>
          </div>
        </form>
        <div className="op-form-stack">
          <Section title="Keamanan sesi" kicker="AKSES DEMONSTRASI" action={<ShieldCheck size={20} />}>
            <p>Sesi ini memakai akun contoh. Pemulihan sandi dapat dicoba melalui formulir simulasi.</p>
            <Link className="op-text-action" to="/demo/lupa-sandi">
              <KeyRound size={16} />
              Coba pemulihan sandi
            </Link>
            <button
              className="op-text-action"
              onClick={() => {
                setRole('Pengunjung')
                navigate('/')
                notify('Anda kembali sebagai Pengunjung.')
              }}
            >
              Keluar dari sesi akun
            </button>
          </Section>
          {settings && (
            <Section title="Data preview" action={<RotateCcw size={18} />}>
              <p>Reset mengembalikan seluruh fixture, role, dan preferensi sesi ke kondisi awal.</p>
              <button className="btn" onClick={() => setConfirm(true)}>
                Reset Preview Data
              </button>
            </Section>
          )}
        </div>
      </div>
      {confirm && (
        <Dialog title="Reset seluruh data preview?" onClose={() => setConfirm(false)}>
          <p>Aspirasi, tindakan moderasi, percakapan, dan preferensi yang dibuat pada sesi ini akan dikosongkan.</p>
          <div className="op-chip-row">
            <button className="btn" onClick={() => setConfirm(false)}>
              Batal
            </button>
            <button
              className="btn primary"
              onClick={() => {
                setConfirm(false)
                reset()
                navigate('/demo/dashboard')
              }}
            >
              Reset seluruh simulasi
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
