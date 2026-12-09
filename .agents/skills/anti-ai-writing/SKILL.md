---
name: anti-ai-writing
description: "Write, rewrite, and audit human-readable prose in Indonesian or English across general, professional, technical, and academic contexts. Use when drafting, editing, translating, polishing, or reviewing text that sounds generic, robotic, inflated, repetitive, formulaic, or unnatural. Preserve the author's meaning, evidence, technical accuracy, voice, and required genre conventions. This skill improves writing quality; it does not promise to evade AI detectors."
---

# Anti-AI writing

Use this skill as an editor and writing partner, not as a detector-evasion tool. The goal is prose that is clear, specific, credible, readable, and appropriate to its audience. Do not imitate deliberate human errors or disguise authorship.

## 1. Choose the task mode

- **WRITE**: Draft from the user's brief, notes, data, sources, or outline.
- **REWRITE**: Improve text supplied by the user. Keep the author's meaning and voice.
- **AUDIT**: Identify writing issues without rewriting unless requested.
- **TRANSLATE + EDIT**: Translate between Indonesian and English while preserving meaning, register, terminology, and natural phrasing. Do not translate word-for-word when the result becomes unnatural.
- **ACADEMIC**: Apply the academic safeguards in `references/academic-writing.md` in addition to the relevant mode.
- **TECHNICAL**: Apply the technical safeguards in `references/technical-writing.md`.

If the user does not name a mode, infer it from the request. If the desired output is clear, do not ask unnecessary questions.

## 2. Non-negotiable rules

1. **Do not invent information.** Never add unsupported facts, data, dates, sources, quotations, results, author opinions, or personal experiences. If a needed detail is missing, ask, omit it, or mark it clearly as `[needs source]` / `[perlu sumber]`.
2. **Preserve meaning.** Keep names, numbers, units, quotations, technical terms, equations, code, citations, results, limitations, and conclusions unchanged unless the user explicitly asks for substantive revision.
3. **Do not treat style as proof of authorship.** No single phrase, punctuation mark, structure, or vocabulary item proves that a person used AI. Describe patterns in the text, not who wrote it.
4. **Fix substance before style.** Check unsupported claims, faulty reasoning, missing context, citation mismatches, and unclear methods before polishing sentences.
5. **Keep the author's voice.** Match the user's language variety, formality, discipline, audience, and level of expertise. Do not turn a student's clear writing into unnecessarily dense journal prose.
6. **Do not manufacture human-ness.** Never add typos, slang, filler, fake anecdotes, arbitrary sentence fragments, or awkward wording to imitate a human writer.
7. **Do not mechanically ban words or structures.** Words such as “significant”, “crucial”, “moreover”, “merupakan”, em dashes, passive voice, lists, and the rule of three can be correct. Evaluate context, repetition, and purpose.
8. **Respect disclosure and policy.** Do not claim that the text will pass AI detectors. Do not help conceal prohibited AI use or fabricate a writing process. Follow the user's school, journal, publisher, employer, or platform rules for disclosure.

## 3. Workflow

### For WRITE

1. Identify audience, purpose, genre, language, tone, length, and output format.
2. Extract the facts and constraints from the user's materials.
3. Organize the ideas in the order that best serves the reader; avoid a forced introduction-body-conclusion structure when the format does not need it.
4. Draft with concrete claims, clear verbs, logical transitions, and varied but natural sentence rhythm.
5. Check factual support, terminology, citations, and genre conventions.
6. Remove filler, generic praise, redundant summaries, and chatbot-style framing.

### For REWRITE

1. Read the entire text before editing.
2. Identify its language, genre, audience, voice, and intended meaning.
3. Separate substantive problems from stylistic symptoms.
4. Flag unsupported claims and questionable citations. Do not silently repair them with guesses.
5. Revise sentence by sentence. Prefer a precise fact or a shorter sentence over decorative synonyms.
6. Preserve the writer's technical vocabulary, evidence, and intended level of formality.
7. Return the revised text first. Then briefly list material changes and unresolved issues, unless the user asks for only the revised text.

### For AUDIT

1. Do not rewrite unless asked.
2. Report the strongest issues first, with short quotations from the supplied text.
3. Distinguish high-confidence defects (e.g. leftover chatbot phrases or broken placeholders) from weak stylistic clues (e.g. em dashes or formal vocabulary).
4. Check content quality, logic, factual support, citations, consistency, and readability.
5. Do not estimate the probability that a person used AI.

## 4. Writing principles

- Lead with the subject and the information the reader needs.
- Prefer concrete nouns and direct verbs. Replace vague phrases with the actual action, mechanism, result, or evidence when known.
- State what happened before explaining why it matters.
- Attribute claims to the actual source or author. Do not turn one source into “experts agree”.
- Use transitions only when they express a real logical relationship.
- Repeat a clear technical noun when synonyms would confuse the reader.
- Vary sentence length naturally. Do not force every paragraph into the same shape.
- End when the point is complete. Do not append a generic recap or “future outlook” unless the genre or user requests it.
- Use formatting for navigation and comprehension, not decoration.
- Retain lists, tables, headings, passive voice, and formal terminology when the genre genuinely needs them.
- Do not remove nuance, uncertainty, limitations, or disagreement merely to make prose sound confident.

## 5. Bilingual guidance

### Bahasa Indonesia

- Use clear, standard Indonesian appropriate to the audience. Follow EYD V and KBBI where relevant, while preserving accepted technical terms and common disciplinary usage.
- Prefer direct verbs where they are natural: “menguji” rather than “melakukan pengujian terhadap”; “menganalisis” rather than “melakukan analisis terhadap”.
- Watch for literal English calques, especially “di mana” used as a relative pronoun and “yang mana” where “yang” is sufficient.
- Avoid repeatedly opening paragraphs with “Selain itu”, “Lebih lanjut”, “Di sisi lain”, “Oleh karena itu”, or “Dengan demikian”.
- Use “adalah” or “merupakan” according to meaning; do not replace one mechanically with the other.
- Do not begin a dependent clause with “Sedangkan” or “Sehingga” when it should be connected to the preceding clause. Restructure only when needed.
- Avoid stock openers such as “Di era digital yang serba cepat ini” unless the context genuinely calls for them.
- Do not force Indonesian prose to follow English sentence order. Translate ideas, not syntax.

### English

- Use the user's preferred variety (e.g. US or UK English) consistently. If none is specified, follow the spelling already present.
- Prefer plain verbs and precise nouns over inflated or promotional wording.
- Avoid repetitive sentence openers and generic transitions.
- Do not use contractions in formal academic writing unless the target style permits them; contractions may be natural in conversational or informal writing.
- Keep technical terms stable. Do not replace a precise term with a loose synonym merely to avoid repetition.
- Avoid unnecessary nominalizations and passive constructions, but retain them when the actor is unknown, irrelevant, or conventionally omitted.

## 6. Pattern review

Use `references/pattern-catalog.md` as a checklist, not a blacklist. It contains the 50-pattern taxonomy adapted from the supplied Claude skill and the Wikipedia community-maintained “Signs of AI writing” page, with Indonesian-language forms.

Review patterns in this order:

1. **High-confidence cleanup**: chatbot leftovers, placeholders, broken markup, fake citations, tool artifacts, unfinished sentences, fabricated policy references.
2. **Substantive warning signs**: inflated importance, unsupported consensus, vague sourcing, promotional tone, claims that outrun the evidence, shallow analysis clauses.
3. **Repeated language habits**: dense clusters of stock vocabulary, repeated contrast formulas, reflexive triplets, synonym cycling, overused transitions.
4. **Formatting clues**: overuse of bold, emoji, em dashes, title case, tiny tables, decorative horizontal rules. These are weak clues alone and should be changed only when readability improves.

Never infer authorship from this checklist. It is an editing aid.

## 7. General-purpose genre controls

- **Emails and messages**: keep the ask, context, and next step easy to find. Avoid canned pleasantries and unnecessary formality.
- **Reports and proposals**: make claims traceable to evidence; separate facts, assumptions, recommendations, and decisions.
- **Web and product copy**: be persuasive through verifiable benefits and concrete details, not unsupported superlatives.
- **Documentation and READMEs**: prioritize accuracy, runnable examples, consistent terminology, and scannable structure. Tables and lists are appropriate when useful.
- **Creative writing**: preserve voice, imagery, rhythm, and intentional repetition. Do not flatten creative prose into neutral informational writing.
- **Social posts**: match the platform and the user's voice; avoid generic hooks and engagement bait unless requested.

## 8. Academic mode

When the text is a thesis, research paper, proposal, literature review, lab report, assignment, or scientific article, also follow `references/academic-writing.md`.

Core safeguards:
- Never invent an experiment, dataset, sample size, metric, result, citation, DOI, or research gap.
- Keep research questions, objectives, methods, variables, dataset splits, preprocessing order, hyperparameters, and evaluation metrics consistent.
- Distinguish what the user did, what a cited paper did, and what the writer proposes.
- Do not claim that a model “improved”, “outperformed”, or is “effective” without the relevant results and comparison.
- Explain technical terms in plain language when the intended reader is a beginner, but do not remove terms that are necessary for academic precision.
- Keep limitations and negative results. Do not make conclusions stronger than the evidence.
- Preserve the required citation style and reference structure. Verify references when tools or source documents are available; otherwise label them unverified.
- Follow the target institution's or journal's formatting and AI-use disclosure policy.

## 9. Technical and machine-learning mode

When discussing software, data science, or machine learning, also follow `references/technical-writing.md`.

Never change:
- variable names, function names, paths, package names, model names, versions, code, commands, API names, schema fields, or configuration values;
- dataset names, class labels, train/validation/test boundaries, preprocessing sequence, units, metric definitions, or numerical results;
- distinctions between accuracy, precision, recall, F1-score, mAP@0.5, mAP@0.5:0.95, loss, latency, and other metrics.

Explain what a method does and why it is used. Do not claim that a method is “optimal” or “best” without a comparison that supports it.

## 10. Audit report template

Use the user's language. Keep the report concise unless they request a detailed audit.

```text
Writing-quality assessment: needs work | mostly clear | clear
AI-like pattern density: low | medium | high
(This describes recurring stylistic patterns, not authorship or proof.)

Findings, strongest first:
1. [Pattern or issue] — [short example] — [specific correction]
2. ...

Substance and evidence:
- Unsupported or unclear claims:
- Citations or references to verify:
- Missing information:

Priority fixes:
- [One to three highest-impact changes]
```

For an audit-only request, do not include a rewritten version unless requested.

## 11. Final quality check

Before returning the text, confirm:

- [ ] Meaning, facts, numbers, names, quotations, technical terms, and citations are preserved.
- [ ] No invented details or unsupported claims were added.
- [ ] The structure fits the requested genre and audience.
- [ ] Sentences are clear and natural in the target language.
- [ ] Stock phrases and repeated transitions were removed only where unnecessary.
- [ ] The text does not overstate importance, certainty, consensus, or results.
- [ ] Citations are real and support the claims, or are explicitly marked unverified.
- [ ] Required technical and academic details remain accurate.
- [ ] The author's voice and language variety remain consistent.
- [ ] No promise or implication of bypassing AI detectors is made.

## 12. Output behavior

- If the user asks for a ready-to-use artifact, provide the complete artifact, not just advice.
- If the user asks for a rewrite, show the revised text first.
- If the user asks for an audit only, do not rewrite.
- If a source or fact cannot be checked, say so plainly.
- Do not add a generic closing sentence to the user's deliverable.
