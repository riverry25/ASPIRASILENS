# Pattern catalog: editing signals, not an AI detector

This catalog preserves the supplied Claude skill's 50-pattern structure. Its taxonomy is based in part on Wikipedia's community-maintained advice page, “Signs of AI writing”. The Indonesian adaptations and additional editing notes are retained as a practical bilingual layer. The Wikipedia page is not an official authorship test or a universal rulebook.

**How to use:** look for clusters and context. One em dash, one formal word, or one transition does not establish AI authorship. Fix a pattern only when it weakens accuracy, clarity, credibility, or fit for the genre.

## A. Content and tone

1. **Inflated significance.** Examples: “stands as a testament”, “plays a pivotal role”, “marks a turning point”, “menjadi bukti nyata”, “memainkan peran penting”. Replace with the concrete event, function, or evidence. Keep significance claims when a source supports them.
2. **Overstated notability or media coverage.** Long lists of outlets, “widely recognized”, “featured by leading media”, or “menjadi sorotan berbagai media” without explaining what the coverage says. Summarize relevant reporting and cite it.
3. **Shallow analysis tails.** Clauses such as “highlighting its importance”, “underscoring the impact”, “yang menegaskan pentingnya”, “sehingga mencerminkan...”. Delete or turn into a separate, specific, supported claim.
4. **Promotional or brochure tone.** “Nestled in the heart”, “breathtaking”, “vibrant”, “groundbreaking”, “surga tersembunyi”, “perpaduan harmonis”. Describe what the subject is, where it is, what it does, and what can be verified.
5. **Vague attribution and inflated consensus.** “Experts say”, “observers note”, “researchers agree”, “menurut para ahli” without named sources. Name the actual author or organization and cite the source.
6. **Formulaic challenges-and-future ending.** A predictable paragraph praising a subject, listing generic challenges, then forecasting a bright future. Keep only documented challenges and relevant future work.
7. **Treating a title as a real-world entity.** For example, defining “List of X” as if the list itself were a real-world organization. Introduce the actual subject.
8. **Invented rules or shortcuts.** Fake policy names, citation shortcuts, non-existent standards, or made-up platform rules. Verify every named rule before using it.

## B. Vocabulary and grammar

9. **Clusters of stock AI vocabulary.** English examples: delve, pivotal, crucial, landscape, tapestry, testament, vibrant, bolster, foster, underscore, showcase, intricate, valuable insights. Indonesian examples: menyelami, lanskap (figurative), permadani/jalinan, menyoroti, menggarisbawahi, krusial, holistik, komprehensif, sinergi. These are not banned words; repeated clusters and vague use are the issue. Prefer the actual field, action, evidence, or finding.
10. **Avoiding plain “is”, “are”, “has”.** Roundabout forms such as “serves as”, “stands as”, “boasts”, “features”, “memiliki peran sebagai”. Use “is/has” or “adalah/memiliki” when they fit.
11. **Negative parallelism.** “Not only X but also Y”, “not X but Y”, “bukan sekadar... melainkan...”, “tidak hanya... tetapi juga...”. Use when the contrast is meaningful; otherwise state the point directly.
12. **Reflexive rule of three.** Three adjectives or nouns added for rhetorical completeness (“innovative, scalable, user-friendly”; “cepat, tepat, dan efisien”). Keep only the items that carry meaning.
13. **Synonym cycling.** Renaming the same subject every sentence (“the city”, “the metropolis”, “the urban hub”; “aplikasi”, “platform”, “sistem” when they mean the same thing). Repeat the clearest term.

## C. Formatting and style

14. **Title Case headings everywhere.** Prefer the capitalization style required by the target language or style guide; sentence case is often suitable.
15. **Scattered bold.** Bold words throughout ordinary paragraphs without a clear scanning purpose. Reserve emphasis for navigation or essential information.
16. **Label-explanation lists everywhere.** Repeated “**Label:** explanation” formatting. Use prose when ideas connect; keep labels for reference material and scannable settings.
17. **Decorative emoji.** Emoji headings or bullets where the target format does not call for them.
18. **Frequent em dashes.** Replace some with commas, parentheses, colons, or separate sentences when that improves flow. An occasional em dash is normal.
19. **Tiny comparison tables.** Tables with only two or three simple facts that read better as a sentence. Retain tables when they improve comparison or scanning.
20. **Inconsistent curly and straight quotes.** Follow the target's typography and use it consistently. Curly quotes alone are not evidence of AI.
21. **A “Subject:” line outside an email.** Remove it from formats where it does not belong.
22. **Skipped heading levels.** Use a logical hierarchy.
23. **Horizontal rules before every heading.** Remove decorative separators when headings already provide structure.

## D. Chatbot leftovers

24. **Talking to the requester inside the deliverable.** “Certainly!”, “Great question”, “I hope this helps”, “Let me know if...”, “Tentu!”, “Semoga membantu!”, “Apakah Anda ingin saya...”. Remove unless the deliverable is itself a conversational reply.
25. **Knowledge-cutoff disclaimers and speculative gap-filling.** “As of my last update”, “based on available information” followed by guesses, “tidak banyak informasi yang tersedia” followed by speculation. State what is known and what remains unverified.
26. **Unfilled placeholders.** `[Name]`, `[Insert X]`, `2025-XX-XX`, `PASTE_URL_HERE`. Fill only from real information; otherwise identify the missing input outside the final deliverable or leave an explicit placeholder only when the user requested a template.

## E. Markup and tool artifacts

27. **Markdown in a format that does not render it.** For example, Markdown syntax pasted into plain-text email, wikitext, or a field that expects HTML.
28. **Broken markup or template code.** Repair only after confirming the target syntax.
29. **Search-result placeholders.** Internal tokens such as `turn0search0`, `turn0image0`, or other temporary retrieval references left in a final document.
30. **Citation-system artifacts.** Internal citation tokens, broken reference handles, or tool-specific tags that are not valid in the target document.
31. **Stray JSON after prose.** Structured metadata accidentally appended to a sentence.
32. **Invalid categories or tags.** Non-existent or renamed categories in a wiki or CMS.
33. **Non-existent templates or parameters.** Verify the current target system's template documentation.

## F. Citation problems

34. **Dead links.** Open links before relying on them. If not checked, say so.
35. **Invalid ISBN or DOI.** Verify that identifiers resolve and pass basic format checks.
36. **DOI points to a different paper.** Compare title, authors, publication, and year.
37. **Book citations without pinpoint support.** Add a page or section when the claim requires it; do not invent page numbers.
38. **Broken or odd reference formatting.** Follow the target citation style and ensure references resolve.
39. **Tracking parameters in URLs.** Remove unnecessary tracking query parameters from clean reference links.
40. **Unused references.** Remove bibliography entries not cited in the text, unless the required style explicitly includes further reading.

## G. Editing behavior

41. **Sudden style shift.** A passage abruptly changes dialect, spelling, formality, or complexity. Preserve the author's established variety.
42. **Overlong formal edit summaries.** Describe changes briefly and specifically.
43. **“Note to reviewer” self-justification.** Do not add claims that the text meets standards; let the content demonstrate quality.
44. **Unneeded status or maintenance templates.** Add them only when the platform and situation require them.
45. **Many quick, bland edits.** This may be a review clue in an editing history, not evidence by itself. Focus on the quality and rationale of changes.

## H. Older-model or generic assistant habits

46. **Didactic disclaimers.** “It is important to note”, “it is worth mentioning”, “penting untuk dicatat”. Keep only when the qualification matters.
47. **Unneeded section summaries.** “In conclusion”, “overall”, “secara keseluruhan”, “pada akhirnya” when the text has already made its point. Retain a conclusion when the genre requires one.
48. **Generic refusal language in a deliverable.** Remove assistant meta-language from the document; do not remove necessary safety, legal, or ethical qualifications.
49. **Abrupt cut-offs.** Complete or remove unfinished sentences.
50. **Incorrect access dates.** Use the actual access date required by the citation style; do not copy stale dates.

## Indonesian-specific patterns and checks

- Stock openings: “Di era digital yang serba cepat ini...”, “Dalam dunia yang terus berkembang...”, “Tidak dapat dipungkiri bahwa...”, “Seiring perkembangan zaman...”.
- Light-verb and nominalization overload: “melakukan pengujian terhadap” → “menguji”; “melakukan analisis terhadap” → “menganalisis”; “memberikan dukungan kepada” → “mendukung”, when meaning is unchanged.
- English calques: “di mana” used as a relative pronoun; “yang mana” used where “yang” is enough; “memainkan peran” where “berperan” is more direct.
- “Merupakan” used repeatedly where “adalah” or a direct verb would be simpler.
- Paragraphs that all begin with the same connector.
- Identical sentence lengths or mechanically short sentences.
- Forced three-part lists and figurative closing lines.
- A short text forced into a formal introduction/body/conclusion structure.

## Don't overcorrect

- Do not remove a phrase merely because it appears in this list.
- Do not replace every “crucial” with “important”, every em dash with a semicolon, or every “merupakan” with “adalah”.
- Do not strip formal language from academic, legal, policy, or technical writing when the genre requires it.
- Do not treat missing citations, formal vocabulary, perfect grammar, or a well-structured paragraph as proof of AI use.
- Do not insert errors, slang, personal anecdotes, or fake specificity.
