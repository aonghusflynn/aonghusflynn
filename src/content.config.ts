import { defineCollection, type SchemaContext } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/** Content review decision; "todo" until a human sets it (see docs/SPEC.md). */
export const contentStatus = z.enum(["todo", "keep", "refresh", "merge", "archive"]);

/** Frontmatter as produced by scripts/export_wp.py and scripts/import_content.py. */
const schema = ({ image }: SchemaContext) =>
  z.object({
    title: z.string().min(1),
    slug: z.string().min(1),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    // May be empty in the export (e.g. Killiney Hill, Portfolio); T5 fills gaps.
    description: z.string().default(""),
    categories: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    heroImage: image().nullish(),
    // Alt text for heroImage; also used for og:image:alt and twitter:image:alt.
    heroAlt: z.string().default(""),
    originalUrl: z.url().optional(),
    // Old WordPress path that must keep resolving, e.g. /2019/01/13/rituals/
    permalink: z.string().regex(/^\/.*\/$/, "permalink must start and end with /"),
    status: contentStatus.default("todo"),
  });

const posts = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
  schema,
});

const pages = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/pages" }),
  schema,
});

export const collections = { posts, pages };
