import { readdir, readFile } from "node:fs/promises";
import { basename, extname, resolve } from "node:path";
import matter from "gray-matter";
import { toString } from "mdast-util-to-string";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";

const answersDirectory = resolve(
  process.env.ANSWERS_DIR ?? "src/content/answers",
);
const fileNames = (await readdir(answersDirectory)).filter((name) =>
  /\.mdx?$/.test(name),
);
const answers =
  /** @type {Array<Record<string, any> & { fileName: string; fileSlug: string; source: string }>} */ (
    await Promise.all(
      fileNames.map(async (fileName) => {
        const source = await readFile(
          resolve(answersDirectory, fileName),
          "utf8",
        );
        const parsed = matter(source);
        return {
          fileName,
          fileSlug: basename(fileName, extname(fileName)),
          source: parsed.content,
          ...parsed.data,
        };
      }),
    )
  );

const errors = [];
const fail = (answer, message) => errors.push(`${answer.fileName}: ${message}`);
const slugs = new Set();

for (const answer of answers) {
  for (const field of [
    "slug",
    "question",
    "createdAt",
    "factualRisk",
    "freshness",
  ]) {
    if (!answer[field]) fail(answer, `missing required field "${field}"`);
  }

  const bodyTree = unified()
    .use(remarkParse)
    .use(remarkMdx)
    .parse(answer.source);
  if (!toString(bodyTree).trim())
    fail(answer, "Answer body must contain readable text");

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(answer.slug ?? ""))
    fail(answer, "slug must be lowercase kebab-case");
  if (answer.slug !== answer.fileSlug)
    fail(answer, `slug must match filename "${answer.fileSlug}"`);
  if (slugs.has(answer.slug)) fail(answer, `duplicate slug "${answer.slug}"`);
  slugs.add(answer.slug);

  const createdAt = new Date(`${answer.createdAt}T00:00:00Z`);
  const revisedAt = answer.revisedAt
    ? new Date(`${answer.revisedAt}T00:00:00Z`)
    : undefined;
  if (Number.isNaN(createdAt.valueOf()))
    fail(answer, "createdAt must be a valid date");
  if (
    revisedAt &&
    (Number.isNaN(revisedAt.valueOf()) || revisedAt < createdAt)
  ) {
    fail(answer, "revisedAt must be valid and no earlier than createdAt");
  }

  if (!["standard", "high"].includes(answer.factualRisk))
    fail(answer, "factualRisk must be standard or high");
  const sources = Array.isArray(answer.sources) ? answer.sources : [];
  if (answer.factualRisk === "high" && sources.length < 2)
    fail(answer, "high factual risk requires at least two Source Links");
  for (const source of sources) {
    try {
      const url = new URL(source.url);
      if (!["http:", "https:"].includes(url.protocol) || !source.title)
        throw new Error();
    } catch {
      fail(answer, "each Source Link requires a title and an HTTP(S) URL");
    }
  }

  if (!["stable", "time-sensitive"].includes(answer.freshness))
    fail(answer, "freshness must be stable or time-sensitive");
  if (answer.freshness === "time-sensitive") {
    if (!answer.verifiedAt || !answer.reviewBy)
      fail(answer, "time-sensitive Answer requires verifiedAt and reviewBy");
    const verifiedAt = new Date(`${answer.verifiedAt}T00:00:00Z`);
    const reviewBy = new Date(`${answer.reviewBy}T00:00:00Z`);
    if (
      Number.isNaN(verifiedAt.valueOf()) ||
      Number.isNaN(reviewBy.valueOf()) ||
      reviewBy < verifiedAt
    ) {
      fail(answer, "reviewBy must be a valid date no earlier than verifiedAt");
    }
  }

  const mermaidCount = (answer.source.match(/```mermaid\b/g) ?? []).length;
  const visuals = Array.isArray(answer.visuals) ? answer.visuals : [];
  if (mermaidCount !== visuals.length)
    fail(
      answer,
      "each Mermaid Explanatory Visual requires one visuals metadata entry",
    );
  for (const visual of visuals) {
    if (!visual.title || !visual.description)
      fail(
        answer,
        "each Explanatory Visual requires title and equivalent text description",
      );
  }
}

for (const answer of answers) {
  for (const relatedSlug of answer.related ?? []) {
    if (!slugs.has(relatedSlug))
      fail(answer, `Related Answer "${relatedSlug}" does not resolve`);
  }
}

if (errors.length) {
  console.error(
    `Content validation failed:\n${errors.map((error) => `- ${error}`).join("\n")}`,
  );
  process.exit(1);
}

console.log(`Validated ${answers.length} Answers.`);
