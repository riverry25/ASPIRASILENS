from pathlib import Path
import json
import pytest

from app.nlp.preprocess import redact_pii, normalize_id, segment_claims
from app.nlp.train import train_and_register
from app.nlp.inference import NlpInferenceService


def test_redact_pii_masks_phone_email_and_nik():
    raw = "Hubungi 0812-3456-7890 atau budi.santoso@example.id dengan NIK 3273011205950001."
    redacted, kinds = redact_pii(raw)
    assert "0812" not in redacted
    assert "budi.santoso@example.id" not in redacted
    assert "3273011205950001" not in redacted
    assert set(kinds) == {"phone", "email", "nik"}


def test_normalize_id_preserves_negation_words():
    normalized = normalize_id("Program jalan TIDAK selesai dan BELUM beroperasi, jangan percaya rumor.")
    assert "tidak" in normalized.split()
    assert "belum" in normalized.split()
    assert "jangan" in normalized.split()


def test_segment_claims_splits_multi_clause_statements():
    segs = segment_claims("Delapan ruas Jalur Rimbun selesai pada semester kedua, dan semua lampu menyala tiap malam.")
    assert len(segs) >= 2


def test_train_and_inference_with_hash_integrity(tmp_path: Path):
    dataset = Path(__file__).resolve().parents[1] / "data" / "seed_claim_hoax_id.jsonl"
    summary = train_and_register(dataset, tmp_path)

    registry_path = tmp_path / "registry.json"
    assert registry_path.exists()
    registry = json.loads(registry_path.read_text(encoding="utf-8"))
    assert registry["models"]["claim_type"]["method"] == "tfidf_calibrated_linear_svm"
    assert registry["models"]["claim_type"]["metrics"]["holdout"]["macro_f1"] > 0.5
    assert "confusion_matrix" in registry["models"]["claim_type"]["metrics"]["holdout"]
    assert "baseline_majority" in registry["models"]["claim_type"]["comparisons"]
    assert "baseline_lexicon" in registry["models"]["claim_type"]["comparisons"]

    svc = NlpInferenceService(tmp_path)
    pred_claim = svc.predict("Delapan ruas Jalur Rimbun tercatat selesai pada semester kedua.")
    assert pred_claim.claim_type in {"factual_claim", "opinion", "ambiguous"}
    assert pred_claim.model_version == summary["model_version"]
    assert pred_claim.method == "tfidf_calibrated_linear_svm"

    pred_hoax = svc.predict("VIRAL!! Pemerintah bagi-bagi Rp 5 juta gratis hari ini, segera klik link dan sebarkan ke 10 grup!")
    assert pred_hoax.hoax_risk_label == "misinfo_pattern"
    assert pred_hoax.hoax_risk_score > 0.5

    # Uji integritas hash: jika artefak dimodifikasi, loader wajib menolak
    artifact_file = tmp_path / registry["models"]["claim_type"]["artifact_file"]
    artifact_file.write_bytes(artifact_file.read_bytes() + b"tampered")
    with pytest.raises(ValueError, match="hash"):
        NlpInferenceService(tmp_path)


def test_complaint_classifier_separates_citizen_complaints_from_youtube_noise(tmp_path: Path):
    dataset = Path(__file__).resolve().parents[1] / "data" / "seed_claim_hoax_id.jsonl"
    complaints_ds = Path(__file__).resolve().parents[1] / "data" / "seed_youtube_complaints_id.jsonl"
    train_and_register(dataset, tmp_path, complaints_dataset_path=complaints_ds)

    svc = NlpInferenceService(tmp_path)
    complaint = svc.classify_complaint(
        "Kang Dedi jalanan di daerah Bandung rusak banyak sudah berbulan-bulan belum diperbaiki"
    )
    assert complaint.is_complaint is True
    assert complaint.label == "citizen_complaint"
    assert complaint.complaint_score >= 0.5
    assert complaint.topic_hint == "Infrastruktur"

    noise_greeting = svc.classify_complaint("Hadir pak! Sehat selalu kang, mantap banget videonya!")
    assert noise_greeting.is_complaint is False
    assert noise_greeting.label == "non_complaint_noise"

    noise_spam = svc.classify_complaint("Pertamax gan, mampir channel saya yuk subrek balik!")
    assert noise_spam.is_complaint is False

    # Regresi: keluhan lapangan warga tidak boleh salah dianggap opini murni
    pred_field = svc.predict("kang dedi jalanan di daerah bandung rusak banyak")
    assert pred_field.claim_type != "opinion"

