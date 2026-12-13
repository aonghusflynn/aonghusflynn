/**
 * Asserts head metadata over the built site (run after `npm run build`):
 * every page has a title, meta description, canonical, Open Graph and Twitter
 * tags, any JSON-LD parses, and titles and descriptions are unique.
 * Also checks robots.txt, the sitemap (no noindex pages) and rss.xml.
 * Meta-refresh redirect stubs are skipped: Cloudflare serves those paths as
 * 301s from public/_redirects, which must list every pair in src/lib/redirects.ts.
 * Run: npm run test:seo
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { REDIRECTS } from "../src/lib/redirects.ts";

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

  const canonical = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!canonical) fail(path, "missing canonical");
  else if (!canonical.startsWith("https://www.aonghusflynn.com/")) fail(path, `canonical off-site: ${canonical}`);

  for (const key of ["og:title", "og:description", "og:url", "og:type", "og:site_name"]) {
    if (!meta(head, "property", key)) fail(path, `missing ${key}`);
  }
  for (const key of ["twitter:card", "twitter:title", "twitter:description"]) {
    if (!meta(head, "name", key)) fail(path, `missing ${key}`);
  }

  const robots = meta(head, "name", "robots") ?? "";
  if (robots.includes("noindex")) noindexPaths.add(path);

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

// robots.txt points at the sitemap.
const robotsTxt = existsSync(join(dist, "robots.txt")) ? readFileSync(join(dist, "robots.txt"), "utf8") : "";
if (!/^Sitemap: https:\/\/www\.aonghusflynn\.com\/sitemap-index\.xml$/m.test(robotsTxt)) {
  fail("/robots.txt", "missing or not pointing at /sitemap-index.xml");
}

// Sitemap: present, and no noindex page in it.
const sitemapFiles = readdirSync(dist).filter((f) => /^sitemap-\d+\.xml$/.test(f));
if (!existsSync(join(dist, "sitemap-index.xml")) || sitemapFiles.length === 0) fail("/sitemap-index.xml", "missing");
for (const f of sitemapFiles) {
  for (const [, loc] of readFileSync(join(dist, f), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const p = new URL(loc).pathname;
    if (noindexPaths.has(p)) fail(`/${f}`, `lists noindex page ${p}`);
  }
}

// RSS: present, and no noindex (archived) post in it.
const rss = existsSync(join(dist, "rss.xml")) ? readFileSync(join(dist, "rss.xml"), "utf8") : "";
if (!rss.includes("<rss")) fail("/rss.xml", "missing");
for (const [, link] of rss.matchAll(/<link>([^<]+)<\/link>/g)) {
  const p = new URL(link).pathname;
  if (noindexPaths.has(p)) fail("/rss.xml", `lists noindex page ${p}`);
}

// _redirects covers every site redirect (regenerate with npm run redirects).
const redirectsFile = existsSync(join(dist, "_redirects")) ? readFileSync(join(dist, "_redirects"), "utf8") : "";
const rules = new Set(redirectsFile.split("\n").map((l) => l.trim().split(/\s+/).join(" ")));
for (const [from, to] of Object.entries(REDIRECTS)) {
  if (!rules.has(`${from} ${to} 301`)) fail("/_redirects", `missing "${from} ${to} 301" (run npm run redirects)`);
}
for (const line of rules) {
  const [from, to] = line.split(" ");
  if (from && !from.startsWith("#") && from === to) fail("/_redirects", `self-redirect loop: ${line}`);
}

if (errors.length) {
  console.error(`check-seo: ${errors.length} problem(s) over ${checked} page(s)`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`check-seo: ${checked} page(s) OK (titles and descriptions unique)`);
