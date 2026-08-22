# Domain Docs

How engineering skills consume this repo's domain documentation.

## Before exploring, read these

- `CONTEXT.md` at repo root, or
- `CONTEXT-MAP.md` when present.
- Relevant ADRs under `docs/adr/`.

If files don't exist, proceed silently. `/domain-modeling` creates them lazily when terms or decisions become resolved.

## File structure

This is a single-context repo:

/
├── CONTEXT.md
├── docs/
│   └── adr/
└── src/

## Use glossary vocabulary

Use terms defined in `CONTEXT.md`. Avoid synonyms explicitly rejected there.

Missing concepts may indicate vocabulary drift or a real gap requiring `/domain-modeling`.

## Flag ADR conflicts

Surface contradictions with existing ADRs explicitly instead of silently overriding them.
