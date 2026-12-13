import { useState, type FormEvent } from 'react'
import { Braces, Check, ChevronRight, FlaskConical, Layers3, Play, ScanText, SlidersHorizontal } from 'lucide-react'
import { usePreview, useMemory } from '../state'
import { analyzeText, labelChoices, labSamples, modelRegistry, modelMetrics } from './services'
import { Empty, Metric, Section, SummaryTable, Tabs } from './parts'

import Evaluation from './EvaluationPanel'
import { DistributionPlot, TokenView } from './Presentation'

const tabs = ['Playground', 'Dataset', 'Model & evaluasi', 'Eksperimen'] as const
type LabTab = (typeof tabs)[number]
interface Experiment {
  id: string
  method: string
  split: string
  revision: string
}
export default function Laboratory() {
  const { items, notify, log } = usePreview()
  const [tab, setTab] = useState<LabTab>('Playground')
  const [input, setInput] = useState(labSamples[0])
  const [result, setResult] = useState(() => analyzeText(labSamples[0], items))
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [sample, setSample] = useState(items[0]?.id ?? '')
  const [labels, setLabels] = useMemory<Record<string, string>>('op:lab-labels', {})
  const [experiments, setExperiments] = useMemory<Experiment[]>('op:experiments', [])
  const [method, setMethod] = useState<string>('TF-IDF')
  const [split, setSplit] = useState('80 / 20')
  const [compare, setCompare] = useState<string>('IndoBERT')
  const picked = items.find((item) => item.id === sample)
  const categories = Array.from(new Set(items.map((item) => item.category)))
  const run = (event: FormEvent) => {
    event.preventDefault()
    if (input.trim().length < 6) {
      setError('Masukkan sedikitnya 6 karakter untuk dianalisis.')
      return
    }
    setError('')
    setResult(analyzeText(input, items))
    setStep(1)
    notify('Hasil 12 tahap siap ditinjau.')
  }
  return (
    <div className="op-workspace v4-lab">
      <div className="op-banner">
        <div className="op-banner-icon">
          <FlaskConical />
        </div>
        <div>
          <small>Simulasi lokal</small>
          <h2>Laboratorium NLP &amp; Eksperimen</h2>
          <p>Uji prapemrosesan bahasa Indonesia dan telusuri keluaran setiap tahap pada data contoh lokal.</p>
        </div>
      </div>
      <Tabs values={tabs} value={tab} onChange={setTab} />
      {tab === 'Playground' && (
        <div className="op-lab-grid">
          <Section title="Teks masukan" kicker="01 / INPUT">
            <form onSubmit={run}>
              <label className="field">
                Contoh aspirasi
                <select value={labSamples.includes(input) ? input : ''} onChange={(e) => setInput(e.target.value)}>
                  <option value="">Teks kustom</option>
                  {labSamples.map((line, i) => (
                    <option value={line} key={line}>
                      Sampel {i + 1} · {['jalan sekolah', 'jadwal klinik', 'fasilitas taman'][i]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Teks sintetis
                <textarea maxLength={1200} value={input} onChange={(e) => setInput(e.target.value)} rows={4} />
              </label>
              {error && <p role="alert">{error}</p>}
              <div className="op-input-footer">
                <small>{input.length}/1.200</small>
                <button className="btn primary">
                  <Play size={16} />
                  Jalankan pipeline
                </button>
              </div>
            </form>
            <div className="op-technical-note">
              <Braces />
              <p>
                Simulasi preprocessing klasik menggunakan kamus kecil dan mempertahankan negasi. Tokenizer IndoBERT belum
                tersedia di playground.
              </p>
            </div>
          </Section>
          <Section title="Inspektur pipeline" kicker="02 / TAHAP">
            <ol className="op-pipeline">
              {result.map((row, i) => (
                <li key={row.label}>
                  <button aria-pressed={step === i} onClick={() => setStep(i)}>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    {row.label}
                    <ChevronRight size={14} />
                  </button>
                </li>
              ))}
            </ol>
          </Section>
          <Section title="Keluaran tahap" kicker="03 / OUTPUT">
            <div className="op-step-output">
              <span>
                <ScanText size={15} /> TAHAP {String(step + 1).padStart(2, '0')} / 12
              </span>
              <h3>{result[step].label}</h3>
              <TokenView step={step} result={result} />
            </div>
          </Section>
        </div>
      )}
      {tab === 'Dataset' && (
        <>
          <div className="op-metrics">
            <Metric name="Fixture aspirasi" value={items.length} caption="Rekaman sintetik pada sesi ini" />
            <Metric name="Kategori terwakili" value={categories.length} caption="Berdasarkan fixture aktif" />
            <Metric name="Label ditinjau" value={Object.keys(labels).length} caption="Anotasi lokal pada sesi ini" />
          </div>
          <div className="op-cols">
            <Section title="Distribusi dataset" kicker="DATASET ASP-DEMO · V1">
              <DistributionPlot
                category
                rows={categories
                  .map((c) => ({ name: c, count: items.filter((i) => i.category === c).length }))
                  .sort((a, b) => b.count - a.count)}
              />
              <h3>Kanal data</h3>
              <p>
                {Array.from(new Set(items.map((i) => i.source)))
                  .map((source) => source + ' · ' + items.filter((i) => i.source === source).length)
                  .join(' / ')}
              </p>
              <h3>Distribusi label</h3>
              <SummaryTable
                heads={['Label sentimen', 'Jumlah']}
                rows={labelChoices.map((l) => [l, items.filter((i) => (labels[i.id] ?? i.sentiment) === l).length])}
              />
            </Section>
            <Section title="Meja anotasi" kicker="TINJAU SAMPEL">
              <label className="field">
                Pilih rekaman
                <select value={sample} onChange={(e) => setSample(e.target.value)}>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.id} · {i.title}
                    </option>
                  ))}
                </select>
              </label>
              {picked && (
                <>
                  <blockquote>{picked.body}</blockquote>
                  <p>Pilih label hasil tinjauan untuk dataset eksperimen.</p>
                  <div className="op-chip-row">
                    {labelChoices.map((l) => (
                      <button
                        key={l}
                        aria-pressed={(labels[sample] ?? picked.sentiment) === l}
                        onClick={() => {
                          setLabels((old) => ({ ...old, [sample]: l }))
                          log('Label dataset simulasi diperbarui')
                          notify('Label sampel diperbarui.')
                        }}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </Section>
          </div>
        </>
      )}
      {tab === 'Model & evaluasi' && (
        <>
          <div className="op-cols">
            <Section title="Registri model" kicker="MODEL CATALOG">
              <SummaryTable heads={['Metode', 'Kelompok', 'Status']} rows={modelRegistry.map((row) => [...row])} />
            </Section>
            <Section title="Perbandingan evaluasi" kicker="METRIK & BATASAN">
              <label className="field">
                Pembanding untuk baseline
                <select value={compare} onChange={(e) => setCompare(e.target.value)}>
                  {modelRegistry.slice(2).map(([name]) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              <SummaryTable
                heads={['Metrik', 'Rule-based', compare]}
                rows={modelMetrics.map((m) => [m, 'Belum dievaluasi', 'Belum dievaluasi'])}
              />
              <p>
                Evaluasi model aktual memerlukan label rujukan, prediksi teruji, dan versi artefak yang dapat ditelusuri.
              </p>
            </Section>
          </div>
          <Evaluation />
        </>
      )}
      {tab === 'Eksperimen' && (
        <div className="op-cols">
          <Section title="Konfigurasi percobaan" kicker="DRAF LOKAL">
            <div className="op-symbol">
              <SlidersHorizontal size={24} />
            </div>
            <label className="field">
              Metode
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                {modelRegistry.map(([n]) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Rasio train / test
              <select value={split} onChange={(e) => setSplit(e.target.value)}>
                <option>80 / 20</option>
                <option>70 / 30</option>
              </select>
            </label>
            <p>Dataset ASP-DEMO v1 · seed 42. Menyimpan draf hanya mencatat konfigurasi.</p>
            <button
              className="btn primary"
              onClick={() => {
                const id = 'EXP-' + String(experiments.length + 1).padStart(3, '0')
                setExperiments((old) => [...old, { id, method, split, revision: 'v1' }])
                log('Konfigurasi eksperimen disimpan')
                notify('Draf eksperimen tersimpan.')
              }}
            >
              <Check size={16} />
              Simpan konfigurasi
            </button>
          </Section>
          <Section title="Riwayat eksperimen" kicker="SESI INI">
            {experiments.length ? (
              <SummaryTable
                heads={['ID', 'Metode', 'Split', 'Status']}
                rows={experiments.map((x) => [x.id, x.method, x.split, 'Draf'])}
              />
            ) : (
              <Empty>Belum ada konfigurasi. Simpan draf untuk membandingkan rencana eksperimen.</Empty>
            )}
            <div className="op-technical-note">
              <Layers3 />
              <p>Model, versi bobot, dan metrik belum diverifikasi. Halaman ini menggunakan data sintetis.</p>
            </div>
          </Section>
        </div>
      )}
    </div>
  )
}
