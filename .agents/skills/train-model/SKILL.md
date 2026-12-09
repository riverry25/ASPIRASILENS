---
name: train-model
description: "Menyiapkan dataset berizin, melatih dan mengevaluasi model NLP/ML secara reproducible. Tidak digunakan saat fase audit awal."
---

# train-model

Baca AI_ML.md, SECURITY.md dan TESTING.md. Validasi izin sumber, redaksi, label guide, group dedup, split/seed dan dataset hash; jika tidak aman atau kurang data, stop dan laporkan. Bandingkan majority/rule/lexicon dan kandidat sesuai task; fit TF-IDF hanya train, tuning validation, test held out. Transformer preprocessing terpisah. Catat hardware, versions, commit, config, runtime, metrics per kelas dan confusion matrix; error analysis, model hash, reproducibility. Minta izin sebelum training mahal, external data transfer, dependency atau promosi model. Register candidate; gunakan model approved hanya setelah review. Tidak mengarang metrik, fallback diberi label.

## Output
Laporkan tindakan, bukti, hasil tes atau NOT RUN, risiko, blocker, dan rekomendasi berikutnya. Patuhi AGENTS.md dan berhenti pada approval gate.
