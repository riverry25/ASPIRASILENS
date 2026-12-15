import { database, rpc } from './api'

export type FactCheckMode = 'text' | 'url' | 'youtube'
export type EvidenceRelation = 'Pendukung' | 'Bertentangan' | 'Sebagian' | 'Tidak memadai'

export type HoaxAssessment = {
  level: 'Rendah' | 'Sedang' | 'Tinggi' | 'Tidak Dinilai' | string
  label: string
  explanation: string
}

export type YoutubeComment = {
  comment_id: string
  author_masked: string
  text: string
  published_at?: string | null
  like_count: number
  is_complaint: boolean
  complaint_score: number
  topic_hint?: string | null
}

export type YoutubePreview = {
  video_id: string
  canonical_url: string
  title: string
  channel: string
  published_at?: string | null
  description_excerpt: string
  total_scanned_comments: number
  filtered_complaint_count: number
  comments: YoutubeComment[]
  comments_note?: string | null
  used_api_key: boolean
}

export type FactCheckEvidence = {
  id?: number
  source_kind: string
  source_ref_id?: string | null
  title: string
  publisher: string
  url?: string | null
  published_at?: string | null
  retrieved_at?: string | null
  excerpt: string
  relation: EvidenceRelation
  relevance_score: number
  scope_note: string
  external_rating?: string | null
}

export type NlpSignals = {
  claim_type: 'factual_claim' | 'opinion' | 'ambiguous' | string
  claim_confidence: number
  hoax_risk_label: 'misinfo_pattern' | 'neutral_claim' | string
  hoax_risk_score: number
  model_id: string
  method: string
  model_version: string
  preprocess_version: string
  dataset_version: string
  redacted_text?: string
  redacted_entities?: string[]
  segments?: string[]
  model_note?: string
  hoax_assessment?: HoaxAssessment
}

export type StageTrace = {
  name: string
  status: 'done' | 'skipped' | 'warning'
  detail: string
}

export type ExtractedSource = {
  source_mode: string
  canonical_url: string
  title: string
  publisher: string
  published_at?: string | null
  text: string
}

export type FactCheckVerifyResponse = {
  id: string
  persisted: boolean
  persistence_note?: string | null
  input_mode: FactCheckMode
  redacted_input: string
  source_url?: string | null
  extracted_source?: ExtractedSource | null
  youtube_context?: YoutubePreview | null
  claim_type: string
  verdict: string
  direct_answer: string
  verdict_reason: string
  limitations: string
  hoax_assessment: HoaxAssessment
  needs_human_review: boolean
  verifier_mode: string
  nlp_signals: NlpSignals
  evidences: FactCheckEvidence[]
  stages: StageTrace[]
}

export type FactCheckHistoryItem = {
  id: string
  input_mode: FactCheckMode
  input_text: string
  source_url?: string | null
  claim_type: string
  verdict: string
  review_status: 'otomatis' | 'menunggu_tinjauan' | 'terverifikasi' | 'dikoreksi' | string
  evidence_count: number
  created_at: string
}

export type FactCheckDetail = {
  id: string
  input_mode: FactCheckMode
  input_text: string
  source_url?: string | null
  claim_type: string
  verdict: string
  verdict_reason: string
  limitations: string
  nlp_signals: NlpSignals
  review_status: string
  review_note?: string | null
  reviewed_at?: string | null
  created_at: string
  evidences: FactCheckEvidence[]
}

export type ModelInfoResponse = {
  model_version: string
  preprocess_version: string
  dataset_version: string
  sample_count: number
  complaints_sample_count?: number
  limitations: string
  models: {
    claim_type: {
      model_id: string
      method: string
      metrics: { holdout: { accuracy: number; macro_f1: number } }
    }
    hoax_risk: {
      model_id: string
      method: string
      metrics: { holdout: { accuracy: number; macro_f1: number } }
    }
    comment_intent?: {
      model_id: string
      method: string
      metrics: { holdout: { accuracy: number; macro_f1: number } }
    }
  }
  connectors: {
    wikipedia_id?: boolean
    google_news_id?: boolean
    supabase_corpus: boolean
    google_factcheck_api: boolean
    youtube_api: boolean
    gemini_verifier: boolean
  }
}

export function isYoutubeUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim())
    const h = u.hostname.toLowerCase()
    return h === 'youtu.be' || h === 'www.youtu.be' || h.endsWith('youtube.com')
  } catch {
    return false
  }
}

export type BackendHealthStatus = 'warming' | 'ready' | 'offline' | 'timeout'

export type FactCheckErrorKind = 'timeout' | 'offline' | 'not_configured' | 'http'

export class FactCheckApiError extends Error {
  readonly kind: FactCheckErrorKind
  readonly status?: number

  constructor(message: string, kind: FactCheckErrorKind, status?: number) {
    super(message)
    this.name = 'FactCheckApiError'
    this.kind = kind
    this.status = status
  }
}

const HEALTH_TIMEOUT_MS = 22_000
const ACTION_TIMEOUT_MS = 60_000
const COLD_START_RETRY_DELAY_MS = 2_500

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function isTransientColdStartStatus(status: number, body: unknown): boolean {
  if (body && typeof body === 'object' && 'code' in body && (body as { code?: unknown }).code === 'BACKEND_NOT_CONFIGURED') {
    return false
  }
  return status === 502 || status === 503 || status === 504
}

function offlineHint(): string {
  if (import.meta.env.DEV) {
    return 'Backend Python AI FactCheck belum terdeteksi di 127.0.0.1:8000. Jalankan `uvicorn app.main:app --host 127.0.0.1 --port 8000` di folder `ai-factcheck-service`.'
  }
  return 'Layanan AI FactCheck sedang tidak dapat dijangkau. Coba tekan "Segarkan status" beberapa saat lagi.'
}

function timeoutHint(): string {
  return 'Permintaan melebihi batas waktu respons. Layanan backend mungkin sedang bangun dari mode tidur (cold start) — silakan coba ulangi sebentar lagi.'
}

async function fetchWithTimeout(input: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new FactCheckApiError(timeoutHint(), 'timeout')
    }
    throw new FactCheckApiError(offlineHint(), 'offline')
  } finally {
    clearTimeout(timer)
  }
}

function extractErrorDetail(body: unknown, fallback: string): string {
  if (!body || typeof body !== 'object' || !('detail' in body)) return fallback
  const detail = (body as { detail: unknown }).detail
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail)) {
    const msgs = detail
      .map((item) => (item && typeof item === 'object' && 'msg' in item ? String((item as { msg: unknown }).msg) : String(item)))
      .filter(Boolean)
    if (msgs.length) return msgs.join('; ')
  }
  return fallback
}

function extractErrorCode(body: unknown): string | undefined {
  if (!body || typeof body !== 'object' || !('code' in body)) return undefined
  const code = (body as { code: unknown }).code
  return typeof code === 'string' ? code : undefined
}

export async function fetchModelInfo(options?: {
  maxAttempts?: number
  onWarming?: (attempt: number) => void
}): Promise<ModelInfoResponse> {
  const maxAttempts = Math.max(1, Math.min(options?.maxAttempts ?? 2, 3))
  let lastError: FactCheckApiError | null = null

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const resp = await fetchWithTimeout('/api/factcheck/model-info', { method: 'GET' }, HEALTH_TIMEOUT_MS)
      const body = await resp.json().catch(() => null)
      if (resp.ok && body && typeof body === 'object' && 'model_version' in body) {
        return body as ModelInfoResponse
      }

      const code = extractErrorCode(body)
      if (code === 'BACKEND_NOT_CONFIGURED') {
        throw new FactCheckApiError(
          extractErrorDetail(body, 'Layanan AI FactCheck belum dihubungkan pada konfigurasi server.'),
          'not_configured',
          resp.status,
        )
      }
      if (resp.status === 504 || code === 'UPSTREAM_TIMEOUT') {
        lastError = new FactCheckApiError(extractErrorDetail(body, timeoutHint()), 'timeout', resp.status)
      } else {
        lastError = new FactCheckApiError(
          extractErrorDetail(body, `Backend AI FactCheck belum tersedia (HTTP ${resp.status}).`),
          'offline',
          resp.status,
        )
      }

      if (attempt < maxAttempts && isTransientColdStartStatus(resp.status, body)) {
        options?.onWarming?.(attempt + 1)
        await sleep(COLD_START_RETRY_DELAY_MS)
        continue
      }
      throw lastError
    } catch (err) {
      if (err instanceof FactCheckApiError) {
        lastError = err
        const shouldRetry = err.kind === 'timeout' || (err.kind === 'offline' && !import.meta.env.DEV)
        if (attempt < maxAttempts && shouldRetry) {
          options?.onWarming?.(attempt + 1)
          await sleep(COLD_START_RETRY_DELAY_MS)
          continue
        }
        throw err
      }
      throw new FactCheckApiError(offlineHint(), 'offline')
    }
  }

  throw lastError ?? new FactCheckApiError(offlineHint(), 'offline')
}

export async function fetchYoutubePreview(
  url: string,
  onlyComplaints = true,
  options?: { onWarming?: () => void },
): Promise<YoutubePreview> {
  const payload = JSON.stringify({ url: url.trim(), only_complaints: onlyComplaints, max_comments: 30 })
  for (let attempt = 1; attempt <= 2; attempt++) {
    const resp = await fetchWithTimeout(
      '/api/factcheck/youtube-preview',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      },
      ACTION_TIMEOUT_MS,
    )
    const body = await resp.json().catch(() => null)
    if (resp.ok) return body as YoutubePreview

    const code = extractErrorCode(body)
    if (code === 'BACKEND_NOT_CONFIGURED') {
      throw new FactCheckApiError(
        extractErrorDetail(body, 'Layanan AI FactCheck belum dihubungkan pada konfigurasi server.'),
        'not_configured',
        resp.status,
      )
    }
    if (attempt < 2 && isTransientColdStartStatus(resp.status, body) && resp.status !== 504) {
      options?.onWarming?.()
      await sleep(COLD_START_RETRY_DELAY_MS)
      continue
    }
    if (resp.status === 504 || code === 'UPSTREAM_TIMEOUT') {
      throw new FactCheckApiError(extractErrorDetail(body, timeoutHint()), 'timeout', resp.status)
    }
    if (resp.status === 404 && import.meta.env.DEV) {
      throw new FactCheckApiError(
        'Endpoint YouTube v2 belum aktif pada backend lokal. Restart server uvicorn dengan `--reload`.',
        'http',
        404,
      )
    }
    throw new FactCheckApiError(
      extractErrorDetail(body, `Gagal memuat informasi video YouTube (HTTP ${resp.status}).`),
      resp.status >= 500 ? 'offline' : 'http',
      resp.status,
    )
  }
  throw new FactCheckApiError(offlineHint(), 'offline')
}

export async function verifyClaimLive(
  params: {
    claimText?: string
    sourceUrl?: string
    selectedComment?: string
  },
  options?: { onWarming?: () => void },
): Promise<FactCheckVerifyResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  try {
    const { data } = await database().auth.getSession()
    if (data.session?.access_token) {
      headers.Authorization = `Bearer ${data.session.access_token}`
    }
  } catch {
    // Tetap izinkan pemeriksaan publik tanpa sesi login
  }

  const payload = JSON.stringify({
    claim_text: params.claimText?.trim() || null,
    source_url: params.sourceUrl?.trim() || null,
    selected_comment: params.selectedComment?.trim() || null,
  })

  for (let attempt = 1; attempt <= 2; attempt++) {
    const resp = await fetchWithTimeout(
      '/api/factcheck/verify',
      {
        method: 'POST',
        headers,
        body: payload,
      },
      ACTION_TIMEOUT_MS,
    )
    const body = await resp.json().catch(() => null)
    if (resp.ok) return body as FactCheckVerifyResponse

    const code = extractErrorCode(body)
    if (code === 'BACKEND_NOT_CONFIGURED') {
      throw new FactCheckApiError(
        extractErrorDetail(body, 'Layanan AI FactCheck belum dihubungkan pada konfigurasi server.'),
        'not_configured',
        resp.status,
      )
    }
    if (attempt < 2 && isTransientColdStartStatus(resp.status, body) && resp.status !== 504) {
      options?.onWarming?.()
      await sleep(COLD_START_RETRY_DELAY_MS)
      continue
    }
    if (resp.status === 504 || code === 'UPSTREAM_TIMEOUT') {
      throw new FactCheckApiError(extractErrorDetail(body, timeoutHint()), 'timeout', resp.status)
    }
    throw new FactCheckApiError(
      extractErrorDetail(body, `Permintaan verifikasi gagal (HTTP ${resp.status}).`),
      resp.status >= 500 ? 'offline' : 'http',
      resp.status,
    )
  }

  throw new FactCheckApiError(offlineHint(), 'offline')
}

export async function listFactcheckHistory(
  onlyReviewQueue = false,
): Promise<{ items: FactCheckHistoryItem[]; migrationPending: boolean }> {
  try {
    const rows = await rpc<FactCheckHistoryItem[]>('al_factcheck_list', {
      p_page: 0,
      p_only_review_queue: onlyReviewQueue,
    })
    return { items: Array.isArray(rows) ? rows : [], migrationPending: false }
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'PGRST202') {
      return { items: [], migrationPending: true }
    }
    throw err
  }
}

export async function getFactcheckDetail(id: string): Promise<FactCheckDetail | null> {
  return await rpc<FactCheckDetail | null>('al_factcheck_detail', { p_id: id })
}

export async function submitFactcheckReview(
  id: string,
  status: 'terverifikasi' | 'dikoreksi',
  note: string,
  verdict?: string,
): Promise<void> {
  await rpc<void>('al_factcheck_review', {
    p_id: id,
    p_status: status,
    p_note: note,
    p_verdict: status === 'dikoreksi' && verdict ? verdict : null,
  })
}
