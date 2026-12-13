/**
 * Old WordPress URLs that moved. Used by astro.config.mjs (meta-refresh pages
 * for `astro preview`) and scripts/write-redirects.ts (public/_redirects, real
 * 301s on Cloudflare Pages). content-export/redirects.txt is merged in too.
 */
export const REDIRECTS: Record<string, string> = {
  "/cv/": "/about/",
  "/privacy-policy-2/": "/privacy/",
  // WP nested Javascript under Web Development; the flat slug is canonical here.
  "/category/web-development/javascript/": "/category/javascript/",
  // Existed on WP with no posts.
  "/category/uncategorized/": "/blog/",
  // WordPress feeds; subscribers move to the new RSS feed.
  "/feed/": "/rss.xml",
  "/comments/feed/": "/rss.xml",
};
