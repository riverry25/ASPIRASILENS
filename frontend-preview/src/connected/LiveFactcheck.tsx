import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Cpu,
  FileSearch,
  History,
  Link2,
  RefreshCw,
  ScanText,
  Scale,
  ShieldCheck,
  Youtube,
} from 'lucide-react'
import type { Account } from './api'
import {
  fetchModelInfo,
  getFactcheckDetail,
  listFactcheckHistory,
  submitFactcheckReview,
  verifyClaimLive,
  type FactCheckDetail,
  type FactCheckHistoryItem,
  type FactCheckMode,
  type FactCheckVerifyResponse,
  type ModelInfoResponse,
} from './factcheckApi'
import LiveEvidenceExplorer from './LiveEvidenceExplorer'
import '../research/research-v2.css'

const claimTypeLabel: Record<string, string> = {
  factual_claim: 'Klaim faktual (dapat diuji)',
  opinion: 'Opini / penilaian subjektif',
  ambiguous: 'Pertanyaan / pernyataan ambigu',
}

const reviewStatusLabel: Record<string, string> = {
  otomatis: 'Otomatis berbasis bukti',
  menunggu_tinjauan: 'Menunggu tinjauan moderator',
  terverifikasi: 'Terverifikasi moderator',
  dikoreksi: 'Dikoreksi moderator',
}

const verdictOptions = ['Didukung', 'Bertentangan', 'Bukti Sebagian', 'Belum Cukup Bukti', 'Bukan Klaim Faktual']

export default function LiveFactcheck({ account }: { account: Account }) {
  const canReview = account.role === 'Moderator' || account.role === 'Administrator'

  const [mode, setMode] = useState<FactCheckMode>('text')
  const [inputValue, setInputValue] = useState('')
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)

  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null)
  const [backendOffline, setBackendOffline] = useState(false)

  const [liveResult, setLiveResult] = useState<FactCheckVerifyResponse | null>(null)
  const [selectedDetail, setSelectedDetail] = useState<FactCheckDetail | null>(null)

  const [history, setHistory] = useState<FactCheckHistoryItem[]>([])
  const [onlyQueue, setOnlyQueue] = useState(false)
  const [migrationPending, setMigrationPending] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)

  const [reviewNote, setReviewNote] = useState('')
  const [reviewVerdict, setReviewVerdict] = useState('Belum Cukup Bukti')
  const [reviewStatusMsg, setReviewStatusMsg] = useState('')
  const [reviewBusy, setReviewBusy] = useState(false)

  const loadBackendStatus = useCallback(async () => {
    try {
      const info = await fetchModelInfo()
      setModelInfo(info)
      setBackendOffline(false)
    } catch {
      setModelInfo(null)
      setBackendOffline(true)
    }
  }, [])

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true)
    try {
      const res = await listFactcheckHistory(onlyQueue && canReview)
      setHistory(res.items)
      setMigrationPending(res.migrationPending)
    } catch {
      // Jangan jatuhkan halaman jika daftar riwayat sementara gagal dimuat
    } finally {
      setHistoryLoading(false)
    }
  }, [onlyQueue, canReview])

  useEffect(() => {
    void loadBackendStatus()
  }, [loadBackendStatus])

  useEffect(() => {
    void loadHistory()
  }, [loadHistory])

  async function runVerification() {
    const cleaned = inputValue.trim()
    if (cleaned.length < 8) {
      setError('Masukkan minimal 8 karakter untuk memulai pemeriksaan.')
      return
    }
    if (mode === 'url' || mode === 'youtube') {
      try {
        const parsed = new URL(cleaned)
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error()
      } catch {
        setError('Gunakan format URL lengkap yang diawali http:// atau https://.')
        return
      }
    }

    setError('')
    setReviewStatusMsg('')
    setSelectedDetail(null)
    setRunning(true)
    try {
      const res = await verifyClaimLive(mode, cleaned)
      setLiveResult(res)
      setBackendOffline(false)
      if (res.persisted) {
        void loadHistory()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pemeriksaan gagal dijalankan.')
    } finally {
      setRunning(false)
    }
  }

  async function openHistoryItem(id: string) {
    setError('')
    setReviewStatusMsg('')
    try {
      const detail = await getFactcheckDetail(id)
      if (detail) {
        setSelectedDetail(detail)
        setLiveResult(null)
        setReviewVerdict(detail.verdict)
      }
    } catch {
      setError('Gagal membuka rincian pemeriksaan tersimpan.')
    }
  }

  async function handleReview(status: 'terverifikasi' | 'dikoreksi') {
    const activeId = selectedDetail?.id ?? (liveResult?.persisted ? liveResult.id : null)
    if (!activeId) return
    if (reviewNote.trim().length < 8) {
      setReviewStatusMsg('Catatan tinjauan harus minimal 8 karakter.')
      return
    }
    setReviewBusy(true)
    setReviewStatusMsg('')
    try {
      await submitFactcheckReview(activeId, status, reviewNote.trim(), status === 'dikoreksi' ? reviewVerdict : undefined)
      setReviewNote('')
      setReviewStatusMsg(status === 'terverifikasi' ? 'Hasil pemeriksaan ditandai terverifikasi.' : 'Putusan diperbarui oleh moderator.')
      const updated = await getFactcheckDetail(activeId)
      if (updated) {
        setSelectedDetail(updated)
        setLiveResult(null)
      }
      void loadHistory()
    } catch {
      setReviewStatusMsg('Gagal menyimpan tinjauan. Pastikan Anda masuk sebagai Moderator atau Administrator.')
    } finally {
      setReviewBusy(false)
    }
  }

  const activeView = selectedDetail
    ? {
        id: selectedDetail.id,
        persisted: true,
        inputMode: selectedDetail.input_mode,
        text: selectedDetail.input_text,
        sourceUrl: selectedDetail.source_url,
        claimType: selectedDetail.claim_type,
        verdict: selectedDetail.verdict,
        reason: selectedDetail.verdict_reason,
        limitations: selectedDetail.limitations,
        nlp: selectedDetail.nlp_signals,
        evidences: selectedDetail.evidences,
        reviewStatus: selectedDetail.review_status,
        reviewNote: selectedDetail.review_note,
        stages: null,
        persistenceNote: null,
        verifierMode: null,
      }
    : liveResult
      ? {
          id: liveResult.id,
          persisted: liveResult.persisted,
          inputMode: liveResult.input_mode,
          text: liveResult.redacted_input,
          sourceUrl: liveResult.source_url,
          claimType: liveResult.claim_type,
          verdict: liveResult.verdict,
          reason: liveResult.verdict_reason,
          limitations: liveResult.limitations,
          nlp: liveResult.nlp_signals,
          evidences: liveResult.evidences,
          reviewStatus: liveResult.needs_human_review ? 'menunggu_tinjauan' : 'otomatis',
          reviewNote: null,
          stages: liveResult.stages,
          persistenceNote: liveResult.persistence_note,
          verifierMode: liveResult.verifier_mode,
        }
      : null

  return (
    <div className="research research-stack v4-factcheck">
      <section className="panel r-panel" aria-label="Status mesin verifikasi">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div className="r-kicker">
              <Cpu size={16} /> Mesin Verifikasi Hybrid · NLP + Bukti Nyata
            </div>
            {modelInfo ? (
              <p className="muted" style={{ margin: 0 }}>
                Model aktif: <strong>{modelInfo.models.claim_type.method}</strong> (<code>{modelInfo.model_version}</code> ·
                Holdout Macro F1 klaim {Math.round(modelInfo.models.claim_type.metrics.holdout.macro_f1 * 100)}%, pola misinformasi{' '}
                {Math.round(modelInfo.models.hoax_risk.metrics.holdout.macro_f1 * 100)}%) · Korpus Supabase:{' '}
                <strong>{modelInfo.connectors.supabase_corpus ? 'Terhubung' : 'Belum dikonfigurasi'}</strong>
                {modelInfo.connectors.google_factcheck_api ? ' · Google Fact Check: Aktif' : ''}
                {modelInfo.connectors.youtube_api ? ' · YouTube API: Aktif' : ''}
                {modelInfo.connectors.gemini_verifier ? ' · Grounded LLM: Aktif' : ' · Verifier: Deterministik Lokal'}
              </p>
            ) : backendOffline ? (
              <p role="status" className="muted" style={{ margin: 0 }}>
                <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                Backend Python AI FactCheck belum terdeteksi di <code>127.0.0.1:8000</code>. Jalankan{' '}
                <code>uvicorn app.main:app --host 127.0.0.1 --port 8000</code> di folder <code>ai-factcheck-service</code> untuk
                menjalankan pemeriksaan baru. Riwayat tersimpan tetap dapat dibaca.
              </p>
            ) : (
              <p className="muted" style={{ margin: 0 }}>
                Memeriksa status layanan AI FactCheck…
              </p>
            )}
          </div>
          <button type="button" className="btn" onClick={() => { void loadBackendStatus(); void loadHistory() }}>
            <RefreshCw size={15} /> Segarkan status
          </button>
        </div>
      </section>

      <div className="v4-fact-workbench">
        <section className="panel r-panel v4-claim-input">
          <div className="r-kicker">
            <ScanText size={17} /> Meja pemeriksaan nyata
          </div>
          <h2>Periksa klaim, tautan, atau video YouTube</h2>
          <p className="muted">
            Sistem menyamarkan PII, menganalisis jenis klaim dengan model NLP terlatih, lalu mencocokkannya dengan data program,
            artikel publik, tanggapan instansi, dan rujukan cek fakta.
          </p>

          <div className="r-switch" aria-label="Jenis masukan verifikasi">
            {(
              [
                ['text', 'Teks klaim', ScanText],
                ['url', 'Alamat URL', Link2],
                ['youtube', 'Video YouTube', Youtube],
              ] as const
            ).map(([m, label, Icon]) => (
              <button
                key={m}
                type="button"
                aria-pressed={m === mode}
                disabled={running}
                onClick={() => {
                  setMode(m)
                  setError('')
                }}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void runVerification()
            }}
          >
            <label className="field">
              {mode === 'text'
                ? 'Pernyataan atau klaim yang ingin diperiksa'
                : mode === 'url'
                  ? 'URL artikel atau dokumen web publik'
                  : 'URL video YouTube yang klaimnya ingin diperiksa'}
              {mode === 'text' ? (
                <textarea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Contoh: Program perbaikan jalur pejalan kaki sudah menyelesaikan seluruh target semester ini."
                  maxLength={1500}
                  rows={4}
                  disabled={running}
                />
              ) : (
                <input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={mode === 'youtube' ? 'https://www.youtube.com/watch?v=...' : 'https://sumber-publik.go.id/artikel'}
                  maxLength={1000}
                  disabled={running}
                />
              )}
            </label>

            {mode === 'url' && (
              <p className="muted">
                Hanya alamat publik HTTP(S) yang diambil secara aman; alamat jaringan lokal/privat otomatis diblokir (anti-SSRF).
              </p>
            )}
            {mode === 'youtube' && (
              <p className="muted">
                Judul & deskripsi video dibaca melalui YouTube Data API v3 sebagai teks klaim yang diuji, bukan sebagai sumber kebenaran.
              </p>
            )}
            {error && <p role="alert">{error}</p>}

            <button className="btn primary" type="submit" disabled={running}>
              <FileSearch size={17} />
              {running ? 'Memeriksa bukti…' : 'Periksa klaim'}
            </button>
          </form>

          {activeView?.nlp && (
            <section className="r-claim-reading" aria-label="Sinyal model NLP">
              <div className="r-kicker">
                <ScanText size={16} />
                Analisis NLP terlatih
              </div>
              <p style={{ margin: '6px 0' }}>
                <strong>Jenis:</strong> {claimTypeLabel[activeView.nlp.claim_type] ?? activeView.nlp.claim_type} (
                {Math.round(activeView.nlp.claim_confidence * 100)}%)
              </p>
              <p style={{ margin: '6px 0' }}>
                <strong>Pola bahasa sensasional / misinformasi:</strong>{' '}
                {activeView.nlp.hoax_risk_label === 'misinfo_pattern' ? 'Terindikasi pola clickbait/berantai' : 'Gaya bahasa netral'} (
                {Math.round(activeView.nlp.hoax_risk_score * 100)}%)
              </p>
              {activeView.nlp.segments && activeView.nlp.segments.length > 0 && (
                <p>
                  {activeView.nlp.segments.map((seg, i) => (
                    <span key={`${seg}-${i}`}>
                      {i > 0 ? ' ' : ''}
                      <mark>{seg}</mark>
                    </span>
                  ))}
                </p>
              )}
              <small>
                Model: {activeView.nlp.method} ({activeView.nlp.model_version}) ·{' '}
                {activeView.nlp.model_note || 'Skor pola bahasa bukan pengganti bukti faktual.'}
              </small>
            </section>
          )}
        </section>

        <aside className="panel r-panel v4-claim-index" aria-label="Sumber verifikasi aktif">
          <h3>Cakupan sumber aktif</h3>
          <ul className="muted" style={{ paddingLeft: 18, margin: '8px 0 0', display: 'grid', gap: 6 }}>
            <li>
              <strong>Korpus internal Supabase:</strong> Register Program, Jurnal Informasi Publik, dan Aspirasi Publik disetujui.
            </li>
            <li>
              <strong>Model NLP lokal:</strong> {modelInfo ? `${modelInfo.models.claim_type.method} (${modelInfo.model_version})` : 'Menunggu layanan backend lokal'}.
            </li>
            <li>
              <strong>Sumber eksternal opsional:</strong> Google Fact Check Tools API & YouTube Data API v3 (bila kunci env diaktifkan).
            </li>
          </ul>
        </aside>

        <section className="panel r-panel r-casefile" aria-live="polite">
          <div className="r-kicker">
            <Scale size={17} /> Berkas bukti & putusan
          </div>

          {running ? (
            <>
              <h2>Pemeriksaan sedang berjalan</h2>
              <p className="muted">
                Menjalankan penyaringan PII, inferensi model NLP lokal, pencarian korpus bukti Supabase, dan verifikasi kutipan…
              </p>
            </>
          ) : activeView ? (
            <>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <h2 style={{ margin: 0 }}>{activeView.verdict}</h2>
                <span className="pill">{reviewStatusLabel[activeView.reviewStatus] ?? activeView.reviewStatus}</span>
              </div>

              <blockquote>{activeView.text}</blockquote>
              <p>{activeView.reason}</p>

              {activeView.reviewNote && (
                <p className="notice">
                  <strong>Catatan moderator:</strong> {activeView.reviewNote}
                </p>
              )}

              {activeView.persistenceNote && (
                <p className="muted">
                  <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                  {activeView.persistenceNote}
                </p>
              )}

              {activeView.stages && activeView.stages.length > 0 && (
                <details className="r-details">
                  <summary>Jejak 5 tahap pemeriksaan</summary>
                  <ol className="r-steps">
                    {activeView.stages.map((st, idx) => (
                      <li key={`${st.name}-${idx}`}>
                        <Check size={15} />
                        <span>
                          <strong>{st.name}:</strong> {st.detail}
                        </span>
                      </li>
                    ))}
                  </ol>
                </details>
              )}

              <LiveEvidenceExplorer key={activeView.id} evidences={activeView.evidences} />

              <details className="r-details" open>
                <summary>Batas pemeriksaan & transparansi</summary>
                <p>{activeView.limitations}</p>
              </details>

              {canReview && activeView.persisted && (
                <section className="panel" style={{ marginTop: 16 }} aria-label="Panel tinjauan moderator">
                  <div className="r-kicker">
                    <ShieldCheck size={16} /> Tinjauan Moderator / Administrator
                  </div>
                  <label className="field">
                    Putusan jika dikoreksi
                    <select value={reviewVerdict} onChange={(e) => setReviewVerdict(e.target.value)} disabled={reviewBusy}>
                      {verdictOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Alasan tinjauan (8–1500 karakter)
                    <textarea
                      rows={2}
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="Tuliskan dasar dokumen atau koreksi konteks untuk hasil pemeriksaan ini."
                      disabled={reviewBusy}
                    />
                  </label>
                  {reviewStatusMsg && <p role="status">{reviewStatusMsg}</p>}
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn primary"
                      disabled={reviewBusy}
                      onClick={() => void handleReview('terverifikasi')}
                    >
                      Tandai terverifikasi
                    </button>
                    <button type="button" className="btn" disabled={reviewBusy} onClick={() => void handleReview('dikoreksi')}>
                      Simpan koreksi putusan
                    </button>
                  </div>
                </section>
              )}
            </>
          ) : (
            <>
              <h2>Siap memverifikasi klaim nyata</h2>
              <p className="muted">
                Ketik klaim faktual, tempel tautan artikel berita publik, atau masukkan tautan video YouTube di sebelah kiri.
                Sistem akan mengembalikan <strong>Belum Cukup Bukti</strong> jika belum ada rujukan yang memadai, dan{' '}
                <strong>Bukan Klaim Faktual</strong> untuk opini subjektif.
              </p>
            </>
          )}
        </section>
      </div>

      <section className="panel r-panel" aria-label="Riwayat pemeriksaan tersimpan">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div className="r-kicker">
              <History size={17} /> Riwayat database Supabase
            </div>
            <h2 style={{ marginBottom: 4 }}>Pemeriksaan sebelumnya</h2>
          </div>
          {canReview && (
            <div className="r-switch" aria-label="Filter riwayat pemeriksaan">
              <button type="button" aria-pressed={!onlyQueue} onClick={() => setOnlyQueue(false)}>
                Semua riwayat
              </button>
              <button type="button" aria-pressed={onlyQueue} onClick={() => setOnlyQueue(true)}>
                Antrean tinjauan
              </button>
            </div>
          )}
        </div>

        {migrationPending ? (
          <p className="muted">
            Riwayat persisten akan aktif setelah skrip <code>frontend-preview/supabase/002_factcheck.sql</code> dijalankan sekali di
            SQL Editor Supabase Anda.
          </p>
        ) : historyLoading ? (
          <p role="status" className="muted">
            Memuat riwayat pemeriksaan…
          </p>
        ) : history.length > 0 ? (
          <div className="r-index">
            {history.map((item) => (
              <button key={item.id} type="button" onClick={() => void openHistoryItem(item.id)}>
                <span>
                  <strong>{item.verdict}</strong> · {item.input_text.slice(0, 120)}
                  {item.input_text.length > 120 ? '…' : ''} ({item.evidence_count} bukti ·{' '}
                  {reviewStatusLabel[item.review_status] ?? item.review_status})
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        ) : (
          <p className="muted">Belum ada pemeriksaan tersimpan di database. Hasil pemeriksaan pertama Anda akan tercatat di sini.</p>
        )}
      </section>
    </div>
  )
}
