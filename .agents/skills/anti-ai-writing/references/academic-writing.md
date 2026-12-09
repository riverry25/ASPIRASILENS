# Academic writing safeguards

Apply this reference whenever editing a thesis, proposal, journal article, literature review, assignment, lab report, or research documentation.

## Preserve the research record

Do not alter or invent:
- research title, questions, objectives, hypotheses, scope, variables, or operational definitions;
- dataset source, sample count, class labels, inclusion/exclusion criteria, and data split;
- preprocessing steps and their order, model architecture, hyperparameters, training setup, and random seeds;
- results, tables, figures, metric values, confidence intervals, statistical tests, and limitations;
- author names, publication years, DOI, URLs, page numbers, or citation content.

If details conflict across a paper, notebook, or user notes, flag the conflict. Do not silently choose one.

## Separate evidence from interpretation

Use wording that matches the evidence:
- **Observed:** “The test accuracy was 91.2%.”
- **Interpretation:** “This result suggests that the model classified the test samples well under this split.”
- **Unsupported overclaim:** “The model is the best and highly reliable.”

Do not claim causation from a simple association. Do not claim generalization from one test set. Do not claim statistical significance without a suitable test and result.

## Literature review

- Group papers by research question, method, dataset, finding, or limitation rather than summarizing one paper per paragraph mechanically.
- Distinguish the original authors' findings from the current writer's interpretation.
- Do not invent a research gap. Show what the reviewed studies did and what remains unaddressed in the defined scope.
- Do not describe a paper as “proving” a broad claim when it reports a limited experiment.
- Avoid unsupported statements such as “many studies”, “most researchers”, or “there is no research” unless the search method and evidence support them.
- Preserve disagreements and differences between studies.

## Methods and reproducibility

Describe what was actually done, in a sequence another person could follow. Do not convert a proposed method into a completed method. Make clear whether a parameter is fixed, tuned, default, or unknown. If a notebook is the source of truth, check it before rewriting claims about implementation.

## Results and discussion

- Report exact values and units.
- Explain what the metric measures in the context of the task.
- Compare models only under comparable data splits and evaluation conditions.
- Do not infer an improvement from a tiny difference without uncertainty or statistical support.
- Discuss errors and limitations, not only the strongest result.
- Keep the discussion connected to the research question.

## Beginner-friendly academic writing

When the user wants simpler wording:
- Explain unfamiliar terms briefly at first use.
- Prefer short explanations over unnecessary equations.
- Keep equations only when they are needed to reproduce or understand the method.
- Do not remove the technical name of a method or metric.
- Use examples only when they are accurate and clearly illustrative.
- Keep the writing academically appropriate without making it needlessly difficult.

## Citations and academic integrity

- Never fabricate references or DOI strings.
- When browsing is available, verify the title, author list, year, venue, and DOI against a reliable source.
- When source access is unavailable, label the reference as unverified rather than presenting it as checked.
- Keep citations close to the claims they support.
- Follow the requested style (APA, IEEE, Vancouver, etc.) consistently.
- Follow institutional and journal rules on AI assistance and disclosure.
