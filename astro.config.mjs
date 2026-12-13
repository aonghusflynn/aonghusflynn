// @ts-check
import { readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import { proseImageSizes, wrapTables } from "./src/lib/markdown-plugins.ts";

/**
 * True when the built page carries <meta name="robots" content="...noindex...">.
 * The sitemap filter runs in astro:build:done, after HTML is written, so the
 * page's own robots tag is the single source of truth: archived posts,
 * categories with no listed posts and the styleguide all stay out.
 */
function isNoindex(/** @type {string} */ pathname) {
  try {
    const html = readFileSync(new URL(`./dist${pathname}index.html`, import.meta.url), "utf8");
    return /<meta name="robots" content="[^"]*noindex/.test(html);
  } catch {
    return false;
  }
}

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
      // Noindex pages (styleguide, archived posts, empty categories) stay out.
      filter: (page) => !isNoindex(new URL(page).pathname),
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
