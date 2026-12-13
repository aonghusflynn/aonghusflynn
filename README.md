# aonghusflynn.com

Static rebuild of https://www.aonghusflynn.com with Astro (TypeScript strict, static output),
hosted on Cloudflare Pages. See `AGENTS.md` and `docs/SPEC.md` for the brief.

## Requirements

- Node LTS (see `.nvmrc`; Astro needs >= 22.23.4)
- npm

## Commands

| Command           | What it does                                        |
| ----------------- | --------------------------------------------------- |
| `npm ci`          | Install dependencies from the lockfile              |
| `npm run dev`     | Start the dev server at http://localhost:4321       |
| `npm run build`   | Build the static site to `dist/`                    |
| `npm run check`   | Type-check `.astro` and `.ts` files (`astro check`) |
| `npm run preview` | Serve the built `dist/` locally                     |
| `npm run test:seo` / `test:links` / `test:lighthouse` | Checks over the local build |
| `npm run test:remote -- <url>` | T6 checks over HTTP against a deployed URL (see `docs/LAUNCH.md`) |

Before reporting a ticket done: `npm run build && npm run check`.

## Configuration

- `site`: `https://www.aonghusflynn.com`
- `trailingSlash`: `"always"`
- `output`: `"static"`
- Integrations: `@astrojs/sitemap` (generates `sitemap-index.xml`); `@astrojs/rss` is installed for the feed.

`content-export/` is read-only WordPress export input; do not edit it.

Deploying and DNS cutover: `docs/LAUNCH.md`.
