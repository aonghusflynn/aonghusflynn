/**
 * Asserts head metadata over the built site (run after `npm run build`):
 * every page has a title, meta description, canonical, Open Graph and Twitter
 * tags, the canonical is the page's own URL, any JSON-LD parses, titles and
 * descriptions are unique and none is placeholder copy.
 * Also checks robots.txt (names the sitemap, does not block the site), the
 * sitemap (every indexable page, no noindex pages) and rss.xml.
 * Meta-refresh redirect stubs are skipped: Cloudflare serves those paths as
 * 301s from public/_redirects, which must match scripts/redirect-rules.ts exactly.
 * Run: npm run test:seo
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { redirectRules } from "./redirect-rules.ts";

const ORIGIN = "https://www.aonghusflynn.com";
/** Marker the repo uses for copy a human still has to write (e.g. src/lib/home.ts). */
const PLACEHOLDER = /\bPLACEHOLDER\b/;
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const errors: string[] = [];
const fail = (where: string, msg: string) => errors.push(`${where}: ${msg}`);

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : e.name.endsWith(".html") ? [p] : [];
  });
}

const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** Attributes of the first tag matching name/property=key. */
function meta(head: string, attr: "name" | "property", key: string): string | undefined {
  for (const tag of head.match(/<meta\b[^>]*>/g) ?? []) {
    if (new RegExp(`\\b${attr}="${key}"`).test(tag)) {
      const m = tag.match(/\bcontent="([^"]*)"/);
      return m ? decode(m[1]).trim() : "";
    }
  }
  return undefined;
}

const titles = new Map<string, string[]>();
const descriptions = new Map<string, string[]>();
const noindexPaths = new Set<string>();
const indexablePaths = new Set<string>();
let checked = 0;

for (const file of htmlFiles(dist).sort()) {
  const path = "/" + relative(dist, file).split(sep).join("/").replace(/index\.html$/, "");
  const html = readFileSync(file, "utf8");
  const head = html.split(/<\/head>/i)[0];
  if (/<meta http-equiv="refresh"/i.test(head)) continue; // redirect stub
  checked++;

  const title = decode(head.match(/<title>([^<]*)<\/title>/)?.[1] ?? "").trim();
  if (!title) fail(path, "missing <title>");
  else titles.set(title, [...(titles.get(title) ?? []), path]);

  const description = meta(head, "name", "description");
  if (!description) fail(path, "missing meta description");
  else descriptions.set(description, [...(descriptions.get(description) ?? []), path]);

  for (const [what, text] of [["title", title], ["description", description]] as const) {
    if (text && PLACEHOLDER.test(text)) fail(path, `placeholder ${what}: "${text}"`);
  }

  const canonical = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!canonical) fail(path, "missing canonical");
  else if (!canonical.startsWith(`${ORIGIN}/`)) fail(path, `canonical off-site: ${canonical}`);
  else if (canonical !== `${ORIGIN}${path}`) fail(path, `canonical points at another page: ${canonical}`);

  for (const key of ["og:title", "og:description", "og:url", "og:type", "og:site_name"]) {
    if (!meta(head, "property", key)) fail(path, `missing ${key}`);
  }
  for (const key of ["twitter:card", "twitter:title", "twitter:description"]) {
    if (!meta(head, "name", key)) fail(path, `missing ${key}`);
  }

  const robots = meta(head, "name", "robots") ?? "";
  if (robots.includes("noindex")) noindexPaths.add(path);
  else indexablePaths.add(path);

  const ld = [...head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const types = new Set<string>();
  for (const [, json] of ld) {
    try {
      const data = JSON.parse(json);
      for (const item of [data].flat()) types.add(item["@type"]);
    } catch (e) {
      fail(path, `JSON-LD does not parse: ${(e as Error).message}`);
    }
  }
  const isPost = /^\/\d{4}\/\d{2}\/\d{2}\/[^/]+\/$/.test(path);
  if (isPost) {
    if (!types.has("BlogPosting")) fail(path, "post without BlogPosting JSON-LD");
    if (!meta(head, "property", "article:published_time")) fail(path, "missing article:published_time");
  }
  if ((path === "/" || path === "/about/") && !types.has("Person")) fail(path, "missing Person JSON-LD");
}

for (const [title, paths] of titles) if (paths.length > 1) fail(paths.join(", "), `duplicate title "${title}"`);
for (const [d, paths] of descriptions) if (paths.length > 1) fail(paths.join(", "), `duplicate description "${d}"`);

// robots.txt points at the sitemap and does not block the whole site for all crawlers.
const robotsTxt = existsSync(join(dist, "robots.txt")) ? readFileSync(join(dist, "robots.txt"), "utf8") : "";
if (!/^Sitemap: https:\/\/www\.aonghusflynn\.com\/sitemap-index\.xml$/m.test(robotsTxt)) {
  fail("/robots.txt", "missing or not pointing at /sitemap-index.xml");
}
{
  // Groups are runs of User-agent lines followed by their rules.
  let agents: string[] = [];
  let inRules = false;
  for (const raw of robotsTxt.split("\n")) {
    const m = raw.replace(/#.*/, "").trim().match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const [field, value] = [m[1].toLowerCase(), m[2].trim()];
    if (field === "user-agent") {
      if (inRules) agents = [];
      inRules = false;
      agents.push(value);
    } else if (field === "allow" || field === "disallow") {
      inRules = true;
      if (field === "disallow" && agents.includes("*") && (value === "/" || value === "/*")) {
        fail("/robots.txt", `"Disallow: ${value}" blocks the whole site for User-agent: *`);
      }
    }
  }
}

// Sitemap: present, every indexable page in it, and no noindex page in it.
const sitemapFiles = readdirSync(dist).filter((f) => /^sitemap-\d+\.xml$/.test(f));
if (!existsSync(join(dist, "sitemap-index.xml")) || sitemapFiles.length === 0) fail("/sitemap-index.xml", "missing");
const listed = new Set<string>();
for (const f of sitemapFiles) {
  for (const [, loc] of readFileSync(join(dist, f), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const p = new URL(loc).pathname;
    listed.add(p);
    if (noindexPaths.has(p)) fail(`/${f}`, `lists noindex page ${p}`);
  }
}
for (const p of indexablePaths) if (!listed.has(p)) fail("/sitemap-index.xml", `indexable page not listed: ${p}`);

// RSS: present, and no noindex (archived) post in it.
const rss = existsSync(join(dist, "rss.xml")) ? readFileSync(join(dist, "rss.xml"), "utf8") : "";
if (!rss.includes("<rss")) fail("/rss.xml", "missing");
for (const [, link] of rss.matchAll(/<link>([^<]+)<\/link>/g)) {
  const p = new URL(link).pathname;
  if (noindexPaths.has(p)) fail("/rss.xml", `lists noindex page ${p}`);
}

// _redirects matches the rules from src/lib/redirects.ts + content-export/redirects.txt
// exactly (regenerate with npm run redirects).
const redirectsFile = existsSync(join(dist, "_redirects")) ? readFileSync(join(dist, "_redirects"), "utf8") : "";
const built = new Set(
  redirectsFile
    .split("\n")
    .map((l) => l.trim().split(/\s+/).join(" "))
    .filter((l) => l && !l.startsWith("#")),
);
let expected: Set<string> | undefined;
try {
  expected = new Set(redirectRules());
} catch (e) {
  fail("/_redirects", (e as Error).message); // bad source rules: comparing would only add noise
}
if (expected) {
  for (const rule of expected) {
    if (!built.has(rule)) fail("/_redirects", `missing "${rule}" (run npm run redirects)`);
  }
  for (const rule of built) {
    const [from, to] = rule.split(" ");
    if (from === to) fail("/_redirects", `self-redirect loop: ${rule}`);
    else if (!expected.has(rule)) fail("/_redirects", `unexpected "${rule}" (run npm run redirects)`);
  }
}

if (errors.length) {
  console.error(`check-seo: ${errors.length} problem(s) over ${checked} page(s)`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`check-seo: ${checked} page(s) OK (titles and descriptions unique)`);
