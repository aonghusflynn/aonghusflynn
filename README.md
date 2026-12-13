# aonghusflynn.com

Static rebuild of https://www.aonghusflynn.com with Astro (TypeScript strict, static output),
hosted on Cloudflare Pages. See `AGENTS.md` and `docs/SPEC.md` for the brief.

## Requirements

- Node LTS (see `.nvmrc`; Astro needs >= 22.23.4)
- npm

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install dependencies from the lockfile |
| `npm run dev` | Start the dev server at http://localhost:4321 |
| `npm run build` | Build the static site to `dist/` |
| `npm run check` | Type-check `.astro` and `.ts` files (`astro check`) |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run import:content` | Regenerate `src/content/` and `src/assets/images/` from `content-export/` (Python 3) |
| `npm run redirects` | Regenerate `public/_redirects` from `src/lib/redirects.ts` and `content-export/redirects.txt` |

### Tests (run after `npm run build`)

| Command | What it checks |
| --- | --- |
| `npm run test:seo` | Title, description, canonical, OG and Twitter tags on every page; unique titles and descriptions; robots.txt, sitemap and rss.xml |
| `npm run test:links` | Internal links and #fragments, sitemap and feed URLs, `_redirects` targets, and every old WordPress URL returns 200 or a 301 |
| `npm run test:lighthouse` | Lighthouse (mobile) on key pages, each category >= 95. Serves `dist/` on port 4322, which must be free |
| `npm run test:remote -- <url>` | The same checks over HTTP against a deployed URL, GET requests only (see `docs/LAUNCH.md`) |

Before reporting a ticket done: `npm run build && npm run check && npm run test:links`.
After changing `src/lib/redirects.ts`, run `npm run redirects` and commit `public/_redirects`.

## Configuration

- `site`: `https://www.aonghusflynn.com`
- `trailingSlash`: `"always"`
- `output`: `"static"`
- Integrations: `@astrojs/sitemap` (generates `sitemap-index.xml`); `@astrojs/rss` is installed for the feed.

`content-export/` is read-only WordPress export input; do not edit it.

Deploying and DNS cutover: `docs/LAUNCH.md`.
