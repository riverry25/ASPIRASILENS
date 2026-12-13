from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
from pydantic import BaseModel

from app.nlp.preprocess import PREPROCESS_VERSION, normalize_id, redact_pii, segment_claims
from app.nlp.train import sha256_file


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
