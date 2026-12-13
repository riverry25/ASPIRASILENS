from __future__ import annotations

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
from app.extractors.youtube import extract_youtube_claim
from app.nlp.inference import NlpInferenceService, NlpSignalResult
from app.nlp.train import train_and_register
from app.retrieval.corpus import EvidenceItem, SupabaseCorpusClient, search_google_factcheck
from app.verifier.engine import verify_claim_with_evidence

SERVICE_ROOT = Path(__file__).resolve().parents[1]
MODELS_DIR = SERVICE_ROOT / "models"
DEFAULT_DATASET = SERVICE_ROOT / "data" / "seed_claim_hoax_id.jsonl"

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
    if not (MODELS_DIR / "registry.json").exists():
        train_and_register(DEFAULT_DATASET, MODELS_DIR)
    return NlpInferenceService(MODELS_DIR)


nlp_service = _ensure_nlp_service()

# Rate limit memori sederhana: maks 30 permintaan verifikasi per menit per IP
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)
RATE_LIMIT_MAX = 30
RATE_LIMIT_WINDOW_SEC = 60.0


def _check_rate_limit(client_ip: str) -> None:
    now = time.monotonic()
    bucket = _RATE_BUCKETS[client_ip]
    while bucket and now - bucket[0] > RATE_LIMIT_WINDOW_SEC:
        bucket.popleft()
    if len(bucket) >= RATE_LIMIT_MAX:
        raise HTTPException(status_code=429, detail="Batas permintaan pemeriksaan tercapai. Tunggu satu menit sebelum mencoba lagi.")
    bucket.append(now)


class VerifyRequest(BaseModel):
    mode: Literal["text", "url", "youtube"] = "text"
    input: str = Field(..., min_length=8, max_length=2000)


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
    claim_type: str
    verdict: str
    verdict_reason: str
    limitations: str
    needs_human_review: bool
    verifier_mode: str
    nlp_signals: NlpSignalResult
    evidences: list[EvidenceItem]
    stages: list[StageTrace]


allowed_origins = [
    o.strip()
    for o in os.getenv("FACTCHECK_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]

app = FastAPI(title="AspirasiLens AI FactCheck Service", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/health")
def health() -> dict[str, Any]:
    sb_url, sb_key = _resolve_supabase_config()
    sb = SupabaseCorpusClient(sb_url, sb_key)
    return {
        "status": "ok",
        "model_version": nlp_service.registry["model_version"],
        "connectors": {
            "supabase_corpus": sb.configured,
            "google_factcheck_api": bool(os.getenv("GOOGLE_FACTCHECK_API_KEY", "").strip()),
            "youtube_api": bool(os.getenv("YOUTUBE_API_KEY", "").strip()),
            "gemini_verifier": bool(os.getenv("GEMINI_API_KEY", "").strip()),
        },
    }


@app.get("/api/factcheck/model-info")
def model_info() -> dict[str, Any]:
    sb_url, sb_key = _resolve_supabase_config()
    sb = SupabaseCorpusClient(sb_url, sb_key)
    return {
        **nlp_service.registry,
        "connectors": {
            "supabase_corpus": sb.configured,
            "google_factcheck_api": bool(os.getenv("GOOGLE_FACTCHECK_API_KEY", "").strip()),
            "youtube_api": bool(os.getenv("YOUTUBE_API_KEY", "").strip()),
            "gemini_verifier": bool(os.getenv("GEMINI_API_KEY", "").strip()),
        },
    }


@app.post("/api/factcheck/verify", response_model=VerifyResponse)
async def verify(
    req: VerifyRequest,
    request: Request,
    authorization: str | None = Header(default=None),
) -> VerifyResponse:
    _check_rate_limit(request.client.host if request.client else "local")

    raw_input = req.input.strip()
    stages: list[StageTrace] = []
    extracted: ExtractedInput | None = None
    source_url: str | None = None
    text_to_check = raw_input

    # Tahap 1: Ekstraksi input aman (Teks / URL anti-SSRF / YouTube API v3)
    if req.mode == "url":
        try:
            extracted = await extract_url_content(raw_input)
        except UnsafeUrlError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        source_url = extracted.canonical_url
        text_to_check = extracted.text
        stages.append(StageTrace(name="Ekstraksi sumber URL", status="done", detail=f"Berhasil membaca teks bersih dari {extracted.publisher}."))
    elif req.mode == "youtube":
        try:
            extracted = await extract_youtube_claim(raw_input, os.getenv("YOUTUBE_API_KEY"))
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        source_url = extracted.canonical_url
        text_to_check = extracted.text
        stages.append(StageTrace(name="Ekstraksi metadata YouTube", status="done", detail=f"Metadata dibaca dari {extracted.publisher} sebagai input klaim."))
    else:
        stages.append(StageTrace(name="Validasi masukan teks", status="done", detail=f"{len(raw_input)} karakter siap diproses."))

    # Tahap 2: Preprocessing Indonesia (Redaksi PII) + Model NLP Terlatih
    nlp_signals = nlp_service.predict(text_to_check)
    pii_note = (
        f" · PII disamarkan ({', '.join(nlp_signals.redacted_entities)})"
        if nlp_signals.redacted_entities
        else ""
    )
    stages.append(
        StageTrace(
            name="Analisis NLP & Identifikasi Klaim",
            status="done",
            detail=f"Jenis: {nlp_signals.claim_type} ({int(nlp_signals.claim_confidence * 100)}%) · Model {nlp_signals.method}{pii_note}.",
        )
    )

    # Tahap 3: Pencarian Bukti Multi-Sumber (Korpus Supabase Internal + Google Fact Check API)
    sb_url, sb_key = _resolve_supabase_config()
    corpus_client = SupabaseCorpusClient(sb_url, sb_key)
    evidences: list[EvidenceItem] = []
    corpus_warning: str | None = None

    if nlp_signals.claim_type != "opinion":
        internal_hits, corpus_warning = await corpus_client.search_internal_corpus(
            nlp_signals.redacted_text,
            limit=6,
            auth_header=authorization,
        )
        external_hits = await search_google_factcheck(
            nlp_signals.redacted_text,
            os.getenv("GOOGLE_FACTCHECK_API_KEY"),
            limit=4,
        )
        evidences = sorted(internal_hits + external_hits, key=lambda e: e.relevance_score, reverse=True)[:8]
        stages.append(
            StageTrace(
                name="Penelusuran korpus bukti",
                status="warning" if corpus_warning else "done",
                detail=f"{len(internal_hits)} bukti internal Supabase, {len(external_hits)} rujukan cek fakta eksternal."
                + (f" ({corpus_warning})" if corpus_warning else ""),
            )
        )
    else:
        stages.append(
            StageTrace(
                name="Penelusuran korpus bukti",
                status="skipped",
                detail="Dilewati karena pernyataan teridentifikasi sebagai opini subjektif.",
            )
        )

    # Tahap 4: Verifikasi Bukti (Grounded LLM opsional atau Deterministic Local + Abstention)
    verification = await verify_claim_with_evidence(
        claim_text=nlp_signals.redacted_text,
        claim_type=nlp_signals.claim_type,
        evidences=evidences,
        gemini_api_key=os.getenv("GEMINI_API_KEY"),
        gemini_model=os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
    )
    stages.append(
        StageTrace(
            name="Verifikasi bukti & putusan",
            status="done",
            detail=f"Putusan: {verification.verdict} (mode: {verification.verifier_mode}).",
        )
    )

    # Tahap 5: Penyimpanan Riwayat ke Supabase (jika 002_factcheck.sql sudah diterapkan)
    run_id = str(uuid.uuid4())
    persisted, persist_note = await corpus_client.save_run(
        {
            "p_id": run_id,
            "p_input_mode": req.mode,
            "p_input_text": nlp_signals.redacted_text[:1900],
            "p_source_url": source_url,
            "p_claim_type": nlp_signals.claim_type,
            "p_verdict": verification.verdict,
            "p_verdict_reason": verification.verdict_reason,
            "p_limitations": verification.limitations,
            "p_nlp_signals": nlp_signals.model_dump(),
            "p_evidences": [e.model_dump() for e in verification.evidences],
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
        input_mode=req.mode,
        redacted_input=nlp_signals.redacted_text,
        source_url=source_url,
        extracted_source=extracted,
        claim_type=nlp_signals.claim_type,
        verdict=verification.verdict,
        verdict_reason=verification.verdict_reason,
        limitations=verification.limitations,
        needs_human_review=verification.needs_human_review,
        verifier_mode=verification.verifier_mode,
        nlp_signals=nlp_signals,
        evidences=verification.evidences,
        stages=stages,
    )
