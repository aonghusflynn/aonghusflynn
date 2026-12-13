/**
 * The old WordPress URLs that must keep working (non-negotiable 1):
 * every row of content-export/inventory.csv plus the category archives in
 * content-export/raw/categories.json. Shared by scripts/test-links.ts (checks
 * them against dist/) and scripts/test-remote.ts (checks them over HTTP).
 */
import { existsSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);

export function parseCsv(text: string): Record<string, string>[] {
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

/** Old path -> where it came from, sorted by path. */
export function oldUrls(): Map<string, string> {
  const urls = new Map<string, string>();
  for (const row of parseCsv(readFileSync(new URL("content-export/inventory.csv", root), "utf8"))) {
    urls.set(new URL(row.url).pathname, "inventory.csv");
  }
  const catsFile = new URL("content-export/raw/categories.json", root);
  if (existsSync(catsFile)) {
    for (const c of JSON.parse(readFileSync(catsFile, "utf8")) as { link?: string }[]) {
      if (c.link) urls.set(new URL(c.link).pathname, "raw/categories.json");
    }
  }
  return new Map([...urls].sort(([a], [b]) => a.localeCompare(b)));
}
