from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
from pydantic import BaseModel

from app.nlp.preprocess import (
    PREPROCESS_VERSION,
    infer_topic_hint,
    lexicon_complaint_predict,
    normalize_id,
    redact_pii,
    segment_claims,
)
from app.nlp.train import sha256_file


class ComplaintSignal(BaseModel):
    is_complaint: bool
    complaint_score: float
    label: str
    topic_hint: str | None = None
    method: str = "tfidf_calibrated_linear_svm"


class NlpSignalResult(BaseModel):
    claim_type: str
    claim_confidence: float
    hoax_risk_label: str
    hoax_risk_score: float
    model_id: str
    method: str
    model_version: str
    preprocess_version: str
    dataset_version: str
    redacted_text: str
    redacted_entities: list[str]
    segments: list[str]
    model_note: str


class NlpInferenceService:
    """Memuat artefak model tervalidasi SHA-256 dan menjalankan inferensi NLP lokal."""

    def __init__(self, models_dir: Path):
        self.models_dir = models_dir
        registry_path = models_dir / "registry.json"
        if not registry_path.exists():
            raise FileNotFoundError(
                f"Registry model tidak ditemukan di {registry_path}. Jalankan `python -m app.nlp.train` terlebih dahulu."
            )
        self.registry: dict[str, Any] = json.loads(registry_path.read_text(encoding="utf-8"))
        self.claim_model = self._load_verified("claim_type")
        self.hoax_model = self._load_verified("hoax_risk")
        self.complaint_model = (
            self._load_verified("comment_intent") if "comment_intent" in self.registry.get("models", {}) else None
        )

    def _load_verified(self, key: str):
        meta = self.registry["models"][key]
        artifact_path = self.models_dir / meta["artifact_file"]
        if not artifact_path.exists():
            raise FileNotFoundError(f"Artefak model {artifact_path} tidak ditemukan.")
        actual_hash = sha256_file(artifact_path)
        expected_hash = meta["artifact_sha256"]
        if actual_hash != expected_hash:
            raise ValueError(
                f"Integritas hash SHA-256 gagal untuk {meta['artifact_file']}: diharapkan {expected_hash}, aktual {actual_hash}."
            )
        return joblib.load(artifact_path)

    def predict(self, raw_text: str) -> NlpSignalResult:
        redacted, entities = redact_pii(raw_text)
        norm = normalize_id(redacted)
        segments = segment_claims(redacted)

        claim_probs = self.claim_model.predict_proba([norm])[0]
        claim_classes = list(self.claim_model.classes_)
        best_claim_idx = int(claim_probs.argmax())
        claim_type = str(claim_classes[best_claim_idx])
        claim_conf = round(float(claim_probs[best_claim_idx]), 4)

        # Laporan kondisi lapangan warga (mis. jalan rusak, banjir, air mati) adalah klaim empiris yang bisa dicek,
        # bukan opini subjektif murni — jangan dihentikan di gate opini jika skor opini tidak kuat.
        if claim_type == "opinion":
            comp_sig = self.classify_complaint(redacted)
            if comp_sig.is_complaint or claim_conf < 0.58:
                claim_type = "factual_claim" if comp_sig.is_complaint else "ambiguous"
                claim_conf = round(max(claim_conf, comp_sig.complaint_score if comp_sig.is_complaint else 0.55), 4)

        hoax_probs = self.hoax_model.predict_proba([norm])[0]
        hoax_classes = list(self.hoax_model.classes_)
        misinfo_idx = hoax_classes.index("misinfo_pattern")
        hoax_score = round(float(hoax_probs[misinfo_idx]), 4)
        hoax_label = "misinfo_pattern" if hoax_score >= 0.5 else "neutral_claim"

        claim_meta = self.registry["models"]["claim_type"]
        return NlpSignalResult(
            claim_type=claim_type,
            claim_confidence=claim_conf,
            hoax_risk_label=hoax_label,
            hoax_risk_score=hoax_score,
            model_id=claim_meta["model_id"],
            method=claim_meta["method"],
            model_version=self.registry["model_version"],
            preprocess_version=self.registry.get("preprocess_version", PREPROCESS_VERSION),
            dataset_version=self.registry["dataset_version"],
            redacted_text=redacted,
            redacted_entities=entities,
            segments=segments,
            model_note=self.registry["limitations"],
        )

    def classify_complaint(self, raw_text: str) -> ComplaintSignal:
        """Saring apakah sebuah komentar YouTube merupakan keluhan/laporan layanan warga atau noise."""
        redacted, _ = redact_pii(raw_text)
        norm = normalize_id(redacted)
        topic = infer_topic_hint(redacted)

        if self.complaint_model is None:
            lex_label = lexicon_complaint_predict(redacted)
            is_comp = lex_label == "citizen_complaint"
            return ComplaintSignal(
                is_complaint=is_comp,
                complaint_score=0.75 if is_comp else 0.15,
                label=lex_label,
                topic_hint=topic if is_comp else None,
                method="lexicon_fallback",
            )

        probs = self.complaint_model.predict_proba([norm])[0]
        classes = list(self.complaint_model.classes_)
        comp_idx = classes.index("citizen_complaint")
        score = round(float(probs[comp_idx]), 4)
        is_comp = score >= 0.5
        return ComplaintSignal(
            is_complaint=is_comp,
            complaint_score=score,
            label="citizen_complaint" if is_comp else "non_complaint_noise",
            topic_hint=topic if is_comp else None,
            method=self.registry["models"]["comment_intent"]["method"],
        )
