# T7 Review: aonghusflynn.com Rebuild (Recheck)

**Verdict: PASS**

- **Branch:** `T7-recheck`
- **Diff reviewed:** `4346fd4...HEAD` (99 files changed, 11,186 insertions across T1–T7 and commit `ec60fab`)
- **Prior blocker resolved:** Commit `ec60fab` replaced the homepage placeholder intro and meta description in `src/lib/home.ts:7-13` and set `placeholder: false`. Verified in built `dist/index.html` that all three intro paragraphs and the meta/OG/Twitter description render cleanly with no placeholder markup (`home__lede--placeholder` and `home__flag` are absent from the DOM) and `npm run test:seo` now passes.
- **Reviewed against:** `AGENTS.md`, `docs/SPEC.md`, `tickets/T7-review.md`

---

## Check Results

| Command | Result | Details |
|---|---|---|
| `npm ci` | **PASS** | Clean install from `package-lock.json` (518 packages) |
| `npm run build` | **PASS** | 26 pages built in `dist/`, 157 optimised image variants, `sitemap-index.xml`, `sitemap-0.xml`, `rss.xml`, `robots.txt` |
| `npm run check` | **PASS** | 37 files checked: 0 errors, 0 warnings, 0 hints |
| `npm run test:seo` | **PASS** | 26 pages OK (unique titles and descriptions, no placeholder copy, canonicals, OG/Twitter tags, JSON-LD, `robots.txt`, sitemap, RSS, `_redirects`) |
| `npm run test:links` | **PASS** | 579 internal links on 26 pages, 4 redirect rules, 22 old URLs (18 × 200, 4 × 301), 0 failures |
| `npm run test:lighthouse` | **PASS** | Mobile, 3 runs each on `/`, `/blog/`, `/2019/01/12/component-based-web-systems/`, `/about/`: **100 / 100 / 100 / 100** across all 12 runs (threshold: ≥ 95) |

---

## Blocking Findings

None. All automated checks and `AGENTS.md` / `docs/SPEC.md` engineering requirements pass.

---

## Pre-Launch Human Content Items (Non-Code, Non-Blocking)

The builders obeyed `AGENTS.md:14-15,32` ("Never edit `content-export/`", "Do not guess at content or copy") and preserved exported prose verbatim. Before DNS cutover, a human should review the following existing WordPress content items already noted in `docs/SPEC.md` and `content-export/REVIEW.md`:

1. **About page still contains 2021 job-hunt note** — `src/content/pages/cv.md:14-32` (served at `/about/` via `src/pages/about.astro:7`). `docs/SPEC.md:21` specifies `/about/` as a rewritten About page.
2. **Privacy Policy is WordPress boilerplate** — `src/content/pages/privacy-policy-2.md:14-60` (served at `/privacy/` via `src/pages/privacy.astro:6`). References comments, Gravatar, WordPress login cookies, password-reset emails, and automated spam detection, none of which exist on this static site.
3. **Portfolio photos have empty `alt=""`** — `src/content/pages/portfolio.md:14-24` (served at `/portfolio/`). All 6 photographs carry empty alt attributes (`![](...)`, inherited from `content-export/pages/portfolio.md`), leaving screen-reader users with only `<h1>Portfolio</h1>`, and all 6 Markdown images render with `loading="lazy"` (including the first above-the-fold photo). `content-export/REVIEW.md:16` plans a native Astro gallery rebuild with alt text.
4. **Content review statuses and truncated WP excerpts** — `src/content/{posts,pages}/*.md:12` and `content-export/inventory.csv`. All 10 items remain `status: "todo"`. Six posts plus `/about/` and `/privacy/` inherit truncated 273–300 character WordPress excerpts ending in `[…]`, `[…`, `[`, or mid-sentence `"Building"` as meta descriptions; `/portfolio/` and `/2021/11/08/killiney-hill/` use mechanical fallbacks from `src/lib/content.ts:64-83`.

---

## Non-Blocking Findings & T8 Verification Notes

1. **Leftover placeholder comments and unused CSS on homepage** — `src/lib/home.ts:2-4`, `src/pages/index.astro:16,44-56`. Now that `HOME.placeholder` is `false`, the `PLACEHOLDER` source comments and the `.home__lede--placeholder` / `.home__flag` CSS rules (still emitted into the inline `<style>` tag in `dist/index.html`) are dead code and can be cleaned up in a follow-up. No placeholder markup is rendered in the DOM.
2. **Slashless redirect variants (verify in T8)** — `public/_redirects:2-5`, `src/lib/redirects.ts:6-13`, `astro.config.mjs:31`. Only trailing-slash paths (`/cv/`, `/privacy-policy-2/`, `/category/uncategorized/`, `/category/web-development/javascript/`) are listed in `_redirects`. On Cloudflare Pages, slashed requests return a single `301`, whereas slashless requests (e.g. `/cv`) miss `_redirects`, hit `dist/cv/index.html`, and incur a 2-hop `308` → `/cv/` → `301` → `/about/`. Adding slashless rules in `_redirects` (or confirming behaviour on `pages.dev` in T8) avoids the extra hop.
3. **WordPress `/tag/<slug>/` and `/feed/` URLs** — `content-export/raw/tags.json` lists 15 tag archives and WordPress also exposes `/feed/`. Outside `AGENTS.md` Non-negotiable 1 and `docs/SPEC.md` IA, so non-blocking; consider `/feed/ /rss.xml 301` if legacy feed subscribers exist.
4. **Post hero images have empty `alt=""`** — `src/pages/[year]/[month]/[day]/[slug].astro:51`. Inherited because the WordPress export has no hero alt field; `src/components/Seo.astro:40,59,71` cleanly omits `og:image:alt` and `twitter:image:alt` when empty. An optional `heroAlt` field in `src/content.config.ts` would let future/refreshed posts supply descriptive alt text.
5. **Skipped heading level in imported post** — `src/content/posts/micro-adventures-live-life-to-the-80-max.md:20,32`. `### Kayaking` and `### Hiking` jump from `<h1>` to `<h3>` (skipping `<h2>`). Inherited verbatim from `content-export/posts/micro-adventures-live-life-to-the-80-max.md:20,32` (correctly untouched per no-prose-edits rule).
6. **Empty `alt=""` on 4 imported post body images** — `src/content/posts/micro-adventures-live-life-to-the-80-max.md:28,38` and `src/content/posts/optimize-your-websites-robot-experience-with-metadata.md:24,28`. Inherited from export; each has a plain-text caption paragraph directly underneath.
7. **Dark-mode favicon contrast** — `public/favicon.svg:1`. In dark mode, white `#fff` text over `#f0916b` has a contrast ratio of `2.34:1` (light mode `#fff` on `#a63f1b` is `6.27:1`). Using `#151517` text in dark mode raises contrast to `7.79:1`.
8. **README command list behind T2/T5/T6** — `README.md:13-21`. Does not yet list `npm run redirects`, `npm run import:content`, `npm run test:seo`, `npm run test:links`, or `npm run test:lighthouse`.
9. **Styleguide routes built into `dist/styleguide/`** — `src/pages/styleguide/{index,page,post}.astro`. Requested by `tickets/T3-design-system.md:5`, marked `<meta name="robots" content="noindex, follow">`, unlinked from site navigation, and excluded from `sitemap-0.xml` via `astro.config.mjs:15-22,33-36`.

---

## Compliance Summary (`AGENTS.md` & `docs/SPEC.md`)

- **Stack (`AGENTS.md:6-11`):** PASS — Astro 7.5.1, TypeScript strict (`tsconfig.json:2`), content collections (`src/content.config.ts`), plain CSS with custom properties (`src/styles/{tokens,global,prose}.css`), zero Tailwind, zero client-side `.js` files emitted in `dist/`.
- **URL preservation (`AGENTS.md:19-20`):** PASS — All 22 old WordPress URLs (7 posts, 3 pages, 12 categories from `content-export/inventory.csv` and `content-export/raw/categories.json`) resolve cleanly: 18 × `200` and 4 × `301` in `public/_redirects` with no chains or self-loops.
- **SEO tags (`AGENTS.md:21`):** PASS — All 26 pages (including `/` after `ec60fab`) have unique titles and non-placeholder meta descriptions, self-referencing on-site canonicals, complete OG + Twitter Card tags, `article:published_time` / `article:modified_time` and `BlogPosting` JSON-LD on posts (`src/layouts/PostLayout.astro:49-76`, `src/lib/schema.ts:32-46`), and `Person` JSON-LD on `/` and `/about/` (`src/lib/schema.ts:13-21`) with `<` escaped (`src/components/Seo.astro:42`).
- **Generated feeds & crawl files (`AGENTS.md:22`):** PASS — `dist/sitemap-index.xml` → `dist/sitemap-0.xml` (23 indexable pages, excluding 3 noindex styleguide pages and 4 redirect stubs), `dist/rss.xml` (7 listed posts, RSS 2.0, `en-ie`), `dist/robots.txt` (`Allow: /` + `Sitemap:` directive).
- **Lighthouse mobile ≥ 95 (`AGENTS.md:23`):** PASS — 100/100/100/100 across all 12 mobile runs on `/`, `/blog/`, `/2019/01/12/component-based-web-systems/`, and `/about/`.
- **Accessibility:** PASS at framework/template level — `lang="en-IE"`, skip link to `#main`, proper landmarks, `role="list"` on unstyled lists, `aria-current="page"`, `:focus-visible` styling, `prefers-reduced-motion` guard, focusable scrollable table regions with unique `aria-label` (`src/lib/markdown-plugins.ts:13-33`), WCAG AAA-level text contrast across light/dark tokens (`src/styles/tokens.css:51-77`), high-contrast Shiki themes (`astro.config.mjs:45`). Content-level alt-text gaps noted above are inherited verbatim from `content-export/`.
- **No third-party scripts (`AGENTS.md:24`):** PASS — Zero AdSense, GTM, GA, web fonts, external stylesheets, iframes, or client-side `.js` files in `dist/`. Only `<script type="application/ld+json">` appears in built HTML.
- **Images via `astro:assets` (`AGENTS.md:25`):** PASS — All 21 `<img>` elements across `dist/` are optimised WebP (`/_astro/*.webp`) with `width`, `height`, responsive `srcset`, layout-matched `sizes` (`src/lib/image-sizes.ts`, `src/lib/markdown-plugins.ts:36-44`), `loading="eager" fetchpriority="high"` on post heroes, and `loading="lazy"` on body images.
- **No edited prose (`AGENTS.md:14-15`):** PASS — `content-export/` is untouched (`git diff 4346fd4...HEAD -- content-export/` is empty). Diffing `src/content/{posts,pages}` against `content-export/{posts,pages}` confirms zero prose edits: only `/images/...` → `../../assets/images/...` path rewrites and Visual Portfolio plugin markup removal on `portfolio.md`.
- **No secrets (`AGENTS.md:33`):** PASS — Full scan of tracked files and diff found no API keys, tokens, credentials, private keys, or `.env` files (`.env` is gitignored at `.gitignore:5`).
