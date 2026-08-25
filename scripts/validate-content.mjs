import { readdir, readFile } from "node:fs/promises";
import { basename, extname, join, relative, resolve } from "node:path";
import matter from "gray-matter";
import { toString } from "mdast-util-to-string";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";

const answersDirectory = resolve(
  process.env.ANSWERS_DIR ?? "src/content/answers",
);

async function findAnswerFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return findAnswerFiles(path);
      return /\.mdx?$/.test(entry.name) ? [path] : [];
    }),
  );
  return files.flat();
}

const filePaths = await findAnswerFiles(answersDirectory);
const answers =
  /** @type {Array<Record<string, any> & { fileName: string; fileSlug: string; source: string }>} */ (
    await Promise.all(
      filePaths.map(async (filePath) => {
        const fileName = relative(answersDirectory, filePath);
        const source = await readFile(filePath, "utf8");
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
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;
const hasText = (value) => typeof value === "string" && value.trim().length > 0;

function parseDate(answer, field) {
  const value = answer[field];
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string" || !isoDatePattern.test(value)) {
    fail(answer, `${field} must be a valid YYYY-MM-DD date`);
    return undefined;
  }

  const date = new Date(`${value}T00:00:00Z`);
  if (
    Number.isNaN(date.valueOf()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    fail(answer, `${field} must be a valid YYYY-MM-DD date`);
    return undefined;
  }
  return date;
}

function countMermaidDiagrams(tree) {
  let count = 0;
  const visit = (node) => {
    if (node?.type === "code" && node.lang?.toLowerCase() === "mermaid")
      count++;
    for (const child of node?.children ?? []) visit(child);
  };
  visit(tree);
  return count;
}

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

  let bodyTree;
  try {
    bodyTree = unified().use(remarkParse).use(remarkMdx).parse(answer.source);
    if (!toString(bodyTree).trim())
      fail(answer, "Answer body must contain readable text");
  } catch (error) {
    fail(answer, `Answer body is not valid MDX: ${error.message}`);
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(answer.slug ?? ""))
    fail(answer, "slug must be lowercase kebab-case");
  if (answer.slug !== answer.fileSlug)
    fail(answer, `slug must match filename "${answer.fileSlug}"`);
  if (typeof answer.slug === "string") {
    if (slugs.has(answer.slug)) fail(answer, `duplicate slug "${answer.slug}"`);
    slugs.add(answer.slug);
  }

  const createdAt = parseDate(answer, "createdAt");
  const revisedAt = parseDate(answer, "revisedAt");
  const verifiedAt = parseDate(answer, "verifiedAt");
  const reviewBy = parseDate(answer, "reviewBy");
  if (createdAt && revisedAt && revisedAt < createdAt)
    fail(answer, "revisedAt must be no earlier than createdAt");
  const latestContentDate = revisedAt ?? createdAt;
  if (latestContentDate && verifiedAt && verifiedAt < latestContentDate)
    fail(answer, "verifiedAt must be no earlier than the latest content date");
  if (verifiedAt && reviewBy && reviewBy < verifiedAt)
    fail(answer, "reviewBy must be no earlier than verifiedAt");
  if (Boolean(answer.verifiedAt) !== Boolean(answer.reviewBy))
    fail(answer, "verifiedAt and reviewBy must be provided together");

  if (!["standard", "high"].includes(answer.factualRisk))
    fail(answer, "factualRisk must be standard or high");
  if (answer.sources !== undefined && !Array.isArray(answer.sources))
    fail(answer, "sources must be a list of Source Links");
  const sources = Array.isArray(answer.sources) ? answer.sources : [];
  const validSourceUrls = new Set();
  for (const source of sources) {
    try {
      const url = new URL(source.url);
      if (!["http:", "https:"].includes(url.protocol) || !hasText(source.title))
        throw new Error();
      validSourceUrls.add(url.href);
    } catch {
      fail(answer, "each Source Link requires a title and an HTTP(S) URL");
    }
  }
  if (answer.factualRisk === "high" && validSourceUrls.size < 2)
    fail(
      answer,
      "high factual risk requires at least two valid, distinct Source Links",
    );

  if (!["stable", "time-sensitive"].includes(answer.freshness))
    fail(answer, "freshness must be stable or time-sensitive");
  if (answer.freshness === "time-sensitive") {
    if (!answer.verifiedAt || !answer.reviewBy)
      fail(answer, "time-sensitive Answer requires verifiedAt and reviewBy");
  }

  const mermaidCount = bodyTree ? countMermaidDiagrams(bodyTree) : 0;
  if (answer.visuals !== undefined && !Array.isArray(answer.visuals))
    fail(answer, "visuals must be a list of Explanatory Visual metadata");
  const visuals = Array.isArray(answer.visuals) ? answer.visuals : [];
  if (mermaidCount !== visuals.length)
    fail(
      answer,
      "each Mermaid Explanatory Visual requires one visuals metadata entry",
    );
  for (const visual of visuals) {
    if (!hasText(visual.title) || !hasText(visual.description))
      fail(
        answer,
        "each Explanatory Visual requires title and equivalent text description",
      );
  }
}

for (const answer of answers) {
  if (answer.related !== undefined && !Array.isArray(answer.related)) {
    fail(answer, "related must be a list of stable Answer slugs");
    continue;
  }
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
