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

Add one `.mdx` file under `src/content/answers/`. Its filename and `slug` must match. Required metadata includes Question, creation date, freshness, and Factual Risk. Related Answer slugs, evidence, dates, and Explanatory Visual descriptions are validated before Astro builds.

Git is the publication boundary. A push to `main` deploys only after content validation, typechecking, production build, and browser acceptance tests pass.
