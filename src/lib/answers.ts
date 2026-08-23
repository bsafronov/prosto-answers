import type { CollectionEntry } from "astro:content";
import { getCollection } from "astro:content";
import { toString } from "mdast-util-to-string";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";

export type AnswerEntry = CollectionEntry<"answers">;

export function newestFirst(a: AnswerEntry, b: AnswerEntry) {
  return b.data.createdAt.localeCompare(a.data.createdAt);
}

export async function getAnswers() {
  return (await getCollection("answers")).sort(newestFirst);
}

export function readableAnswerText(body: string) {
  const tree = unified().use(remarkParse).use(remarkMdx).parse(body);
  return toString(tree).replace(/\s+/g, " ").trim();
}

export function answerHref(slug: string) {
  return `/prosto-answers/answers/${slug}/`;
}
