from __future__ import annotations

import asyncio
import os
import time
import uuid
from collections import defaultdict, deque
from pathlib import Path
from typing import Any, Literal

from dotenv import dotenv_values, load_dotenv
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.extractors.url_safe import ExtractedInput, UnsafeUrlError, extract_url_content
from app.extractors.youtube import YoutubePreview, extract_youtube_video_id, fetch_youtube_preview
from app.nlp.inference import NlpInferenceService, NlpSignalResult
from app.nlp.train import train_and_register
from app.retrieval.corpus import EvidenceItem, SupabaseCorpusClient, search_google_factcheck
from app.retrieval.web_evidence import search_google_news_id, search_wikipedia_id
from app.verifier.engine import HoaxAssessment, verify_claim_with_evidence

SERVICE_ROOT = Path(__file__).resolve().parents[1]
MODELS_DIR = SERVICE_ROOT / "models"
DEFAULT_DATASET = SERVICE_ROOT / "data" / "seed_claim_hoax_id.jsonl"
DEFAULT_COMPLAINTS_DATASET = SERVICE_ROOT / "data" / "seed_youtube_complaints_id.jsonl"

load_dotenv(SERVICE_ROOT / ".env", override=False)


def _resolve_supabase_config() -> tuple[str | None, str | None]:
    """Baca konfigurasi Supabase dari .env backend, atau fallback baca-saja ke frontend-preview/.env.local."""
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_PUBLISHABLE_KEY")
    if url and key:
        return url, key

    frontend_env = SERVICE_ROOT.parent / "frontend-preview" / ".env.local"
    if frontend_env.exists():
        vals = dotenv_values(frontend_env)
        url = url or vals.get("VITE_SUPABASE_URL")
        key = key or vals.get("VITE_SUPABASE_PUBLISHABLE_KEY")
    return url, key


def _ensure_nlp_service() -> NlpInferenceService:
    allow_autotrain = os.getenv("FACTCHECK_ALLOW_AUTOTRAIN", "true").strip().lower() not in ("0", "false", "no")
    reg_path = MODELS_DIR / "registry.json"
    if not reg_path.exists():
        if not allow_autotrain:
            raise RuntimeError(
                "Artefak model terlatih (models/registry.json) tidak ditemukan dan training otomatis dinonaktifkan di produksi."
            )
        train_and_register(DEFAULT_DATASET, MODELS_DIR, complaints_dataset_path=DEFAULT_COMPLAINTS_DATASET)
    svc = NlpInferenceService(MODELS_DIR)
    if svc.complaint_model is None and DEFAULT_COMPLAINTS_DATASET.exists():
        if not allow_autotrain:
            raise RuntimeError(
                "Model comment_intent tidak ditemukan pada registry dan training otomatis dinonaktifkan di produksi."
            )
        train_and_register(DEFAULT_DATASET, MODELS_DIR, complaints_dataset_path=DEFAULT_COMPLAINTS_DATASET)
        svc = NlpInferenceService(MODELS_DIR)
    return svc


nlp_service = _ensure_nlp_service()

# Rate limit memori sederhana: maks 30 permintaan verifikasi per menit per IP
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)
RATE_LIMIT_MAX = 30
RATE_LIMIT_WINDOW_SEC = 60.0


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        first_ip = forwarded.split(",")[0].strip()
        if first_ip:
            return first_ip
    return request.client.host if request.client else "local"


def _check_rate_limit(client_ip: str) -> None:
    now = time.monotonic()
    bucket = _RATE_BUCKETS[client_ip]
    while bucket and now - bucket[0] > RATE_LIMIT_WINDOW_SEC:
        bucket.popleft()
    if len(bucket) >= RATE_LIMIT_MAX:
        raise HTTPException(
            status_code=429,
            detail="Batas permintaan pemeriksaan tercapai. Tunggu satu menit sebelum mencoba lagi.",
        )
    bucket.append(now)


def _map_db_source_kind(source_kind: str) -> str:
    if source_kind in ("program", "artikel", "aspirasi_publik", "web_eksternal", "factcheck_eksternal", "youtube_context"):
        return source_kind
    return "web_eksternal"


class YoutubePreviewRequest(BaseModel):
    url: str = Field(..., min_length=10, max_length=1000)
    only_complaints: bool = True
    max_comments: int = Field(default=30, ge=5, le=50)


class VerifyRequest(BaseModel):
    # Format v2 (input gabungan fleksibel)
    claim_text: str | None = Field(default=None, max_length=2000)
    source_url: str | None = Field(default=None, max_length=1000)
    selected_comment: str | None = Field(default=None, max_length=1000)
    # Format v1 (tetap didukung untuk kompatibilitas mundur)
    mode: Literal["text", "url", "youtube"] | None = None
    input: str | None = Field(default=None, max_length=2000)


class StageTrace(BaseModel):
    name: str
    status: Literal["done", "skipped", "warning"]
    detail: str


class VerifyResponse(BaseModel):
    id: str
    persisted: bool
    persistence_note: str | None = None
    input_mode: str
    redacted_input: str
    source_url: str | None = None
    extracted_source: ExtractedInput | None = None
    youtube_context: YoutubePreview | None = None
    claim_type: str
    verdict: str
    direct_answer: str
    verdict_reason: str
    limitations: str
    hoax_assessment: HoaxAssessment
    needs_human_review: bool
    verifier_mode: str
    nlp_signals: NlpSignalResult
    evidences: list[EvidenceItem]
    stages: list[StageTrace]


allowed_origins = [
    o.strip().rstrip("/")
    for o in os.getenv("FACTCHECK_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]

app = FastAPI(title="AspirasiLens AI FactCheck Service", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.middleware("http")
async def _no_store_dynamic_responses(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/api/factcheck") or request.url.path == "/health":
        response.headers.setdefault("Cache-Control", "no-store, no-cache, must-revalidate")
    return response


def _connectors_status() -> dict[str, bool]:
    sb_url, sb_key = _resolve_supabase_config()
    sb = SupabaseCorpusClient(sb_url, sb_key)
    return {
        "wikipedia_id": True,
        "google_news_id": True,
        "supabase_corpus": sb.configured,
        "google_factcheck_api": bool(os.getenv("GOOGLE_FACTCHECK_API_KEY", "").strip()),
        "youtube_api": bool(os.getenv("YOUTUBE_API_KEY", "").strip()),
        "gemini_verifier": bool(os.getenv("GEMINI_API_KEY", "").strip()),
    }


@app.get("/")
def root() -> dict[str, Any]:
    return {
        "service": "aspirasilens-factcheck",
        "status": "ok",
        "health": "/health",
        "model_info": "/api/factcheck/model-info",
    }


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "model_version": nlp_service.registry["model_version"],
        "connectors": _connectors_status(),
    }


@app.get("/api/factcheck/model-info")
def model_info() -> dict[str, Any]:
    return {
        **nlp_service.registry,
        "connectors": _connectors_status(),
    }


@app.post("/api/factcheck/youtube-preview", response_model=YoutubePreview)
async def youtube_preview(req: YoutubePreviewRequest, request: Request) -> YoutubePreview:
    _check_rate_limit(_client_ip(request))
    try:
        return await fetch_youtube_preview(
            url=req.url.strip(),
            api_key=os.getenv("YOUTUBE_API_KEY"),
            classifier=nlp_service.classify_complaint,
            only_complaints=req.only_complaints,
            max_comments=req.max_comments,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/factcheck/verify", response_model=VerifyResponse)
async def verify(
    req: VerifyRequest,
    request: Request,
    authorization: str | None = Header(default=None),
) -> VerifyResponse:
    _check_rate_limit(_client_ip(request))

    # Normalisasi input v1 & v2 menjadi (claim_text, source_url, resolved_mode)
    claim_text = (req.selected_comment or req.claim_text or "").strip()
    source_url = (req.source_url or "").strip() or None

    if not claim_text and not source_url and req.input:
        legacy_input = req.input.strip()
        if req.mode in ("url", "youtube"):
            source_url = legacy_input
        else:
            claim_text = legacy_input

    if not claim_text and not source_url:
        raise HTTPException(status_code=422, detail="Masukkan pertanyaan/klaim atau tautan URL (minimal 8 karakter).")

    if claim_text and len(claim_text) < 8 and not source_url:
        raise HTTPException(status_code=422, detail="Pernyataan atau klaim harus minimal 8 karakter.")

    stages: list[StageTrace] = []
    extracted: ExtractedInput | None = None
    yt_context: YoutubePreview | None = None
    resolved_mode: Literal["text", "url", "youtube"] = "text"

    # Tahap 1: Ekstraksi konteks URL / YouTube (jika diisi)
    if source_url:
        if extract_youtube_video_id(source_url):
            resolved_mode = "youtube"
            try:
                yt_context = await fetch_youtube_preview(
                    url=source_url,
                    api_key=os.getenv("YOUTUBE_API_KEY"),
                    classifier=nlp_service.classify_complaint,
                    only_complaints=True,
                    max_comments=10,
                )
            except ValueError as exc:
                raise HTTPException(status_code=422, detail=str(exc)) from exc
            source_url = yt_context.canonical_url
            stages.append(
                StageTrace(
                    name="Konteks video YouTube",
                    status="done",
                    detail=f"Video \"{yt_context.title}\" ({yt_context.channel})"
                    + (f" · {yt_context.filtered_complaint_count} keluhan warga tersaring." if yt_context.used_api_key else " · metadata oEmbed publik."),
                )
            )
            if not claim_text:
                claim_text = f"{yt_context.title}. {yt_context.description_excerpt}".strip()
        else:
            resolved_mode = "url"
            try:
                extracted = await extract_url_content(source_url)
            except UnsafeUrlError as exc:
                raise HTTPException(status_code=400, detail=str(exc)) from exc
            except ValueError as exc:
                raise HTTPException(status_code=422, detail=str(exc)) from exc
            source_url = extracted.canonical_url
            stages.append(
                StageTrace(
                    name="Ekstraksi sumber URL",
                    status="done",
                    detail=f"Berhasil membaca teks bersih dari {extracted.publisher}.",
                )
            )
            if not claim_text:
                claim_text = extracted.text
    else:
        stages.append(
            StageTrace(
                name="Validasi masukan klaim",
                status="done",
                detail=f"{len(claim_text)} karakter siap diperiksa.",
            )
        )

    if len(claim_text.strip()) < 8:
        raise HTTPException(status_code=422, detail="Teks klaim terlalu pendek untuk diperiksa (minimal 8 karakter).")

    # Tahap 2: Preprocessing Indonesia (Redaksi PII) + Model NLP Terlatih
    nlp_signals = nlp_service.predict(claim_text)
    pii_note = (
        f" · PII disamarkan ({', '.join(nlp_signals.redacted_entities)})"
        if nlp_signals.redacted_entities
        else ""
    )
    stages.append(
        StageTrace(
            name="Analisis NLP & Sinyal Hoaks",
            status="done",
            detail=(
                f"Jenis: {nlp_signals.claim_type} ({int(nlp_signals.claim_confidence * 100)}%) · "
                f"Pola clickbait/misinformasi: {int(nlp_signals.hoax_risk_score * 100)}% · "
                f"Model {nlp_signals.method}{pii_note}."
            ),
        )
    )

    # Tahap 3: Pencarian Bukti Multi-Sumber Secara Paralel (Wikipedia ID + Google News ID + Google FactCheck + Supabase)
    sb_url, sb_key = _resolve_supabase_config()
    corpus_client = SupabaseCorpusClient(sb_url, sb_key)
    evidences: list[EvidenceItem] = []

    if nlp_signals.claim_type != "opinion":
        wiki_res, news_res, internal_res, gfc_res = await asyncio.gather(
            search_wikipedia_id(nlp_signals.redacted_text, limit=3),
            search_google_news_id(nlp_signals.redacted_text, limit=4),
            corpus_client.search_internal_corpus(nlp_signals.redacted_text, limit=4, auth_header=authorization),
            search_google_factcheck(nlp_signals.redacted_text, os.getenv("GOOGLE_FACTCHECK_API_KEY"), limit=3),
            return_exceptions=True,
        )

        wiki_hits = wiki_res if isinstance(wiki_res, list) else []
        news_hits = news_res if isinstance(news_res, list) else []
        gfc_hits = gfc_res if isinstance(gfc_res, list) else []
        internal_hits, corpus_warning = internal_res if isinstance(internal_res, tuple) else ([], None)

        combined = gfc_hits + wiki_hits + news_hits + internal_hits
        combined.sort(key=lambda e: e.relevance_score, reverse=True)
        evidences = combined[:10]

        stages.append(
            StageTrace(
                name="Penelusuran bukti terbuka & internal",
                status="warning" if (corpus_warning and not evidences) else "done",
                detail=(
                    f"{len(wiki_hits)} Wikipedia ID, {len(news_hits)} Berita Media Indonesia, "
                    f"{len(gfc_hits)} Cek Fakta Resmi, {len(internal_hits)} Korpus Supabase."
                ),
            )
        )
    else:
        stages.append(
            StageTrace(
                name="Penelusuran bukti terbuka & internal",
                status="skipped",
                detail="Dilewati karena pernyataan teridentifikasi sebagai opini subjektif.",
            )
        )

    # Tahap 4: Verifikasi Bukti, Jawaban Langsung & Penilaian Risiko Hoaks
    verification = await verify_claim_with_evidence(
        claim_text=nlp_signals.redacted_text,
        claim_type=nlp_signals.claim_type,
        evidences=evidences,
        hoax_risk_score=nlp_signals.hoax_risk_score,
        gemini_api_key=os.getenv("GEMINI_API_KEY"),
        gemini_model=os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
    )
    stages.append(
        StageTrace(
            name="Verifikasi bukti & penilaian hoaks",
            status="done",
            detail=f"Putusan: {verification.verdict} · Risiko hoaks: {verification.hoax_assessment.level} ({verification.verifier_mode}).",
        )
    )

    # Tahap 5: Penyimpanan Riwayat ke Supabase (kompatibel penuh dengan 002_factcheck.sql)
    run_id = str(uuid.uuid4())
    db_evidences = [
        {
            **e.model_dump(),
            "source_kind": _map_db_source_kind(e.source_kind),
        }
        for e in verification.evidences
    ]
    persisted, persist_note = await corpus_client.save_run(
        {
            "p_id": run_id,
            "p_input_mode": resolved_mode,
            "p_input_text": nlp_signals.redacted_text[:1900],
            "p_source_url": source_url,
            "p_claim_type": nlp_signals.claim_type,
            "p_verdict": verification.verdict,
            "p_verdict_reason": verification.direct_answer[:1900],
            "p_limitations": verification.limitations,
            "p_nlp_signals": {
                **nlp_signals.model_dump(),
                "hoax_assessment": verification.hoax_assessment.model_dump(),
            },
            "p_evidences": db_evidences,
            "p_needs_review": verification.needs_human_review,
        },
        auth_header=authorization,
    )
    stages.append(
        StageTrace(
            name="Pencatatan riwayat",
            status="done" if persisted else "warning",
            detail="Tersimpan ke database Supabase." if persisted else (persist_note or "Tidak tersimpan ke database."),
        )
    )

    return VerifyResponse(
        id=run_id,
        persisted=persisted,
        persistence_note=persist_note,
        input_mode=resolved_mode,
        redacted_input=nlp_signals.redacted_text,
        source_url=source_url,
        extracted_source=extracted,
        youtube_context=yt_context,
        claim_type=nlp_signals.claim_type,
        verdict=verification.verdict,
        direct_answer=verification.direct_answer,
        verdict_reason=verification.verdict_reason,
        limitations=verification.limitations,
        hoax_assessment=verification.hoax_assessment,
        needs_human_review=verification.needs_human_review,
        verifier_mode=verification.verifier_mode,
        nlp_signals=nlp_signals,
        evidences=verification.evidences,
        stages=stages,
    )
