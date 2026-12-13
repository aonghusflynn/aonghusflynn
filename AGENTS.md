# aonghusflynn.com rebuild: agent brief

Rebuild of Aonghus Flynn's personal blog (currently WordPress at https://www.aonghusflynn.com)
as a static site. Read this file, then `docs/SPEC.md`, then your ticket in `tickets/`.

## Stack (fixed unless a human changes it)
- Astro (latest stable), TypeScript, content collections, Markdown/MDX posts
- No client-side JS framework. Zero JS by default; islands only if a ticket requires one
- Plain CSS with custom properties (no Tailwind)
- Hosting: Cloudflare Pages (static output). Redirects in `public/_redirects`
- Node LTS, npm

## Source content
- `content-export/` is produced by `python3 scripts/export_wp.py` and is **read-only input**.
  Never edit it; copy into `src/content/` when a ticket says so.
- Posts carry `permalink` in frontmatter. That exact path must resolve on the new site.

## Non-negotiables
1. Every old URL (post permalinks `/YYYY/MM/DD/slug/`, `/cv/`, `/portfolio/`,
   `/privacy-policy-2/`, `/category/<name>/`) returns 200 or a 301 to its replacement.
2. Every page has a unique title, meta description, canonical, OG + Twitter card tags.
3. `sitemap-index.xml`, `rss.xml` and `robots.txt` are generated.
4. Lighthouse (mobile) >= 95 on performance, accessibility, best practices and SEO.
5. No AdSense, no Google Tag Manager, no third-party scripts unless a ticket adds them.
6. Images go through `astro:assets` (width/height set, modern formats, lazy below the fold).

## Workflow
- One ticket = one branch = one worktree: `git worktree add ../wt-<ticket> -b <ticket>`
- Before reporting done run: `npm run build && npm run check` (and `npm run test:links` once T6 lands)
- Finish by writing `tickets/<ticket>.result.json`:
  `{"ticket": "...", "status": "done|blocked", "branch": "...", "checks_passed": true, "notes": "..."}`
- If blocked, say exactly what is missing in `notes` and stop. Do not guess at content or copy.
- Never touch the live WordPress site. Never commit secrets.
