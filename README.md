# Prosto.Answers

Static Astro catalog of Russian-language Answers. MDX content is validated, built, browser-tested, and published through GitHub Pages.

## Local work

```sh
pnpm install
pnpm exec playwright install chromium
pnpm dev
```

Production checks:

```sh
pnpm check
pnpm test:acceptance
```

## Publishing an Answer

Add one `.mdx` file under `src/content/answers/`. Its filename and stable, lowercase kebab-case `slug` must match. Required metadata includes Question, `createdAt`, `freshness`, and `factualRisk`. Dates use `YYYY-MM-DD`; revision and verification dates cannot predate content, and `reviewBy` cannot predate verification. Time-sensitive Answers require both `verifiedAt` and `reviewBy`. High-risk Answers require at least two valid, distinct HTTP(S) Source Links.

Every `related` slug must resolve in the same publication. Give every Mermaid block one matching `visuals` entry with a title and equivalent text description. Mermaid renders to static SVG images during the build; no Mermaid runtime ships to Readers.

Git is the publication boundary. A push to `main` deploys only after content validation, typechecking, production build, and browser acceptance tests pass.
