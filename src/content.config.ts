import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import {
  hasText,
  isFactualRisk,
  isFreshness,
  isHttpUrl,
  isIsoDate,
  isSlug,
} from "./lib/content-metadata.js";

const sourceLink = z.object({
  title: z.string().refine(hasText),
  url: z
    .string()
    .refine(isHttpUrl, { message: "Source Link URL must use HTTP(S)" }),
});

const explanatoryVisual = z.object({
  title: z.string().refine(hasText),
  description: z.string().refine(hasText),
});

const answers = defineCollection({
  loader: glob({ base: "./src/content/answers", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    slug: z.string().refine(isSlug),
    question: z.string().refine(hasText),
    createdAt: z.string().refine(isIsoDate),
    revisedAt: z.string().refine(isIsoDate).optional(),
    freshness: z.string().refine(isFreshness),
    verifiedAt: z.string().refine(isIsoDate).optional(),
    reviewBy: z.string().refine(isIsoDate).optional(),
    factualRisk: z.string().refine(isFactualRisk),
    related: z.array(z.string()).default([]),
    sources: z.array(sourceLink).default([]),
    visuals: z.array(explanatoryVisual).default([]),
  }),
});

export const collections = { answers };
