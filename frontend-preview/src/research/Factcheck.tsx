import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  BookOpenCheck,
  Check,
  ChevronRight,
  FileSearch,
  Files,
  History,
  Link2,
  ListChecks,
  ScanText,
  Scale,
} from 'lucide-react'
import { useMemory } from '../state'
import { checkClaim, factCases } from './catalog'

const stages = ['Mengidentifikasi klaim', 'Mencari bukti', 'Membandingkan informasi', 'Menyusun hasil']
type RecordItem = { id: string; text: string; caseId?: string; mode: 'text' | 'url' }
export default function Factcheck() {
  const [params] = useSearchParams()
  const initial = factCases.find((c) => c.id === params.get('contoh')) ?? factCases[0]
  const [mode, setMode] = useState<'text' | 'url'>('text')
  const [claim, setClaim] = useState(initial.claim)
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [history, setHistory] = useMemory<RecordItem[]>('research.fact.history', [])
  const [active, setActive] = useMemory<string>('research.fact.active', '')
  const [job, setJob] = useState<RecordItem | null>(null)
  const [stage, setStage] = useState(0)
  useEffect(() => {
    if (!job) return
    const timer = window.setTimeout(() => {
      if (stage < stages.length - 1) setStage(stage + 1)
      else {
        setHistory((old) => [job, ...old].slice(0, 20))
        setActive(job.id)
        setJob(null)
      }
    }, 320)
    return () => window.clearTimeout(timer)
  }, [stage, job, setActive, setHistory])
  const result = history.find((r) => r.id === active)
  const match = factCases.find((c) => c.id === result?.caseId)
  const run = () => {
    const input = (mode === 'url' ? url : claim).trim()
    if (input.length < 8) {
      setError('Masukkan setidaknya 8 karakter untuk memulai.')
      return
    }
    if (mode === 'url') {
      try {
        const parsed = new URL(input)
        if (!['http:', 'https:'].includes(parsed.protocol)) throw Error()
      } catch {
        setError('Gunakan format alamat http atau https.')
        return
      }
    }
    setError('')
    setStage(0)
    setJob({ id: crypto.randomUUID(), text: input, mode, caseId: mode === 'text' ? checkClaim(input)?.id : undefined })
  }
  return (
    <div className="research research-stack">
      <div className="research-split">
        <section className="panel r-panel">
          <div className="r-kicker">
            <ScanText size={17} /> Meja pemeriksaan
          </div>
          <h2>Periksa sebuah klaim</h2>
          <p className="muted">Pilih contoh untuk mencocokkan pernyataan dengan dokumen sintetis.</p>
          <div className="r-switch" aria-label="Jenis masukan">
            {(['text', 'url'] as const).map((m) => (
              <button
                key={m}
                aria-pressed={m === mode}
                disabled={!!job}
                onClick={() => {
                  setMode(m)
                  setError('')
                }}
              >
                {m === 'text' ? <ScanText /> : <Link2 />}
                {m === 'text' ? 'Teks klaim' : 'Alamat URL'}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              run()
            }}
          >
            <label className="field">
              {mode === 'text' ? 'Pernyataan yang diperiksa' : 'Alamat untuk simulasi'}
              {mode === 'text' ? (
                <textarea
                  value={claim}
                  onChange={(e) => setClaim(e.target.value)}
                  maxLength={1500}
                  rows={4}
                  disabled={!!job}
                />
              ) : (
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://contoh.invalid/dokumen"
                  maxLength={500}
                  disabled={!!job}
                />
              )}
            </label>
            {mode === 'url' && <p className="muted">Alamat hanya dibaca sebagai teks selama sesi.</p>}
            {error && <p role="alert">{error}</p>}
            <button className="btn primary" type="submit" disabled={!!job}>
              <FileSearch size={17} />
              {job ? 'Memeriksa…' : 'Periksa klaim'}
            </button>
          </form>
          <h3>Contoh klaim</h3>
          <div className="r-index">
            {factCases.map((c) => (
              <button
                key={c.id}
                disabled={!!job}
                aria-pressed={mode === 'text' && claim === c.claim}
                onClick={() => {
                  setMode('text')
                  setClaim(c.claim)
                  setError('')
                }}
              >
                <span>{c.title}</span>
                <ChevronRight />
              </button>
            ))}
          </div>
        </section>
        <section className="panel r-panel r-tinted" aria-live="polite">
          <div className="r-kicker">
            <Scale size={17} /> Berkas bukti · simulasi
          </div>
          {job ? (
            <>
              <h2>Pemeriksaan berlangsung</h2>
              <ol className="r-steps">
                {stages.map((s, i) => (
                  <li key={s} aria-current={i === stage ? 'step' : undefined}>
                    {i < stage ? <Check size={15} /> : <span>{i + 1}</span>}
                    {s}
                  </li>
                ))}
              </ol>
            </>
          ) : result ? (
            <>
              <h2>{match?.verdict ?? 'Belum cukup bukti'}</h2>
              <blockquote>{result.text}</blockquote>
              <p>
                {match?.reason ??
                  'Masukan ini berada di luar katalog contoh. Belum tersedia sumber untuk memeriksa pernyataan tersebut.'}
              </p>
              {match?.evidence.map((v, i) => (
                <details className="r-details" key={v.source} open={i === 0}>
                  <summary>
                    <span>
                      Relevansi {i + 1} · {v.source}
                    </span>
                  </summary>
                  <small>Dokumen fiktif · {v.date}</small>
                  <blockquote>{v.quote}</blockquote>
                  <p>{v.scope}</p>
                </details>
              ))}
              <details className="r-details">
                <summary>Batas pemeriksaan</summary>
                <p>
                  Pencocokan hanya berlaku pada contoh terprogram. Kesimpulan memerlukan dokumen tambahan dan
                  pemeriksaan manusia untuk penggunaan nyata.
                </p>
              </details>
            </>
          ) : (
            <>
              <h2>Dokumen pembanding</h2>
              <div className="r-evidence-art" aria-hidden="true">
                <Files />
                <span />
                <FileSearch />
              </div>
              <p>Jalankan pemeriksaan untuk melihat urutan bukti, kutipan sumber, dan batas kesimpulan.</p>
              <div className="r-legend">
                <BookOpenCheck /> Kutipan dokumen <ListChecks /> Perbandingan sumber
              </div>
            </>
          )}
        </section>
      </div>
      <section className="panel r-panel">
        <div className="r-kicker">
          <History size={17} /> Riwayat sesi
        </div>
        <h2>Pemeriksaan sebelumnya</h2>
        {history.length ? (
          <div className="r-index">
            {history.map((r) => (
              <button
                key={r.id}
                disabled={!!job}
                onClick={() => {
                  setActive(r.id)
                  setMode(r.mode)
                  if (r.mode === 'text') setClaim(r.text)
                  else setUrl(r.text)
                }}
              >
                <span>{r.text}</span>
                <ChevronRight />
              </button>
            ))}
          </div>
        ) : (
          <p className="muted">Hasil pertama akan muncul di sini setelah pemeriksaan selesai.</p>
        )}
      </section>
    </div>
  )
}
