# Anti-AI Writing Skill

Bilingual writing-quality skill for Antigravity and an instruction pack that can be adapted to ChatGPT.

## What's included

- `SKILL.md` — main Antigravity skill entry point.
- `references/pattern-catalog.md` — 50 editing patterns and Indonesian-specific checks.
- `references/academic-writing.md` — safeguards for thesis, papers, proposals, and assignments.
- `references/technical-writing.md` — safeguards for software and machine-learning writing.
- `CHATGPT-INSTRUCTIONS.md` — paste-ready instructions for a ChatGPT Project or Custom GPT.
- `examples/` — reserved for future examples.

## Install in Antigravity

1. Extract the ZIP.
2. Copy the complete `anti-ai-writing-skill` folder into the skills directory recognized by your Antigravity installation.
3. Keep `SKILL.md` at the root of that folder. Do not move it into `references`.
4. Restart or refresh Antigravity if it does not detect the skill.
5. Test with a short Indonesian paragraph and an English paragraph. Ask it to audit first, then rewrite.

Example folder structure:

```text
anti-ai-writing-skill/
├── SKILL.md
├── CHATGPT-INSTRUCTIONS.md
├── references/
│   ├── pattern-catalog.md
│   ├── academic-writing.md
│   └── technical-writing.md
└── examples/
```

If your Antigravity installation uses a different skill directory, use its current skill discovery documentation rather than assuming a fixed path.

## Use in ChatGPT

ChatGPT does not necessarily load an Antigravity `SKILL.md` as an installable skill. Use the supported instruction surfaces available in your account:

1. Create a ChatGPT Project.
2. Paste `CHATGPT-INSTRUCTIONS.md` into Project instructions.
3. Upload the three Markdown files from `references/` as Project files.
4. Start a conversation inside that Project and ask for an audit, rewrite, or new draft.

A Custom GPT can use the same instructions and Knowledge files if GPT creation is available to your account.

For a one-off conversation, upload the Markdown files and tell ChatGPT to follow them for that task.

## Design principles

This skill combines the supplied Claude `skill-anti-ai.md` (including its 50-pattern catalog and Indonesian-language adaptations) with a researched check of the Wikipedia community-maintained “Signs of AI writing” resource and academic research about detector limitations. The main skill expands the source into universal + academic + technical modes.

The Wikipedia resource is community-maintained advice, not an official AI-authorship test. Its patterns are treated as editorial signals, not a checklist for determining who wrote a passage.

## Important limitation

This package is designed to improve clarity, specificity, accuracy, and voice. It does not guarantee a particular AI-detector score and must not be used to conceal AI assistance where disclosure is required.
