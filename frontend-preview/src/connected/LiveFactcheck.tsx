import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Cpu,
  FileSearch,
  Filter,
  Globe,
  History,
  Link2,
  MessageSquareWarning,
  RefreshCw,
  ScanText,
  Scale,
  ShieldAlert,
  ShieldCheck,
  ThumbsUp,
  Youtube,
} from 'lucide-react'
import type { Account } from './api'
import {
  FactCheckApiError,
  fetchModelInfo,
  fetchYoutubePreview,
  getFactcheckDetail,
  isYoutubeUrl,
  listFactcheckHistory,
  submitFactcheckReview,
  verifyClaimLive,
  type BackendHealthStatus,
  type FactCheckDetail,
  type FactCheckHistoryItem,
  type FactCheckVerifyResponse,
  type HoaxAssessment,
  type ModelInfoResponse,
  type YoutubePreview,
} from './factcheckApi'
import LiveEvidenceExplorer from './LiveEvidenceExplorer'
import '../research/research-v2.css'

const claimTypeLabel: Record<string, string> = {
  factual_claim: 'Klaim faktual (dapat diuji)',
  opinion: 'Opini / penilaian subjektif',
  ambiguous: 'Pertanyaan / pernyataan untuk diverifikasi',
}

const reviewStatusLabel: Record<string, string> = {
  otomatis: 'Otomatis berbasis bukti',
  menunggu_tinjauan: 'Menunggu tinjauan moderator',
  terverifikasi: 'Terverifikasi moderator',
  dikoreksi: 'Dikoreksi moderator',
}

const verdictOptions = ['Didukung', 'Bertentangan', 'Bukti Sebagian', 'Belum Cukup Bukti', 'Bukan Klaim Faktual']

function verdictToneStyle(verdict: string): { borderColor: string; background: string; badgeBg: string; badgeColor: string } {
  if (verdict === 'Didukung') {
    return { borderColor: '#0F766E', background: '#F0FDFA', badgeBg: '#CCFBF1', badgeColor: '#115E59' }
  }
  if (verdict === 'Bertentangan') {
    return { borderColor: '#B91C1C', background: '#FEF2F2', badgeBg: '#FEE2E2', badgeColor: '#991B1B' }
  }
  if (verdict === 'Bukti Sebagian') {
    return { borderColor: '#B45309', background: '#FFFBEB', badgeBg: '#FEF3C7', badgeColor: '#92400E' }
  }
  return { borderColor: '#475569', background: '#F8FAFC', badgeBg: '#E2E8F0', badgeColor: '#1E293B' }
}

function hoaxBadgeStyle(level: string): { background: string; color: string; border: string } {
  if (level === 'Tinggi') return { background: '#FEE2E2', color: '#991B1B', border: '1px solid #FCA5A5' }
  if (level === 'Sedang') return { background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D' }
  if (level === 'Rendah') return { background: '#CCFBF1', color: '#115E59', border: '1px solid #5EEAD4' }
  return { background: '#E2E8F0', color: '#334155', border: '1px solid #CBD5E1' }
}

export default function LiveFactcheck({ account }: { account: Account }) {
  const canReview = account.role === 'Moderator' || account.role === 'Administrator'

  const [claimText, setClaimText] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)

  // State pratinjau & filter NLP komentar YouTube
  const [ytPreview, setYtPreview] = useState<YoutubePreview | null>(null)
  const [ytLoading, setYtLoading] = useState(false)
  const [ytError, setYtError] = useState('')
  const [onlyComplaints, setOnlyComplaints] = useState(true)

  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null)
  const [backendStatus, setBackendStatus] = useState<BackendHealthStatus>('warming')
  const [backendMessage, setBackendMessage] = useState('')
  const [warmingNote, setWarmingNote] = useState('')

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

  const ytUrlDetected = isYoutubeUrl(sourceUrl)

  const loadBackendStatus = useCallback(async () => {
    setBackendStatus('warming')
    setBackendMessage('')
    setWarmingNote('Memeriksa ketersediaan layanan AI FactCheck…')
    try {
      const info = await fetchModelInfo({
        maxAttempts: 2,
        onWarming: () => {
          setBackendStatus('warming')
          setWarmingNote('Layanan AI FactCheck sedang dipersiapkan (cold start), mencoba menyambung ulang…')
        },
      })
      setModelInfo(info)
      setBackendStatus('ready')
      setBackendMessage('')
      setWarmingNote('')
    } catch (err) {
      setModelInfo(null)
      setWarmingNote('')
      if (err instanceof FactCheckApiError) {
        setBackendStatus(err.kind === 'timeout' ? 'timeout' : 'offline')
        setBackendMessage(err.message)
      } else {
        setBackendStatus('offline')
        setBackendMessage('Layanan AI FactCheck sedang tidak dapat dijangkau.')
      }
    }
  }, [])

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true)
    try {
      const res = await listFactcheckHistory(onlyQueue && canReview)
      setHistory(res.items)
      setMigrationPending(res.migrationPending)
    } catch {
      // Halaman tetap stabil bila riwayat belum bisa dibaca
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

  async function handleLoadYoutube(filterComplaints = onlyComplaints) {
    const cleanedUrl = sourceUrl.trim()
    if (!isYoutubeUrl(cleanedUrl)) {
      setYtError('Masukkan tautan video YouTube yang valid (youtube.com/watch?v=... atau youtu.be/...).')
      return
    }
    setYtError('')
    setYtLoading(true)
    try {
      const preview = await fetchYoutubePreview(cleanedUrl, filterComplaints, {
        onWarming: () => {
          setBackendStatus('warming')
          setWarmingNote('Server AI FactCheck sedang dipersiapkan, mohon tunggu sebentar…')
        },
      })
      setYtPreview(preview)
      setBackendStatus('ready')
      setBackendMessage('')
      setWarmingNote('')
    } catch (err) {
      setWarmingNote('')
      if (err instanceof FactCheckApiError && (err.kind === 'timeout' || err.kind === 'offline' || err.kind === 'not_configured')) {
        setBackendStatus(err.kind === 'timeout' ? 'timeout' : 'offline')
        setBackendMessage(err.message)
      }
      setYtError(err instanceof Error ? err.message : 'Gagal memuat informasi video YouTube.')
    } finally {
      setYtLoading(false)
    }
  }

  async function runVerification(overrideClaim?: string) {
    const activeClaim = (overrideClaim ?? claimText).trim()
    const activeUrl = sourceUrl.trim()

    if (!activeClaim && !activeUrl) {
      setError('Masukkan pertanyaan/klaim atau tempel tautan YouTube/berita (minimal 8 karakter).')
      return
    }
    if (activeClaim && activeClaim.length < 8 && !activeUrl) {
      setError('Masukkan pernyataan atau pertanyaan minimal 8 karakter.')
      return
    }
    if (activeUrl) {
      try {
        const parsed = new URL(activeUrl)
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error()
      } catch {
        setError('Gunakan format tautan lengkap yang diawali http:// atau https://.')
        return
      }
    }

    if (overrideClaim) setClaimText(overrideClaim)
    setError('')
    setReviewStatusMsg('')
    setSelectedDetail(null)
    setRunning(true)
    try {
      const res = await verifyClaimLive(
        {
          claimText: activeClaim || undefined,
          sourceUrl: activeUrl || undefined,
          selectedComment: overrideClaim || undefined,
        },
        {
          onWarming: () => {
            setBackendStatus('warming')
            setWarmingNote('Layanan AI FactCheck sedang bangun dari mode tidur (cold start), mencoba ulang…')
          },
        },
      )
      setLiveResult(res)
      if (res.youtube_context && !ytPreview) {
        setYtPreview(res.youtube_context)
      }
      setBackendStatus('ready')
      setBackendMessage('')
      setWarmingNote('')
      if (res.persisted) {
        void loadHistory()
      }
    } catch (err) {
      setWarmingNote('')
      if (err instanceof FactCheckApiError && (err.kind === 'timeout' || err.kind === 'offline' || err.kind === 'not_configured')) {
        setBackendStatus(err.kind === 'timeout' ? 'timeout' : 'offline')
        setBackendMessage(err.message)
      }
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
        text: selectedDetail.input_text,
        sourceUrl: selectedDetail.source_url,
        verdict: selectedDetail.verdict,
        directAnswer: selectedDetail.verdict_reason,
        reason: selectedDetail.verdict_reason,
        limitations: selectedDetail.limitations,
        hoaxAssessment: selectedDetail.nlp_signals?.hoax_assessment as HoaxAssessment | undefined,
        nlp: selectedDetail.nlp_signals,
        evidences: selectedDetail.evidences,
        reviewStatus: selectedDetail.review_status,
        reviewNote: selectedDetail.review_note,
        stages: null,
        persistenceNote: null,
      }
    : liveResult
      ? {
          id: liveResult.id,
          persisted: liveResult.persisted,
          text: liveResult.redacted_input,
          sourceUrl: liveResult.source_url,
          verdict: liveResult.verdict,
          directAnswer: liveResult.direct_answer,
          reason: liveResult.verdict_reason,
          limitations: liveResult.limitations,
          hoaxAssessment: liveResult.hoax_assessment,
          nlp: liveResult.nlp_signals,
          evidences: liveResult.evidences,
          reviewStatus: liveResult.needs_human_review ? 'menunggu_tinjauan' : 'otomatis',
          reviewNote: null,
          stages: liveResult.stages,
          persistenceNote: liveResult.persistence_note,
        }
      : null

  const tone = activeView ? verdictToneStyle(activeView.verdict) : null

  return (
    <div className="research research-stack v4-factcheck">
      <section className="panel r-panel" aria-label="Status mesin verifikasi">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <div className="r-kicker">
              <Cpu size={16} /> Pendeteksi Hoaks & Cek Fakta Hybrid · Bukti Terbuka + NLP Indonesia
            </div>
            {running || ytLoading ? (
              <p role="status" className="muted" style={{ margin: 0 }}>
                <RefreshCw size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                {warmingNote || 'Sedang memproses permintaan verifikasi & penelusuran bukti…'}
              </p>
            ) : modelInfo && backendStatus === 'ready' ? (
              <p className="muted" style={{ margin: 0 }}>
                <Globe size={13} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
                Sumber aktif: <strong>Wikipedia ID</strong> · <strong>Berita Media Indonesia</strong>
                {modelInfo.connectors.supabase_corpus ? ' · Korpus Supabase' : ''}
                {modelInfo.connectors.google_factcheck_api ? ' · Google Fact Check' : ''}
                {modelInfo.connectors.youtube_api ? ' · YouTube Komentar API' : ' · YouTube oEmbed'}
                {modelInfo.connectors.gemini_verifier ? ' · Gemini Search Grounding' : ''}
                {' · '}Model NLP: <strong>{modelInfo.models.claim_type.method}</strong> (<code>{modelInfo.model_version}</code>)
              </p>
            ) : backendStatus === 'warming' ? (
              <p role="status" className="muted" style={{ margin: 0 }}>
                <RefreshCw size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                {warmingNote || 'Layanan AI FactCheck sedang dipersiapkan…'}
              </p>
            ) : backendStatus === 'timeout' ? (
              <p role="status" className="muted" style={{ margin: 0 }}>
                <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                {backendMessage || 'Layanan AI FactCheck mengalami timeout saat bersiap (cold start).'} Riwayat tersimpan tetap dapat dibaca.
              </p>
            ) : (
              <p role="status" className="muted" style={{ margin: 0 }}>
                <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                {backendMessage || 'Layanan AI FactCheck sedang tidak tersedia.'} Riwayat tersimpan tetap dapat dibaca.
              </p>
            )}
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => {
              void loadBackendStatus()
              void loadHistory()
            }}
          >
            <RefreshCw size={15} /> Segarkan status
          </button>
        </div>
      </section>

      <div className="v4-fact-workbench">
        <section className="panel r-panel v4-claim-input">
          <div className="r-kicker">
            <ScanText size={17} /> Meja pemeriksaan
          </div>
          <h2>Periksa klaim, tautan berita, atau video YouTube</h2>
          <p className="muted">
            Anda bisa mengetik pertanyaan/klaim saja, menempel tautan YouTube/berita saja, atau <strong>mengisi keduanya sekaligus</strong>.
            Tidak perlu data manual di database—bukti dicari otomatis dari sumber terbuka.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void runVerification()
            }}
          >
            <label className="field">
              Pertanyaan atau klaim yang ingin diperiksa
              <textarea
                value={claimText}
                onChange={(e) => setClaimText(e.target.value)}
                placeholder="Contoh: Apakah Amran menjadi Wakil Presiden Indonesia? atau klik salah satu komentar keluhan warga dari video YouTube di bawah."
                maxLength={1500}
                rows={3}
                disabled={running}
              />
            </label>

            <label className="field">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {ytUrlDetected ? <Youtube size={15} /> : <Link2 size={15} />}
                Tautan video YouTube atau artikel berita (opsional)
              </span>
              <input
                value={sourceUrl}
                onChange={(e) => {
                  setSourceUrl(e.target.value)
                  setYtError('')
                }}
                placeholder="https://www.youtube.com/watch?v=... atau https://media.id/artikel"
                maxLength={1000}
                disabled={running || ytLoading}
              />
            </label>

            {ytUrlDetected && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                <button
                  type="button"
                  className="btn"
                  disabled={ytLoading || running}
                  onClick={() => void handleLoadYoutube(onlyComplaints)}
                >
                  <Filter size={15} />
                  {ytLoading ? 'Menyaring komentar warga…' : 'Muat video & saring keluhan warga'}
                </button>
                <small className="muted">NLP menyaring khusus keluhan warga (membuang sapaan/spam).</small>
              </div>
            )}

            {ytError && <p role="alert">{ytError}</p>}
            {error && <p role="alert">{error}</p>}

            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button className="btn primary" type="submit" disabled={running}>
                <FileSearch size={17} />
                {running ? 'Memeriksa bukti…' : 'Periksa klaim'}
              </button>
              {(claimText || sourceUrl || ytPreview) && (
                <button
                  type="button"
                  className="btn"
                  disabled={running}
                  onClick={() => {
                    setClaimText('')
                    setSourceUrl('')
                    setYtPreview(null)
                    setError('')
                    setYtError('')
                  }}
                >
                  Bersihkan
                </button>
              )}
            </div>
          </form>

          {activeView?.nlp && (
            <section className="r-claim-reading" aria-label="Sinyal model NLP">
              <div className="r-kicker">
                <ScanText size={16} />
                Analisis NLP terlatih
              </div>
              <p style={{ margin: '6px 0' }}>
                <strong>Jenis pernyataan:</strong> {claimTypeLabel[activeView.nlp.claim_type] ?? activeView.nlp.claim_type} (
                {Math.round(activeView.nlp.claim_confidence * 100)}%)
              </p>
              <p style={{ margin: '6px 0' }}>
                <strong>Pola bahasa sensasional / clickbait:</strong>{' '}
                {activeView.nlp.hoax_risk_label === 'misinfo_pattern' ? 'Terindikasi pola pesan berantai' : 'Gaya bahasa netral'} (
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
                {activeView.nlp.model_note || 'Skor gaya bahasa bukan pengganti bukti faktual.'}
              </small>
            </section>
          )}
        </section>

        <aside className="panel r-panel v4-claim-index" aria-label="Komentar keluhan warga YouTube dan cakupan sumber">
          {ytPreview ? (
            <div style={{ display: 'grid', gap: 10 }}>
              <div className="r-kicker">
                <Youtube size={16} /> Saringan NLP Komentar YouTube
              </div>
              <div>
                <strong style={{ display: 'block', lineHeight: 1.35 }}>{ytPreview.title}</strong>
                <small className="muted">
                  {ytPreview.channel}
                  {ytPreview.used_api_key
                    ? ` · NLP menyaring ${ytPreview.filtered_complaint_count} keluhan warga dari ${ytPreview.total_scanned_comments} komentar`
                    : ' · Pratinjau oEmbed publik'}
                </small>
              </div>

              {ytPreview.used_api_key && (
                <div className="r-switch" aria-label="Filter komentar YouTube">
                  <button
                    type="button"
                    aria-pressed={onlyComplaints}
                    disabled={ytLoading}
                    onClick={() => {
                      setOnlyComplaints(true)
                      void handleLoadYoutube(true)
                    }}
                  >
                    Keluhan warga saja
                  </button>
                  <button
                    type="button"
                    aria-pressed={!onlyComplaints}
                    disabled={ytLoading}
                    onClick={() => {
                      setOnlyComplaints(false)
                      void handleLoadYoutube(false)
                    }}
                  >
                    Semua komentar
                  </button>
                </div>
              )}

              {ytPreview.comments_note && <p className="muted" style={{ margin: 0 }}>{ytPreview.comments_note}</p>}

              {ytPreview.comments.length > 0 && (
                <div style={{ display: 'grid', gap: 8, maxHeight: 360, overflowY: 'auto', paddingRight: 2 }}>
                  {ytPreview.comments.map((c) => (
                    <article
                      key={c.comment_id}
                      style={{
                        border: '1px solid var(--border, #dbe3ea)',
                        borderRadius: 8,
                        padding: 10,
                        background: 'var(--surface, #fff)',
                        display: 'grid',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <small style={{ fontWeight: 600 }}>
                          <MessageSquareWarning size={13} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                          {c.author_masked}
                          {c.topic_hint ? ` · ${c.topic_hint}` : ''}
                        </small>
                        <small className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {c.is_complaint ? `Keluhan ${Math.round(c.complaint_score * 100)}%` : 'Non-keluhan'}
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                            <ThumbsUp size={11} /> {c.like_count}
                          </span>
                        </small>
                      </div>
                      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.45 }}>{c.text}</p>
                      <div>
                        <button
                          type="button"
                          className="btn"
                          style={{ fontSize: 12.5, padding: '5px 10px' }}
                          disabled={running}
                          onClick={() => void runVerification(c.text)}
                        >
                          <FileSearch size={13} /> Cek fakta komentar ini
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <h3>Cara kerja & sumber bukti</h3>
              <ul className="muted" style={{ paddingLeft: 18, margin: '8px 0 0', display: 'grid', gap: 6 }}>
                <li>
                  <strong>Bukti terbuka otomatis:</strong> Wikipedia Indonesia dan berita media massa Indonesia (Google News RSS)
                  bekerja langsung tanpa perlu isi data manual.
                </li>
                <li>
                  <strong>Saring komentar YouTube:</strong> Tempel tautan video YouTube lalu klik{' '}
                  <em>Muat video & saring keluhan warga</em> agar model NLP hanya menampilkan laporan/keluhan warga.
                </li>
                <li>
                  <strong>Korpus lokal Supabase:</strong> Program Pemerintah, Jurnal Informasi, dan Aspirasi Publik disetujui ikut
                  dicocokkan sebagai bukti daerah.
                </li>
              </ul>
            </>
          )}
        </aside>

        <section className="panel r-panel r-casefile" aria-live="polite">
          <div className="r-kicker">
            <Scale size={17} /> Hasil verifikasi & bukti nyata
          </div>

          {running ? (
            <>
              <h2>Sedang memeriksa bukti nyata…</h2>
              <p className="muted">
                Menjalankan redaksi PII, model NLP bahasa Indonesia, pencarian Wikipedia Indonesia, berita media terkini, dan korpus
                Supabase…
              </p>
            </>
          ) : activeView && tone ? (
            <>
              <div
                style={{
                  borderLeft: `4px solid ${tone.borderColor}`,
                  background: tone.background,
                  borderRadius: 8,
                  padding: '14px 16px',
                  display: 'grid',
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, color: tone.badgeColor }}>{activeView.verdict}</h2>
                    {activeView.hoaxAssessment && (
                      <span
                        style={{
                          ...hoaxBadgeStyle(activeView.hoaxAssessment.level),
                          borderRadius: 999,
                          padding: '3px 10px',
                          fontSize: 12.5,
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <ShieldAlert size={13} />
                        Risiko Hoaks: {activeView.hoaxAssessment.level}
                      </span>
                    )}
                  </div>
                  <span className="pill">{reviewStatusLabel[activeView.reviewStatus] ?? activeView.reviewStatus}</span>
                </div>

                <p style={{ margin: 0, fontWeight: 600, fontSize: 15.5, lineHeight: 1.5, color: '#0f172a' }}>
                  {activeView.directAnswer}
                </p>

                {activeView.hoaxAssessment && (
                  <small style={{ color: '#334155' }}>
                    <strong>{activeView.hoaxAssessment.label}:</strong> {activeView.hoaxAssessment.explanation}
                  </small>
                )}
              </div>

              <blockquote>{activeView.text}</blockquote>
              {activeView.reason !== activeView.directAnswer && <p>{activeView.reason}</p>}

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
                  <summary>Jejak tahapan pemeriksaan</summary>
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
              <h2>Siap memverifikasi klaim & mendeteksi hoaks</h2>
              <p className="muted">
                Masukkan klaim atau pertanyaan di sebelah kiri—opsional sertakan tautan video YouTube atau artikel berita. Sistem
                akan langsung mencocokkannya dengan <strong>Wikipedia Indonesia</strong>, <strong>Berita Media Indonesia</strong>,
                serta <strong>Korpus Supabase</strong>, lalu memberikan jawaban ringkas beserta tingkat risiko hoaks.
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
