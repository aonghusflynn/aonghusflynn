/**
 * The T6 checks, run over HTTP against a deployed copy of the site (a
 * Cloudflare Pages preview, the <project>.pages.dev production URL, or
 * www.aonghusflynn.com after cutover). Nothing here deploys or calls an API:
 * it only sends GET requests to the base URL you give it.
 *
 *   npm run test:remote -- https://<project>.pages.dev
 *   npm run test:remote -- https://<project>.pages.dev --no-lighthouse --verbose
 *
 * 1. Every old WordPress URL (scripts/old-urls.ts) and every redirect rule
 *    (scripts/redirect-rules.ts) answers 200 with a real page, or exactly one
 *    301 to the rule's target, which answers 200. This confirms on the real
 *    host that _redirects wins over the meta-refresh stubs in dist/.
 * 2. The slashless variant of each of those paths (/cv, /portfolio, ...)
 *    ends, through permanent redirects only, at the same page as the slashed one.
 * 3. Every URL in the deployed sitemap and rss.xml (rewritten to the base URL)
 *    answers 200 directly; /, /rss.xml, /sitemap-index.xml and /robots.txt too.
 *    The rules include the WordPress feeds (/feed/, /comments/feed/ -> /rss.xml).
 * 4. A path that does not exist answers 404 with the noindex 404 page, not a
 *    200 (Cloudflare Pages serves index.html for every unknown path when there
 *    is no 404.html).
 * 5. Informational only (never fails): what /_redirects returns, and an
 *    X-Robots-Tag: noindex header.
 * 6. Lighthouse (mobile) with the thresholds and pages of lighthouserc.json,
 *    run against the base URL instead of a local preview. Skip with --no-lighthouse.
 *
 * The local checks (test:links, test:seo, test:lighthouse) are unchanged.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { oldUrls } from "./old-urls.ts";
import { redirectRules } from "./redirect-rules.ts";

const SITE = "https://www.aonghusflynn.com";
const root = new URL("../", import.meta.url);
const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const positional = args.filter((a) => !a.startsWith("--"));
const rawBase = positional[0] ?? process.env.BASE_URL;

if (!rawBase || flags.has("--help")) {
  console.error(
    "usage: npm run test:remote -- <base-url> [--no-lighthouse] [--verbose]\n" +
      "  e.g. npm run test:remote -- https://aonghusflynn-com.pages.dev",
  );
  process.exit(2);
}
let base: URL;
try {
  base = new URL(rawBase);
  if (!/^https?:$/.test(base.protocol)) throw new Error("not http(s)");
} catch {
  console.error(`test-remote: "${rawBase}" is not an http(s) URL`);
  process.exit(2);
}
const ORIGIN = base.origin;
const verbose = flags.has("--verbose");

const failures: string[] = [];
const notes: string[] = [];
const report: string[] = [];
const fail = (where: string, rule: string, detail: string) => failures.push(`${where}: [${rule}] ${detail}`);

// ---------------------------------------------------------------- HTTP

type Hit = { status: number; location?: string; body: string; headers: Headers };
const cache = new Map<string, Promise<Hit>>();

/** One GET, redirects not followed. Cached per path. */
function get(path: string): Promise<Hit> {
  let p = cache.get(path);
  if (!p) {
    p = (async () => {
      for (let attempt = 1; ; attempt++) {
        try {
          const res = await fetch(ORIGIN + path, {
            redirect: "manual",
            headers: { "user-agent": "site-launch-check/1.0" },
            signal: AbortSignal.timeout(20000),
          });
          const body = res.status >= 300 && res.status < 400 ? "" : await res.text();
          return { status: res.status, location: res.headers.get("location") ?? undefined, body, headers: res.headers };
        } catch (e) {
          if (attempt >= 3) return { status: 0, body: String(e), headers: new Headers() };
          await new Promise((r) => setTimeout(r, 1000 * attempt));
        }
      }
    })();
    cache.set(path, p);
  }
  return p;
}

const isStub = (html: string) => /<meta http-equiv="refresh"/i.test(html);

type Hop = { path: string; status: number };
/** Follow redirects on this origin (max 5 hops). */
async function follow(path: string): Promise<{ hops: Hop[]; final: Hit; finalPath: string; offsite?: string }> {
  const hops: Hop[] = [];
  let current = path;
  for (let i = 0; i < 6; i++) {
    const hit = await get(current);
    hops.push({ path: current, status: hit.status });
    if (hit.status < 300 || hit.status >= 400 || !hit.location) return { hops, final: hit, finalPath: current };
    const next = new URL(hit.location, ORIGIN + current);
    if (next.origin !== ORIGIN) return { hops, final: hit, finalPath: current, offsite: next.href };
    current = next.pathname + next.search;
  }
  return { hops, final: { status: 0, body: "redirect loop or too many hops", headers: new Headers() }, finalPath: current };
}
const chainText = (hops: Hop[]) => hops.map((h) => `${h.path} ${h.status || "ERR"}`).join(" -> ");

// ---------------------------------------------------------------- expectations

const rules = new Map<string, { to: string; status: number }>();
for (const line of redirectRules()) {
  const [from, to, status] = line.split(/\s+/);
  rules.set(from, { to: new URL(to, ORIGIN + from).pathname, status: Number(status) });
}
const old = oldUrls();
const paths = [...new Set([...old.keys(), ...rules.keys()])].sort();

console.log(`test-remote: checking ${ORIGIN} (${paths.length} old URL(s) and redirect source(s))`);

// Fail fast if the host is not answering at all.
const home = await get("/");
if (home.status === 0) {
  console.error(`test-remote: ${ORIGIN}/ did not answer: ${home.body}`);
  process.exit(1);
}

// ---------------------------------------------------------------- 1. old URLs + redirect rules

/** Path each old URL should end up at (for the slashless comparison). */
const expectedFinal = new Map<string, string>();

for (const path of paths) {
  const where = `${path} (${old.get(path) ?? "_redirects"})`;
  const rule = rules.get(path);
  const hit = await get(path);
  if (rule) {
    expectedFinal.set(path, rule.to);
    const loc = hit.location ? new URL(hit.location, ORIGIN + path) : undefined;
    if (hit.status !== rule.status) {
      fail(where, "redirect-status", `expected ${rule.status} -> ${rule.to}, got ${hit.status || "no answer"}` +
        (hit.status === 200 && isStub(hit.body) ? " (the meta-refresh stub won over _redirects)" : ""));
      continue;
    }
    if (!loc || loc.origin !== ORIGIN || loc.pathname !== rule.to) {
      fail(where, "redirect-target", `Location is ${hit.location ?? "missing"}, expected ${rule.to}`);
      continue;
    }
    const target = await get(rule.to);
    if (target.status !== 200 || isStub(target.body)) {
      fail(where, "redirect-target-not-200", `${rule.to} answers ${target.status}${isStub(target.body) ? " (stub)" : ""}`);
      continue;
    }
    report.push(`${hit.status}  ${path} -> ${rule.to}`);
  } else {
    expectedFinal.set(path, path);
    if (hit.status !== 200) fail(where, "old-url-not-200", `answers ${hit.status || "nothing"}${hit.location ? ` -> ${hit.location}` : ""}`);
    else if (isStub(hit.body)) fail(where, "soft-redirect", "answers 200 with a meta-refresh stub and no 301");
    else report.push(`200  ${path}`);
  }
}

// ---------------------------------------------------------------- 2. slashless variants

const PERMANENT = new Set([301, 308]);
for (const path of paths) {
  if (!path.endsWith("/") || path === "/") continue;
  const bare = path.slice(0, -1);
  const where = `${bare} (slashless ${path})`;
  const { hops, final, finalPath, offsite } = await follow(bare);
  const redirects = hops.slice(0, -1);
  if (offsite) fail(where, "slashless-offsite", `${chainText(hops)} -> ${offsite}`);
  else if (final.status !== 200 || isStub(final.body)) fail(where, "slashless-not-200", chainText(hops) + (isStub(final.body) ? " (ends at a meta-refresh stub)" : ""));
  else if (finalPath !== expectedFinal.get(path)) fail(where, "slashless-wrong-page", `${chainText(hops)}; expected to end at ${expectedFinal.get(path)}`);
  else if (redirects.some((h) => !PERMANENT.has(h.status))) fail(where, "slashless-not-permanent", chainText(hops));
  else report.push(`ok   ${chainText(hops)}`);
}

// ---------------------------------------------------------------- 3. sitemap, rss, robots

for (const path of ["/", "/rss.xml", "/sitemap-index.xml", "/robots.txt"]) {
  const hit = await get(path);
  if (hit.status !== 200) fail(path, "not-200", `answers ${hit.status}`);
}

/** URLs in the deployed files point at www.aonghusflynn.com; check them on the base URL. */
const onBase = (u: string) => {
  const url = new URL(u.replace(/&amp;/g, "&"));
  return url.origin === SITE || url.origin === ORIGIN ? url.pathname + url.search : undefined;
};
const listed = new Map<string, string>(); // path -> source
const index = await get("/sitemap-index.xml");
const sitemaps = [...index.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => onBase(m[1]));
if (!sitemaps.length) fail("/sitemap-index.xml", "empty", "lists no sitemaps");
for (const sm of sitemaps) {
  if (!sm) continue;
  const hit = await get(sm);
  if (hit.status !== 200) fail(sm, "sitemap-not-200", `answers ${hit.status}`);
  for (const m of hit.body.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const p = onBase(m[1]);
    if (p) listed.set(p, sm);
    else fail(sm, "off-site-url", m[1]);
  }
}
const rss = await get("/rss.xml");
for (const m of rss.body.matchAll(/<link>([^<]+)<\/link>/g)) {
  const p = onBase(m[1]);
  if (p && !listed.has(p)) listed.set(p, "/rss.xml");
}
for (const [path, source] of listed) {
  const hit = await get(path);
  if (hit.status !== 200 || isStub(hit.body)) fail(`${path} (${source})`, "listed-url-not-200", `answers ${hit.status}${hit.location ? ` -> ${hit.location}` : ""}`);
}

// ---------------------------------------------------------------- 4. real 404s

const missing = `/launch-check-missing-${Date.now().toString(36)}/`;
const miss = await get(missing);
if (miss.status !== 404) {
  fail(missing, "no-404", `a path that does not exist answers ${miss.status}, expected 404` +
    (miss.status === 200 ? " (no 404.html in dist/: Cloudflare Pages then serves index.html for every unknown URL)" : ""));
} else if (!/<meta name="robots" content="[^"]*noindex/.test(miss.body)) {
  fail(missing, "404-not-noindex", "answers 404 but the body is not the noindex 404 page (src/pages/404.astro)");
}

// ---------------------------------------------------------------- 5. informational

// /feed/ and /comments/feed/ are redirect rules now (checked in 1 and 2).
for (const path of ["/_redirects"]) {
  const { hops } = await follow(path);
  notes.push(`${chainText(hops)}`);
}
const robotsHeader = home.headers.get("x-robots-tag");
if (robotsHeader && /noindex/i.test(robotsHeader)) {
  notes.push(`X-Robots-Tag: ${robotsHeader} on / (Cloudflare adds this to preview deployments; ` +
    "Lighthouse SEO will fail is-crawlable here. Use the production <project>.pages.dev URL for Lighthouse.)");
}

// ---------------------------------------------------------------- report HTTP

console.log(`test-remote: ${paths.length} old URL(s)/redirect source(s), their slashless variants, ${listed.size} sitemap/rss URL(s), 404 check`);
if (verbose) for (const l of report) console.log(`  ${l}`);
console.log("test-remote: informational (not pass/fail):");
for (const n of notes) console.log(`  ${n}`);

let exit = 0;
if (failures.length) {
  console.error(`test-remote: ${failures.length} HTTP failure(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  exit = 1;
} else {
  console.log("test-remote: all HTTP checks passed");
}

// ---------------------------------------------------------------- 6. Lighthouse

if (!flags.has("--no-lighthouse")) {
  const config = JSON.parse(readFileSync(new URL("lighthouserc.json", root), "utf8"));
  const collect = config.ci.collect;
  // Same pages and assertions as the local gate; no local server.
  collect.url = (collect.url as string[]).map((u) => {
    const local = new URL(u);
    return ORIGIN + local.pathname + local.search;
  });
  delete collect.startServerCommand;
  delete collect.startServerReadyPattern;
  delete collect.startServerReadyTimeout;
  config.ci.upload = { target: "filesystem", outputDir: fileURLToPath(new URL(".lighthouseci/remote-reports", root)) };
  const file = join(mkdtempSync(join(tmpdir(), "lhci-remote-")), "lighthouserc.json");
  writeFileSync(file, JSON.stringify(config, null, 2));
  console.log(`test-remote: Lighthouse (mobile) on ${collect.url.join(", ")}`);
  const lhci = fileURLToPath(new URL("node_modules/.bin/lhci", root));
  const run = spawnSync(lhci, ["autorun", `--config=${file}`], { stdio: "inherit", cwd: fileURLToPath(root) });
  if (run.status !== 0) {
    console.error(`test-remote: Lighthouse failed (exit ${run.status ?? run.signal})`);
    exit = 1;
  } else {
    console.log("test-remote: Lighthouse assertions passed");
  }
}

process.exit(exit);
