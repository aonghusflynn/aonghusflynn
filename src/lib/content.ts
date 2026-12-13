/**
 * Collection helpers shared by routes, the RSS feed and indexes.
 * Archived posts still build (old links keep working) but are noindex and
 * left out of every index, the feed and the sitemap (docs/SPEC.md "Content review").
 */
import { getCollection, getEntry, type CollectionEntry } from "astro:content";
import { SITE } from "./site";
import { formatDate } from "./format";

export type Post = CollectionEntry<"posts">;
export type Page = CollectionEntry<"pages">;

export const isArchived = (entry: Post | Page) => entry.data.status === "archive";

const newestFirst = (a: Post, b: Post) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf();

/** Every post, archived included, newest first. Use for routes only. */
export async function getAllPosts(): Promise<Post[]> {
  return (await getCollection("posts")).sort(newestFirst);
}

/** Posts that appear in indexes, the feed and the sitemap, newest first. */
export async function getListedPosts(): Promise<Post[]> {
  return (await getAllPosts()).filter((p) => !isArchived(p));
}

/** WordPress-compatible category slug, e.g. "Organic Digital Marketing" -> "organic-digital-marketing". */
export function categorySlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const categoryHref = (name: string) => `/category/${categorySlug(name)}/`;

export const categoryLinks = (names: string[]) =>
  names.map((name) => ({ name, href: categoryHref(name) }));

/** Every category used by any post (archived included), sorted by name. */
export async function getAllCategories(): Promise<{ name: string; slug: string }[]> {
  const names = new Set((await getAllPosts()).flatMap((p) => p.data.categories));
  return [...names]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ name, slug: categorySlug(name) }));
}

/** Path segments of a date-based permalink, for getStaticPaths. */
export function permalinkParams(permalink: string) {
  const m = permalink.match(/^\/(\d{4})\/(\d{2})\/(\d{2})\/([^/]+)\/$/);
  if (!m) throw new Error(`Post permalink is not /YYYY/MM/DD/slug/: ${permalink}`);
  const [, year, month, day, slug] = m;
  return { year, month, day, slug };
}

/**
 * Meta description. Uses frontmatter when set; otherwise a mechanical fallback
 * built from the first prose in the body, or the title and date. Not final copy:
 * T5 / content review replaces empty descriptions.
 */
export function describe(entry: Post | Page): string {
  if (entry.data.description.trim()) return entry.data.description.trim();
  const prose = (entry.body ?? "")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block && !/^(https?:\/\/\S+|!\[.*\]\(.*\)|<[^>]+>)$/.test(block))
    .map((block) =>
      block
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/<[^>]+>/g, "")
        .replace(/[*_`#>]/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .join(" ");
  if (prose) return prose.length > 155 ? `${prose.slice(0, 152).replace(/\s+\S*$/, "")}…` : prose;
  return `${entry.data.title}, by ${SITE.name}, ${formatDate(entry.data.pubDate)}.`;
}

/** A page from the pages collection by its WordPress slug; fails the build if missing. */
export async function getPage(slug: string): Promise<Page> {
  const page = await getEntry("pages", slug);
  if (!page) throw new Error(`Missing page "${slug}" in src/content/pages`);
  return page;
}
