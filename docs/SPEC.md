# Spec: aonghusflynn.com rebuild

## Goal
Replace the WordPress site with a fast, low-maintenance static site that presents Aonghus
as a senior web production / SEO / CRO / AI practitioner, and gives him somewhere he will
actually want to publish.

## Current site (December 2026)
- About 7 posts (Jan 2019 to Nov 2021), 3 pages: About me (`/cv/`), Portfolio, Privacy Policy
- Post permalinks: `/YYYY/MM/DD/slug/`; category archives: `/category/<name>/`
- Homepage is a single embedded YouTube video with no post list
- Plugins in use: Performance Lab, Site Kit (AdSense), Google Tag Manager

## Information architecture
| Path | Content |
|---|---|
| `/` | Short intro (who, what, one line on current focus), latest 5 posts, link to About |
| `/blog/` | All posts, newest first; filter by category |
| `/YYYY/MM/DD/slug/` | Post (old permalink kept; no redirect needed) |
| `/category/<name>/` | Category archive (kept for old links) |
| `/about/` | Rewritten About; `/cv/` 301s here |
| `/portfolio/` | Portfolio (content from export, restyled) |
| `/privacy/` | Privacy policy; `/privacy-policy-2/` 301s here |
| `/rss.xml`, `/sitemap-index.xml` | Generated |

## Design direction
Minimal and typographic: one readable serif or humanist sans for body at 18-20px, ~68ch measure,
generous whitespace, one accent colour, light and dark mode via `prefers-color-scheme`.
No hero carousels, no stock imagery. Post pages: title, date, reading time, body, prev/next.
A human approves the design (T3) before T4 builds on it.

## Out of scope for v1
Comments, newsletter, search, analytics beyond a single privacy-friendly option (decided later).

## Content review
Each post gets `status` in frontmatter: keep, refresh, merge or archive. Archived posts still
build (old links keep working) but are hidden from the homepage and `/blog/` index and get
`noindex`. Decisions are recorded in `content-export/inventory.csv` by a human.
