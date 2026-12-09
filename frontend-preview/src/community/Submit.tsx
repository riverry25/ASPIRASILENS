import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CheckCheck, FilePlus2, ScanText, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePreview } from '../state'
import {
  categories,
  createAspiration,
  emptyDraft,
  hasPersonalData,
  regions,
  suggestedCategory,
  types,
  validateStep,
  type Draft,
} from './data'
import { SelectField } from './parts'
const steps = [
  'Informasi dasar',
  'Wilayah dan kategori',
  'Deskripsi aspirasi',
  'Lampiran dan privasi',
  'Review dan konfirmasi',
]
export default function Submit() {
  const { items, setItems, role, notify, log } = usePreview()
  const [draft, setDraft] = useState<Draft>({ ...emptyDraft }),
    [step, setStep] = useState(0),
    [consent, setConsent] = useState(false),
    [error, setError] = useState(''),
    [success, setSuccess] = useState('')
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }))
    setError('')
  }
  const recommendation = suggestedCategory(draft.title + ' ' + draft.body)
  function proceed() {
    const issue = validateStep(step, draft, consent)
    if (issue) {
      setError(issue)
      return
    }
    if (step < 4) {
      setStep(step + 1)
      setError('')
      return
    }
    try {
      const item = createAspiration(items, draft, consent, role)
      setItems((current) => [item, ...current])
      log('Aspirasi ' + item.id + ' diterima')
      notify('Aspirasi simulasi diterima')
      setSuccess(item.id)
    } catch (e) {
      setError((e as Error).message)
    }
  }
  if (success)
    return (
      <section className="cm panel cm-success">
        <CheckCheck size={36} />
        <span className="cm-overline">Konfirmasi pengiriman</span>
        <h2>Aspirasi berhasil diterima</h2>
        <p>
          Nomor pelacakan simulasi <strong>{success}</strong>. Kiriman masuk ke antrean moderasi.
        </p>
        <Link className="btn primary" to={'/aspirasi/saya?id=' + success}>
          Lacak aspirasi <ArrowRight size={16} />
        </Link>
      </section>
    )
  return (
    <div className="cm cm-form-layout">
      <nav className="cm-step-nav" aria-label="Tahap formulir">
        {steps.map((s, i) => (
          <button
            aria-current={i === step ? 'step' : undefined}
            key={s}
            disabled={i > step}
            onClick={() => {
              setStep(i)
              setError('')
            }}
          >
            <span>{i < step ? <Check size={15} /> : String(i + 1).padStart(2, '0')}</span>
            {s}
          </button>
        ))}
      </nav>
      <section className="panel cm-panel cm-form">
        <div className="cm-form-heading">
          <span className="cm-overline">Langkah {step + 1} dari 5</span>
          <h2>{steps[step]}</h2>
          <progress aria-label="Kemajuan pengisian" max={5} value={step + 1} />
        </div>
        <form
          key={step}
          onSubmit={(e) => {
            e.preventDefault()
            proceed()
          }}
          noValidate
        >
          {step === 0 && (
            <>
              <label className="cm-input">
                Judul aspirasi
                <input
                  autoFocus
                  value={draft.title}
                  maxLength={120}
                  onChange={(e) => set('title', e.target.value)}
                  placeholder="Contoh: Perbaikan trotoar menuju pasar"
                />
                <small>{draft.title.length}/120 karakter · minimal 8</small>
              </label>
              <SelectField
                label="Jenis aspirasi"
                options={types}
                value={draft.type}
                change={(v) => set('type', v)}
                all={false}
              />
            </>
          )}
          {step === 1 && (
            <>
              <SelectField
                label="Wilayah"
                value={draft.region}
                options={[...regions, 'Belum diketahui']}
                change={(v) => set('region', v)}
                all={false}
              />
              <SelectField
                label="Kategori"
                value={draft.category}
                options={categories}
                change={(v) => set('category', v)}
                all={false}
              />
              <div className="cm-callout">
                <ScanText size={19} />
                <div>
                  <b>Saran kategori dari judul</b>
                  <p>{recommendation} · simulasi pencocokan kata.</p>
                  <button
                    type="button"
                    className="cm-text"
                    onClick={() => set('category', recommendation)}
                  >
                    Gunakan saran
                  </button>
                </div>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <label className="cm-input">
                Deskripsi aspirasi
                <textarea
                  autoFocus
                  value={draft.body}
                  maxLength={2000}
                  rows={6}
                  onChange={(e) => set('body', e.target.value)}
                  placeholder="Jelaskan kondisi, dampak, dan perbaikan yang diusulkan menggunakan contoh fiktif."
                />
                <small>{draft.body.length}/2.000 karakter · minimal 24</small>
              </label>
              <div className="cm-callout">
                <ScanText size={19} />
                <div>
                  <b>Pemeriksaan teks simulasi</b>
                  <p>
                    {hasPersonalData(draft.body)
                      ? 'Pola kontak terdeteksi. Hapus sebelum melanjutkan.'
                      : 'Pola surel atau telepon belum terdeteksi.'}{' '}
                    Kategori yang disarankan: {recommendation}.
                  </p>
                  {draft.body.trim() && (
                    <button
                      type="button"
                      className="cm-text"
                      onClick={() => {
                        const t = draft.body.trim().replace(/\s+/g, ' ')
                        set(
                          'body',
                          t.charAt(0).toLocaleUpperCase('id') +
                            t.slice(1) +
                            (/[.!?]$/.test(t) ? '' : '.'),
                        )
                      }}
                    >
                      Rapikan ejaan dasar
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <div className="cm-attachment">
                <FilePlus2 size={23} />
                <div>
                  <strong>Lampiran contoh</strong>
                  <p>Tambahkan sketsa sintetis tanpa membuka berkas perangkat.</p>
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    set('attachments', draft.attachments.length ? [] : ['Sketsa lokasi demonstrasi.svg'])
                  }
                >
                  {draft.attachments.length ? 'Lepaskan contoh' : 'Lampirkan contoh'}
                </button>
              </div>
              {draft.attachments.length > 0 && <small>{draft.attachments[0]}</small>}
              <label className="cm-check">
                <input
                  type="checkbox"
                  checked={draft.anonymous}
                  onChange={(e) => set('anonymous', e.target.checked)}
                />
                Tampilkan sebagai warga anonim
              </label>
              <label className="cm-check">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked)
                    setError('')
                  }}
                />
                Saya menggunakan informasi fiktif dan memahami pengiriman ini adalah simulasi.
              </label>
            </>
          )}
          {step === 4 && (
            <>
              <div className="cm-callout">
                <ShieldCheck size={20} />
                <div>
                  <b>Periksa kiriman sebelum mengirim</b>
                  <p>Moderator demo akan meninjau aspirasi sebelum tampil di halaman publik.</p>
                </div>
              </div>
              <h3>{draft.title}</h3>
              <p>{draft.body}</p>
              <dl className="cm-dl">
                {Object.entries({
                  Jenis: draft.type,
                  Wilayah: draft.region,
                  Kategori: draft.category,
                  Lampiran: draft.attachments[0] ?? 'Tanpa lampiran',
                  Identitas: draft.anonymous ? 'Warga anonim' : 'Warga demo',
                }).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {error && (
            <p className="cm-error" role="alert">
              {error}
            </p>
          )}
          <div className="cm-form-actions">
            {step > 0 && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setStep(step - 1)
                  setError('')
                }}
              >
                <ArrowLeft size={16} />
                Kembali
              </button>
            )}
            <button type="submit" className="btn primary">
              {step === 4 ? 'Kirim aspirasi simulasi' : 'Lanjutkan'}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
