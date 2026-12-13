# T7 Review: aonghusflynn.com Rebuild

**Verdict: BLOCK** (engineering passes; blocked strictly on human-authored homepage copy that causes `npm run test:seo` to fail)

- **Branch:** `T7`
- **Diff reviewed:** `4346fd4...HEAD` (97 files changed, 11,086 insertions across T1–T6)
- **Reviewed against:** `AGENTS.md`, `docs/SPEC.md`, `tickets/T7-review.md`

---

## Check Results

| Command | Result | Details |
|---|---|---|
| `npm ci` | **PASS** | Clean install from `package-lock.json` (518 packages) |
| `npm run build` | **PASS** | 26 pages built in `dist/`, 157 optimised image variants, `sitemap-index.xml`, `sitemap-0.xml`, `rss.xml`, `robots.txt` |
| `npm run check` | **PASS** | 37 files checked: 0 errors, 0 warnings, 0 hints |
| `npm run test:seo` | **FAIL** | 1 problem over 26 pages: `/: placeholder description: "[PLACEHOLDER] Homepage meta description, to be written with the intro."` |
| `npm run test:links` | **PASS** | 579 internal links on 26 pages, 4 redirect rules, 22 old URLs (18 × 200, 4 × 301), 0 failures |
| `npm run test:lighthouse` | **PASS** | Mobile, 3 runs each on `/`, `/blog/`, `/2019/01/12/component-based-web-systems/`, `/about/`: **100 / 100 / 100 / 100** median across all 4 categories on all 4 URLs (threshold: ≥ 95) |

---

## Blocking Findings

### 1. Homepage placeholder copy and meta description (`test:seo` fails)

- **`src/lib/home.ts:6-14`** (`HOME.placeholder = true`, `HOME.intro`, `HOME.description`)
- **`src/pages/index.astro:12,17-20`** (passes `HOME.description` into `<BaseLayout>` and renders the dashed `"Placeholder: intro to be written"` box with literal `[Who: ...]`, `[What: ...]`, `[Now: ...]` lines)

`npm run test:seo` fails on `/: placeholder description` (known human-gated item from T5/T6). Launching `/` with visible placeholder markup and a `[PLACEHOLDER]` meta description violates `AGENTS.md` Non-negotiable 2 and `docs/SPEC.md` Information Architecture.

**Unblock action (human):** Write the final homepage intro (`who`, `what`, `now`) and meta description in `src/lib/home.ts`, set `placeholder: false`, then re-run `npm run build && npm run check && npm run test:seo && npm run test:links && npm run test:lighthouse`.

---

## Pre-Launch Human Content Items (Non-Code)

The builders correctly obeyed `AGENTS.md` ("Do not guess at content or copy") and preserved exported prose verbatim. Before DNS cutover, a human should review and resolve the following content items already called out in `docs/SPEC.md` and `content-export/REVIEW.md`:

1. **About page still contains 2021 job-hunt note** — `src/content/pages/cv.md:14-32` (served at `/about/` via `src/pages/about.astro:7`). `docs/SPEC.md:21` specifies `/about/` as a rewritten About page.
2. **Privacy Policy is inaccurate WordPress boilerplate** — `src/content/pages/privacy-policy-2.md:14-60` (served at `/privacy/` via `src/pages/privacy.astro:6`). References comments, Gravatar, WordPress login cookies, password-reset emails, and automated spam detection, none of which exist on this static site.
3. **Portfolio photos have empty `alt=""` (screen-reader empty page)** — `src/content/pages/portfolio.md:14-24` (served at `/portfolio/`). All 6 photographs carry empty alt attributes (`![](...)`, inherited from `content-export/pages/portfolio.md`), leaving screen-reader users with only `<h1>Portfolio</h1>` and no accessible content. Additionally, all 6 Markdown images render with `loading="lazy"`, including the first above-the-fold photo. `content-export/REVIEW.md:16` plans a native Astro gallery rebuild with alt text.
4. **Content review statuses and truncated WP excerpts** — `src/content/{posts,pages}/*.md:12` and `content-export/inventory.csv`. All 10 items remain `status: "todo"`. Six posts plus `/about/` and `/privacy/` inherit truncated 273–300 character WordPress excerpts ending in `[…]`, `[…`, `[`, or mid-sentence `"Building"` as meta descriptions; `/portfolio/` and `/2021/11/08/killiney-hill/` use mechanical fallbacks from `src/lib/content.ts:64-83`.

---

## Non-Blocking Findings & T8 Verification Notes

1. **Slashless redirect variants (verify in T8)** — `public/_redirects:2-5`, `src/lib/redirects.ts:6-13`, `astro.config.mjs:31`. Only trailing-slash paths (`/cv/`, `/privacy-policy-2/`, `/category/uncategorized/`, `/category/web-development/javascript/`) are listed in `_redirects`. On Cloudflare Pages, `_redirects` takes precedence over the static meta-refresh stubs in `dist/`, so slashed requests return a single `301`; however, slashless requests (e.g. `/cv`) will miss `_redirects`, hit directory `dist/cv/index.html`, and incur a 2-hop `308` → `/cv/` → `301` → `/about/`. Adding slashless rules in `_redirects` (or confirming behaviour on `pages.dev` in T8) avoids the extra hop.
2. **WordPress `/tag/<slug>/` and `/feed/` URLs** — `content-export/raw/tags.json` lists 15 tag archives and WordPress also exposes `/feed/`. These are outside `AGENTS.md` Non-negotiable 1 and `docs/SPEC.md` IA, so not a blocker; consider adding `/feed/ /rss.xml 301` if old feed subscribers exist.
3. **Post hero images have empty `alt=""`** — `src/pages/[year]/[month]/[day]/[slug].astro:51`. Inherited because the WordPress export has no hero alt field; `src/components/Seo.astro:40,59,71` cleanly omits `og:image:alt` and `twitter:image:alt` when empty. Adding an optional `heroAlt` schema field in `src/content.config.ts` would let future/refreshed posts supply descriptive alt text.
4. **Skipped heading level in imported post** — `src/content/posts/micro-adventures-live-life-to-the-80-max.md:20,32`. `### Kayaking` and `### Hiking` jump from `<h1>` to `<h3>` (skipping `<h2>`). Inherited verbatim from `content-export/posts/micro-adventures-live-life-to-the-80-max.md:20,32` (correctly left untouched per no-prose-edits rule).
5. **Empty `alt=""` on 4 imported post body images** — `src/content/posts/micro-adventures-live-life-to-the-80-max.md:28,38` and `src/content/posts/optimize-your-websites-robot-experience-with-metadata.md:24,28`. Inherited from export; each has a plain-text caption paragraph directly underneath.
6. **Dark-mode favicon contrast** — `public/favicon.svg:1`. In dark mode, white `#fff` text over `#f0916b` has a contrast ratio of `2.34:1` (light mode `#fff` on `#a63f1b` is `6.27:1`). Using `#151517` text in dark mode raises contrast to `7.79:1`.
7. **README command list slightly behind T2/T5/T6** — `README.md:13-21`. Does not yet list `npm run redirects`, `npm run import:content`, `npm run test:seo`, `npm run test:links`, or `npm run test:lighthouse`.
8. **Styleguide routes built into `dist/styleguide/`** — `src/pages/styleguide/{index,page,post}.astro`. Requested by `tickets/T3-design-system.md:5`, properly marked `<meta name="robots" content="noindex, follow">`, unlinked from site navigation, and excluded from `sitemap-0.xml` via `astro.config.mjs:15-22,33-36`.

---

## Compliance Summary (`AGENTS.md` & `docs/SPEC.md`)

- **Stack (`AGENTS.md:6-11`):** PASS — Astro 7.5.1, TypeScript strict (`tsconfig.json:2`), content collections (`src/content.config.ts`), plain CSS with custom properties (`src/styles/{tokens,global,prose}.css`), zero Tailwind, zero client-side JS emitted in `dist/`.
- **URL preservation (`AGENTS.md:19-20`):** PASS — All 22 old WordPress URLs (7 posts, 3 pages, 12 categories from `content-export/inventory.csv` and `content-export/raw/categories.json`) resolve cleanly: 18 × `200` and 4 × `301` in `public/_redirects` with no chains or self-loops.
- **SEO tags (`AGENTS.md:21`):** BLOCKED on homepage placeholder description (`src/lib/home.ts:13`). All other 25 pages have unique titles and descriptions, self-referencing on-site canonicals, full OG + Twitter Card tags, `article:published_time` / `article:modified_time` and `BlogPosting` JSON-LD on posts (`src/layouts/PostLayout.astro:49-76`), and `Person` JSON-LD on `/` and `/about/` (`src/lib/schema.ts:13-21`) with `<` escaped (`src/components/Seo.astro:42`).
- **Generated feeds & crawl files (`AGENTS.md:22`):** PASS — `dist/sitemap-index.xml` → `dist/sitemap-0.xml` (23 indexable pages, excluding 3 noindex styleguide pages and 4 redirect stubs), `dist/rss.xml` (7 listed posts, RSS 2.0, `en-ie`), `dist/robots.txt` (`Allow: /` + `Sitemap:` directive).
- **Lighthouse mobile ≥ 95 (`AGENTS.md:23`):** PASS — 100/100/100/100 median on all 4 audited URLs.
- **Accessibility:** PASS at framework/template level — `lang="en-IE"`, skip link to `#main`, proper landmarks, `role="list"` on unstyled lists, `aria-current="page"`, `:focus-visible` styling, `prefers-reduced-motion` guard, focusable scrollable table regions with unique `aria-label` (`src/lib/markdown-plugins.ts:13-33`), WCAG AAA-level text contrast (6.01:1 to 16.31:1 across all light/dark CSS tokens), high-contrast Shiki themes. Content-level alt-text gaps noted above are inherited verbatim from `content-export/`.
- **No third-party scripts (`AGENTS.md:24`):** PASS — Zero AdSense, GTM, GA, web fonts, external stylesheets, iframes, or client-side `.js` files in `dist/`. `killiney-hill.md` renders its YouTube URL as a plain `<a>` link. Only `<script type="application/ld+json">` appears in built HTML.
- **Images via `astro:assets` (`AGENTS.md:25`):** PASS — All 21 `<img>` elements across `dist/` are optimised WebP (`/_astro/*.webp`) with `width`, `height`, responsive `srcset`, layout-matched `sizes` (`src/lib/image-sizes.ts`), `loading="eager" fetchpriority="high"` on post heroes, and `loading="lazy"` on body images.
- **No edited prose (`AGENTS.md:14-15`):** PASS — `content-export/` is untouched (`git diff 4346fd4...HEAD -- content-export/` is empty). Diffing `src/content/{posts,pages}` against `content-export/{posts,pages}` shows zero prose changes: only `/images/...` → `../../assets/images/...` path rewrites and Visual Portfolio WordPress plugin markup removal on `portfolio.md`.
- **No secrets (`AGENTS.md:33`):** PASS — Full scan of diffed files found no API keys, tokens, credentials, private keys, or `.env` files (`.env` is gitignored at `.gitignore:5`).
