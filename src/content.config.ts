import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const sourceLink = z.object({
  title: z.string().trim().min(1),
  url: z
    .url()
    .refine((url) => ["http:", "https:"].includes(new URL(url).protocol), {
      message: "Source Link URL must use HTTP(S)",
    }),
});

const explanatoryVisual = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
});

const answers = defineCollection({
  loader: glob({ base: "./src/content/answers", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    question: z.string().trim().min(1),
    createdAt: z.iso.date(),
    revisedAt: z.iso.date().optional(),
    freshness: z.enum(["stable", "time-sensitive"]),
    verifiedAt: z.iso.date().optional(),
    reviewBy: z.iso.date().optional(),
    factualRisk: z.enum(["standard", "high"]),
    related: z.array(z.string()).default([]),
    sources: z.array(sourceLink).default([]),
    visuals: z.array(explanatoryVisual).default([]),
  }),
});

export const collections = { answers };
