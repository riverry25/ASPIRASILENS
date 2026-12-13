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

export async function fetchModelInfo(): Promise<ModelInfoResponse> {
  const resp = await fetch('/api/factcheck/model-info')
  if (!resp.ok) throw new Error(`Backend AI FactCheck belum tersedia (HTTP ${resp.status}).`)
  return (await resp.json()) as ModelInfoResponse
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

export async function fetchYoutubePreview(url: string, onlyComplaints = true): Promise<YoutubePreview> {
  let resp: Response
  try {
    resp = await fetch('/api/factcheck/youtube-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url.trim(), only_complaints: onlyComplaints, max_comments: 30 }),
    })
  } catch {
    throw new Error(
      'Layanan AI FactCheck lokal belum berjalan. Jalankan `uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload` di folder `ai-factcheck-service`.',
    )
  }
  const body = await resp.json().catch(() => null)
  if (!resp.ok) {
    if (resp.status === 404) {
      throw new Error(
        'Endpoint YouTube v2 belum aktif pada backend port 8000. Restart server backend (`Ctrl + C` lalu jalankan ulang uvicorn dengan `--reload`).',
      )
    }
    throw new Error(extractErrorDetail(body, `Gagal memuat informasi video YouTube (HTTP ${resp.status}).`))
  }
  return body as YoutubePreview
}

export async function verifyClaimLive(params: {
  claimText?: string
  sourceUrl?: string
  selectedComment?: string
}): Promise<FactCheckVerifyResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  try {
    const { data } = await database().auth.getSession()
    if (data.session?.access_token) {
      headers.Authorization = `Bearer ${data.session.access_token}`
    }
  } catch {
    // Tetap izinkan pemeriksaan publik tanpa sesi login
  }

  let resp: Response
  try {
    resp = await fetch('/api/factcheck/verify', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        claim_text: params.claimText?.trim() || null,
        source_url: params.sourceUrl?.trim() || null,
        selected_comment: params.selectedComment?.trim() || null,
      }),
    })
  } catch {
    throw new Error(
      'Layanan AI FactCheck lokal belum berjalan. Jalankan `uvicorn app.main:app --host 127.0.0.1 --port 8000` di folder `ai-factcheck-service`.',
    )
  }

  const body = await resp.json().catch(() => null)
  if (!resp.ok) {
    throw new Error(extractErrorDetail(body, `Permintaan verifikasi gagal (HTTP ${resp.status}).`))
  }
  return body as FactCheckVerifyResponse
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
