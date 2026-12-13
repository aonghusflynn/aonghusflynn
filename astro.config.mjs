// @ts-check
import { readdirSync, readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import { proseImageSizes, wrapTables } from "./src/lib/markdown-plugins.ts";

/**
 * Paths that build as noindex and so stay out of the sitemap: archived posts
 * and category archives whose posts are all archived. Read straight from the
 * frontmatter because content collections are not available in the config.
 * Mirrors isArchived/categorySlug in src/lib/content.ts.
 */
function noindexPaths() {
  const dir = new URL("./src/content/posts/", import.meta.url);
  const field = (/** @type {string} */ fm, /** @type {string} */ key) =>
    fm.match(new RegExp(`^${key}:\\s*(.*)$`, "m"))?.[1].replace(/\s+#.*$/, "").trim() ?? "";
  const slug = (/** @type {string} */ name) =>
    name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const listedCats = new Set();
  const allCats = new Set();
  const paths = new Set();
  for (const file of readdirSync(dir).filter((f) => /\.mdx?$/.test(f))) {
    const fm = readFileSync(new URL(file, dir), "utf8").split(/^---$/m)[1] ?? "";
    const archived = JSON.parse(field(fm, "status") || '"todo"') === "archive";
    /** @type {string[]} */
    const cats = JSON.parse(field(fm, "categories") || "[]");
    for (const c of cats) {
      allCats.add(slug(c));
      if (!archived) listedCats.add(slug(c));
    }
    if (archived) paths.add(JSON.parse(field(fm, "permalink")));
  }
  for (const c of allCats) if (!listedCats.has(c)) paths.add(`/category/${c}/`);
  return paths;
}

const excluded = noindexPaths();

export default defineConfig({
  site: "https://www.aonghusflynn.com",
  trailingSlash: "always",
  output: "static",
  // Old WordPress URLs that moved. Static builds emit a meta-refresh page (200 in
  // `astro preview`); T5 adds real 301s for the same pairs in public/_redirects.
  redirects: {
    "/cv/": "/about/",
    "/privacy-policy-2/": "/privacy/",
    // WP nested Javascript under Web Development; the flat slug is canonical here.
    "/category/web-development/javascript/": "/category/javascript/",
    // Existed on WP with no posts.
    "/category/uncategorized/": "/blog/",
  },
  integrations: [
    sitemap({
      // Noindex pages stay out of the sitemap: styleguide, archived posts, empty categories.
      filter: (page) => {
        const path = new URL(page).pathname;
        return !path.startsWith("/styleguide/") && !excluded.has(path);
      },
    }),
  ],
  image: {
    // Markdown images get srcset too; sizes come from proseImageSizes.
    layout: "constrained",
  },
  markdown: {
    processor: satteri({ hastPlugins: [wrapTables, proseImageSizes] }),
    shikiConfig: {
      themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
    },
  },
});
