/**
 * Link and old-URL check over the built site (run after `npm run build`).
 *
 * 1. Every internal link in dist/ HTML (href, src, srcset, poster, plus
 *    same-origin absolute URLs) resolves, and any #fragment exists on the target page.
 * 2. Every URL in sitemap-*.xml and rss.xml resolves to a real page (200, not a redirect).
 * 3. Every rule in dist/_redirects points at a real page (no chains, no loops, no 404 targets).
 * 4. Every old WordPress URL (content-export/inventory.csv, plus the category
 *    archives in content-export/raw/categories.json) returns 200 or a 301 to a real page.
 *
 * Resolution models Cloudflare Pages: an exact `_redirects` rule wins and is a
 * redirect; otherwise /path/ serves dist/path/index.html and a file path serves
 * that file. A meta-refresh stub (Astro `redirects`) with no `_redirects` rule
 * is a failure, because Cloudflare would serve it as a 200 soft redirect.
 * Run: npm run test:links
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ORIGIN = "https://www.aonghusflynn.com";
const root = new URL("../", import.meta.url);
const dist = fileURLToPath(new URL("dist/", root));
const failures: string[] = [];
const fail = (where: string, rule: string, detail: string) =>
  failures.push(`${where}: [${rule}] ${detail}`);

if (!existsSync(join(dist, "index.html"))) {
  console.error("test-links: dist/ is missing; run npm run build first");
  process.exit(2);
}

// ---------------------------------------------------------------- resolution

const redirects = new Map<string, { to: string; status: number }>();
const redirectsFile = join(dist, "_redirects");
if (existsSync(redirectsFile)) {
  for (const raw of readFileSync(redirectsFile, "utf8").split("\n")) {
    const line = raw.replace(/#.*/, "").trim();
    if (!line) continue;
    const [from, to, status = "302"] = line.split(/\s+/);
    if (redirects.has(from)) fail("_redirects", "duplicate-rule", `${from} appears twice`);
    redirects.set(from, { to, status: Number(status) });
  }
} else {
  fail("_redirects", "missing", "dist/_redirects not found");
}

const isFile = (p: string) => existsSync(p) && statSync(p).isFile();
const isStub = (html: string) => /<meta http-equiv="refresh"/i.test(html);

type Resolved =
  | { kind: "page"; file: string }
  | { kind: "asset"; file: string }
  | { kind: "redirect"; to: string; status: number }
  | { kind: "stub"; file: string }
  | { kind: "missing" };

/** What the static host would serve for a site path (no query, no fragment). */
function resolve(pathname: string): Resolved {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return { kind: "missing" };
  }
  const rule = redirects.get(path);
  if (rule) return { kind: "redirect", ...rule };
  if (path.endsWith("/")) {
    const file = join(dist, path, "index.html");
    if (!isFile(file)) return { kind: "missing" };
    return isStub(readFileSync(file, "utf8")) ? { kind: "stub", file } : { kind: "page", file };
  }
  const file = join(dist, path);
  if (isFile(file)) return file.endsWith(".html") ? { kind: "page", file } : { kind: "asset", file };
  return { kind: "missing" };
}

/** Follow redirects to the final page; returns the chain and the final result. */
function follow(pathname: string): { chain: string[]; final: Resolved } {
  const chain = [pathname];
  let r = resolve(pathname);
  while (r.kind === "redirect") {
    const next = new URL(r.to, ORIGIN);
    if (next.origin !== ORIGIN) return { chain, final: r };
    if (chain.includes(next.pathname)) return { chain: [...chain, next.pathname], final: { kind: "missing" } };
    chain.push(next.pathname);
    r = resolve(next.pathname);
  }
  return { chain, final: r };
}

const idCache = new Map<string, Set<string>>();
function ids(file: string): Set<string> {
  let s = idCache.get(file);
  if (!s) {
    const html = readFileSync(file, "utf8");
    // Fragment targets: any id, plus the legacy <a name>. Not <meta name> etc.
    s = new Set([
      ...[...html.matchAll(/\sid=(["'])(.*?)\1/g)].map((m) => m[2]),
      ...[...html.matchAll(/<a\b[^>]*\sname=(["'])(.*?)\1/gi)].map((m) => m[2]),
    ]);
    idCache.set(file, s);
  }
  return s;
}

const decodeEntities = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&#38;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// ---------------------------------------------------------------- 1. HTML links

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : e.name.endsWith(".html") ? [p] : [];
  });
}

let pages = 0;
let links = 0;
for (const file of htmlFiles(dist).sort()) {
  const page = "/" + relative(dist, file).split(sep).join("/").replace(/index\.html$/, "");
  const html = readFileSync(file, "utf8");
  if (isStub(html)) continue; // Served as a 301 from _redirects; checked in section 3/4.
  pages++;

  const refs: string[] = [];
  // Double- or single-quoted attribute values.
  for (const m of html.matchAll(/\s(?:href|src|poster)=(["'])(.*?)\1/gs)) refs.push(m[2]);
  for (const m of html.matchAll(/\s(?:srcset|imagesrcset)=(["'])(.*?)\1/gs)) {
    for (const part of m[2].split(",")) {
      const url = part.trim().split(/\s+/)[0];
      if (url) refs.push(url);
    }
  }

  for (const raw of new Set(refs.map(decodeEntities))) {
    if (!raw) {
      fail(page, "empty-link", "empty href/src attribute");
      continue;
    }
    if (/^(mailto:|tel:|data:|javascript:)/i.test(raw)) continue;
    let url: URL;
    try {
      url = new URL(raw, ORIGIN + page);
    } catch {
      fail(page, "bad-url", raw);
      continue;
    }
    if (url.origin !== ORIGIN) continue; // External: out of scope.
    links++;

    const { chain, final } = follow(url.pathname);
    if (final.kind === "missing") {
      fail(page, "broken-internal-link", `${raw} -> ${chain.join(" -> ")} does not resolve`);
      continue;
    }
    if (final.kind === "stub") {
      fail(page, "soft-redirect", `${raw} lands on meta-refresh stub ${chain.at(-1)} with no _redirects rule`);
      continue;
    }
    if (chain.length > 1) {
      fail(page, "link-via-redirect", `${raw} goes through ${chain.join(" -> ")}; link to the final URL`);
    }
    if (url.hash.length > 1 && final.kind === "page") {
      const id = decodeURIComponent(url.hash.slice(1));
      if (!ids(final.file).has(id)) fail(page, "missing-fragment", `${raw}: no id="${id}" on ${chain.at(-1)}`);
    }
  }
}

// ---------------------------------------------------------------- 2. sitemap + rss

function checkListed(source: string, urls: string[]) {
  for (const u of urls) {
    const url = new URL(decodeEntities(u));
    if (url.origin !== ORIGIN) {
      fail(source, "off-site-url", u);
      continue;
    }
    const r = resolve(url.pathname);
    if (r.kind !== "page") fail(source, "listed-url-not-200", `${url.pathname} resolves to ${r.kind}`);
  }
}

const sitemapFiles = readdirSync(dist).filter((f) => /^sitemap-\d+\.xml$/.test(f));
if (!sitemapFiles.length) fail("sitemap", "missing", "no sitemap-N.xml in dist/");
for (const f of sitemapFiles) {
  const xml = readFileSync(join(dist, f), "utf8");
  checkListed(f, [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
}
const rss = readFileSync(join(dist, "rss.xml"), "utf8");
checkListed("rss.xml", [...rss.matchAll(/<link>([^<]+)<\/link>/g)].map((m) => m[1])); // channel + items

// ---------------------------------------------------------------- 2b. CSS url() references

function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? cssFiles(p) : e.name.endsWith(".css") ? [p] : [];
  });
}
for (const file of cssFiles(dist)) {
  const where = "/" + relative(dist, file).split(sep).join("/");
  for (const m of readFileSync(file, "utf8").matchAll(/url\(\s*(["']?)([^"')]+)\1\s*\)/g)) {
    const raw = m[2].trim();
    if (/^(data:|#)/i.test(raw)) continue;
    const url = new URL(raw, ORIGIN + where);
    if (url.origin !== ORIGIN) continue;
    links++;
    const r = resolve(url.pathname);
    if (r.kind !== "asset" && r.kind !== "page") fail(where, "broken-css-url", `${raw} resolves to ${r.kind}`);
  }
}

// ---------------------------------------------------------------- 3. _redirects targets

for (const [from, { to, status }] of redirects) {
  if (![301, 308].includes(status)) fail("_redirects", "not-permanent", `${from} -> ${to} is ${status}, expected 301`);
  const { chain, final } = follow(from);
  if (chain.length > 2) fail("_redirects", "redirect-chain", chain.join(" -> "));
  if (final.kind !== "page") fail("_redirects", "bad-target", `${from} -> ${chain.join(" -> ")} ends at ${final.kind}`);
}

// ---------------------------------------------------------------- 4. old WordPress URLs

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push(cell), (cell = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell), rows.push(row), (row = []), (cell = "");
    } else cell += c;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

const oldUrls = new Map<string, string>(); // path -> where it came from
for (const row of parseCsv(readFileSync(new URL("content-export/inventory.csv", root), "utf8"))) {
  oldUrls.set(new URL(row.url).pathname, "inventory.csv");
}
const catsFile = new URL("content-export/raw/categories.json", root);
if (existsSync(catsFile)) {
  for (const c of JSON.parse(readFileSync(catsFile, "utf8")) as { link?: string }[]) {
    if (c.link) oldUrls.set(new URL(c.link).pathname, "raw/categories.json");
  }
}

const oldReport: string[] = [];
for (const [path, source] of [...oldUrls].sort(([a], [b]) => a.localeCompare(b))) {
  const r = resolve(path);
  const where = `old URL ${path} (${source})`;
  if (r.kind === "page") oldReport.push(`200  ${path}`);
  else if (r.kind === "redirect") {
    const { chain, final } = follow(path);
    if (r.status !== 301) fail(where, "old-url-not-301", `redirect status is ${r.status}`);
    if (final.kind !== "page") fail(where, "old-url-bad-target", `${chain.join(" -> ")} ends at ${final.kind}`);
    else if (chain.length > 2) fail(where, "old-url-chain", chain.join(" -> "));
    oldReport.push(`${r.status}  ${path} -> ${chain.slice(1).join(" -> ")}`);
  } else if (r.kind === "stub") {
    fail(where, "old-url-soft-redirect", "meta-refresh stub with no _redirects rule (served as 200)");
  } else {
    fail(where, "old-url-404", "no page and no _redirects rule");
  }
}

// ---------------------------------------------------------------- report

console.log(`test-links: ${links} internal link(s) on ${pages} page(s); ${redirects.size} redirect rule(s); ${oldUrls.size} old URL(s)`);
if (process.argv.includes("--verbose")) for (const l of oldReport) console.log(`  ${l}`);
if (failures.length) {
  console.error(`test-links: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log("test-links: all checks passed");
