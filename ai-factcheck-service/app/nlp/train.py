from __future__ import annotations

import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.dummy import DummyClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC

from app.nlp.preprocess import (
    PREPROCESS_VERSION,
    lexicon_claim_type_predict,
    lexicon_complaint_predict,
    lexicon_hoax_risk_predict,
    normalize_id,
)

MODEL_VERSION = "2026.12.13-v2"
RANDOM_SEED = 42


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def load_dataset(dataset_path: Path) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    seen_texts: set[str] = set()
    with dataset_path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            item = json.loads(line)
            norm = normalize_id(item["text"])
            if norm in seen_texts:
                continue  # Dedup exact untuk cegah leakage train/test
            seen_texts.add(norm)
            item["norm_text"] = norm
            rows.append(item)
    return rows


def evaluate_predictions(y_true: list[str], y_pred: list[str], labels: list[str]) -> dict[str, Any]:
    report = classification_report(y_true, y_pred, labels=labels, output_dict=True, zero_division=0)
    per_class = {
        lbl: {
            "precision": round(float(report[lbl]["precision"]), 4),
            "recall": round(float(report[lbl]["recall"]), 4),
            "f1": round(float(report[lbl]["f1-score"]), 4),
            "support": int(report[lbl]["support"]),
        }
        for lbl in labels
    }
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "macro_f1": round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "weighted_f1": round(float(f1_score(y_true, y_pred, average="weighted", zero_division=0)), 4),
        "labels": labels,
        "per_class": per_class,
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=labels).tolist(),
    }


def _train_single_task(
    rows: list[dict[str, Any]],
    target_key: str,
    labels: list[str],
    lexicon_fn,
    output_dir: Path,
) -> dict[str, Any]:
    x_raw = [r["text"] for r in rows]
    x_norm = [r["norm_text"] for r in rows]
    y = [r[target_key] for r in rows]

    idx = list(range(len(rows)))
    train_idx, test_idx = train_test_split(
        idx,
        test_size=0.25,
        random_state=RANDOM_SEED,
        stratify=y,
    )

    x_train = [x_norm[i] for i in train_idx]
    y_train = [y[i] for i in train_idx]
    x_test = [x_norm[i] for i in test_idx]
    x_test_raw = [x_raw[i] for i in test_idx]
    y_test = [y[i] for i in test_idx]

    # 1. Baseline Majority
    majority = DummyClassifier(strategy="most_frequent")
    majority.fit(x_train, y_train)
    maj_metrics = evaluate_predictions(y_test, majority.predict(x_test).tolist(), labels)

    # 2. Baseline Lexicon
    lex_preds = [lexicon_fn(t) for t in x_test_raw]
    lex_metrics = evaluate_predictions(y_test, lex_preds, labels)

    # 3. Kandidat A: TF-IDF + MultinomialNB
    nb_pipe = Pipeline(
        [
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)),
            ("clf", MultinomialNB(alpha=0.5)),
        ]
    )
    nb_pipe.fit(x_train, y_train)
    nb_metrics = evaluate_predictions(y_test, nb_pipe.predict(x_test).tolist(), labels)

    # 4. Kandidat B: TF-IDF + Calibrated Linear SVM (mempertahankan probabilitas terkalibrasi)
    svm_pipe = Pipeline(
        [
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)),
            (
                "clf",
                CalibratedClassifierCV(
                    LinearSVC(class_weight="balanced", random_state=RANDOM_SEED),
                    cv=3,
                    method="sigmoid",
                ),
            ),
        ]
    )
    svm_pipe.fit(x_train, y_train)
    svm_metrics = evaluate_predictions(y_test, svm_pipe.predict(x_test).tolist(), labels)

    artifact_name = f"{target_key}_svm_{MODEL_VERSION}.joblib"
    artifact_path = output_dir / artifact_name
    joblib.dump(svm_pipe, artifact_path)

    return {
        "model_id": f"{target_key}-svm-{MODEL_VERSION}",
        "task": target_key,
        "method": "tfidf_calibrated_linear_svm",
        "model_version": MODEL_VERSION,
        "preprocess_version": PREPROCESS_VERSION,
        "artifact_file": artifact_name,
        "artifact_sha256": sha256_file(artifact_path),
        "labels": labels,
        "split": {"train_count": len(train_idx), "holdout_count": len(test_idx), "seed": RANDOM_SEED},
        "metrics": {"holdout": svm_metrics},
        "comparisons": {
            "baseline_majority": {"macro_f1": maj_metrics["macro_f1"], "accuracy": maj_metrics["accuracy"]},
            "baseline_lexicon": {"macro_f1": lex_metrics["macro_f1"], "accuracy": lex_metrics["accuracy"]},
            "tfidf_multinomial_nb": {"macro_f1": nb_metrics["macro_f1"], "accuracy": nb_metrics["accuracy"]},
            "tfidf_calibrated_linear_svm": {"macro_f1": svm_metrics["macro_f1"], "accuracy": svm_metrics["accuracy"]},
        },
        "status": "approved",
    }


def train_and_register(
    dataset_path: Path,
    output_dir: Path,
    dataset_version: str = "seed-id-v1",
    complaints_dataset_path: Path | None = None,
) -> dict[str, Any]:
    output_dir.mkdir(parents=True, exist_ok=True)
    rows = load_dataset(dataset_path)
    dataset_hash = sha256_file(dataset_path)

    claim_entry = _train_single_task(
        rows=rows,
        target_key="claim_type",
        labels=["factual_claim", "opinion", "ambiguous"],
        lexicon_fn=lexicon_claim_type_predict,
        output_dir=output_dir,
    )
    hoax_entry = _train_single_task(
        rows=rows,
        target_key="hoax_risk",
        labels=["neutral_claim", "misinfo_pattern"],
        lexicon_fn=lexicon_hoax_risk_predict,
        output_dir=output_dir,
    )

    models_map: dict[str, Any] = {
        "claim_type": claim_entry,
        "hoax_risk": hoax_entry,
    }

    default_complaints = dataset_path.parent / "seed_youtube_complaints_id.jsonl"
    comp_path = complaints_dataset_path or (default_complaints if default_complaints.exists() else None)
    complaints_meta: dict[str, Any] = {}
    if comp_path and comp_path.exists():
        comp_rows = load_dataset(comp_path)
        complaint_entry = _train_single_task(
            rows=comp_rows,
            target_key="comment_intent",
            labels=["non_complaint_noise", "citizen_complaint"],
            lexicon_fn=lexicon_complaint_predict,
            output_dir=output_dir,
        )
        models_map["comment_intent"] = complaint_entry
        complaints_meta = {
            "complaints_dataset_file": comp_path.name,
            "complaints_dataset_sha256": sha256_file(comp_path),
            "complaints_sample_count": len(comp_rows),
        }

    registry = {
        "model_version": MODEL_VERSION,
        "preprocess_version": PREPROCESS_VERSION,
        "dataset_version": dataset_version,
        "dataset_file": dataset_path.name,
        "dataset_sha256": dataset_hash,
        "sample_count": len(rows),
        **complaints_meta,
        "sklearn_version": sklearn.__version__,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "limitations": (
            "Model baseline TF-IDF + Calibrated Linear SVM dilatih pada dataset awal terkurasi bahasa Indonesia "
            "(120 sampel klaim/hoaks + 100 sampel komentar keluhan YouTube). Bukan IndoBERT fine-tuned. "
            "Skor hoax_risk mengukur pola bahasa sensasional/clickbait, bukan bukti kebenaran fakta."
        ),
        "models": models_map,
    }

    registry_path = output_dir / "registry.json"
    registry_path.write_text(json.dumps(registry, indent=2, ensure_ascii=False), encoding="utf-8")
    return registry


def main() -> None:
    parser = argparse.ArgumentParser(description="Latih model NLP FactCheck AspirasiLens secara reproducible.")
    parser.add_argument("--dataset", type=Path, default=Path(__file__).resolve().parents[2] / "data" / "seed_claim_hoax_id.jsonl")
    parser.add_argument("--complaints-dataset", type=Path, default=Path(__file__).resolve().parents[2] / "data" / "seed_youtube_complaints_id.jsonl")
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[2] / "models")
    parser.add_argument("--dataset-version", type=str, default="seed-id-v1")
    args = parser.parse_args()

    result = train_and_register(
        args.dataset,
        args.output,
        args.dataset_version,
        complaints_dataset_path=args.complaints_dataset,
    )
    print(
        json.dumps(
            {
                "status": "trained",
                "model_version": result["model_version"],
                "sample_count": result["sample_count"],
                "complaints_sample_count": result.get("complaints_sample_count", 0),
                "claim_type_macro_f1": result["models"]["claim_type"]["metrics"]["holdout"]["macro_f1"],
                "hoax_risk_macro_f1": result["models"]["hoax_risk"]["metrics"]["holdout"]["macro_f1"],
                "comment_intent_macro_f1": result["models"].get("comment_intent", {}).get("metrics", {}).get("holdout", {}).get("macro_f1"),
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
