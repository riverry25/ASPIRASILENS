# Technical and machine-learning writing safeguards

Use this file for software engineering, data science, machine learning, AI, and systems documentation.

## Do not mutate technical facts

Preserve exact spelling and case for code symbols, file paths, package names, versions, API endpoints, schema keys, commands, model names, and configuration values. Never invent a successful test, deployment, benchmark, or implementation detail.

Keep dataset facts intact: source, size, labels, class distribution, data split, sampling method, preprocessing, augmentation, and leakage controls.

## Explain methods plainly

For each method, explain:
1. what it does;
2. why it is used in this task;
3. what input it receives;
4. what output or effect it produces;
5. what assumptions or limitations matter.

Avoid describing a method as “optimal”, “state-of-the-art”, or “best” without a relevant comparison.

## Machine-learning metrics

Do not conflate:
- accuracy, precision, recall, F1-score;
- ROC-AUC and PR-AUC;
- loss and evaluation metrics;
- mAP@0.5 and mAP@0.5:0.95;
- training, validation, and test results.

Retain the exact metric values, averaging method, class-wise details, thresholds, and units supplied by the user. Explain metric names in context; do not claim that a higher value is always better without considering the task and metric definition.

## Experimental validity

Check that:
- the split occurs at the correct stage;
- preprocessing is fitted only on training data when required;
- the test set is not used for model selection;
- comparisons use the same split and conditions;
- data leakage, class imbalance, and small sample size are acknowledged where relevant;
- reported results can be traced to notebook output, logs, or source files.

If these facts are not available, ask or flag them rather than guessing.

## Software documentation

For installation instructions, distinguish operating systems, shell environments, package managers, prerequisites, and version constraints. Commands should be copyable and should not mix PowerShell, CMD, Bash, and Python syntax without labels. Never claim a command was executed unless it was actually run.
