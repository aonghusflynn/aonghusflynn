#!/usr/bin/env python3
"""Export aonghusflynn.com (WordPress) to Markdown via the public REST API.

Read-only against the live site. Writes to ./content-export/ (relative to repo root):
  posts/<slug>.md, pages/<slug>.md   Markdown + YAML frontmatter
  images/...                          files from wp-content/uploads, same sub-paths
  raw/*.json                          untouched API responses
  inventory.csv, INVENTORY.md         one row per post/page
  redirects.txt                       old URL -> proposed new URL

Usage:  python3 scripts/export_wp.py            (stdlib only)
Better Markdown:  pip install markdownify  (falls back to raw HTML if missing)
"""
import csv, html, json, re, sys, urllib.request, urllib.parse
from pathlib import Path

SITE = "https://www.aonghusflynn.com"
ROOT = Path(__file__).resolve().parent.parent / "content-export"
UA = {"User-Agent": "aonghusflynn-export/1.0"}

try:
    from markdownify import markdownify as to_md
except ImportError:
    to_md = None
    print("markdownify not installed: post bodies kept as HTML inside the .md files", file=sys.stderr)


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read(), r.headers


def fetch_all(kind):
    items, page = [], 1
    while True:
        body, headers = get(f"{SITE}/wp-json/wp/v2/{kind}?per_page=100&page={page}&_embed=1")
        items += json.loads(body)
        if page >= int(headers.get("X-WP-TotalPages", 1)):
            return items
        page += 1


def plain(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def yaml_str(s):
    return json.dumps(s, ensure_ascii=False)  # JSON strings are valid YAML


def download_images(content, extra_urls):
    """Download every wp-content/uploads file referenced; return content with local paths."""
    urls = set(re.findall(r'https?://[^"\'\s)]+/wp-content/uploads/[^"\'\s)?]+', content)) | set(extra_urls)
    for url in urls:
        rel = url.split("/wp-content/uploads/", 1)[1]
        dest = ROOT / "images" / rel
        if not dest.exists():
            dest.parent.mkdir(parents=True, exist_ok=True)
            try:
                dest.write_bytes(get(url)[0])
            except Exception as e:  # keep going; report at the end
                print(f"  ! image failed {url}: {e}", file=sys.stderr)
                continue
        content = content.replace(url, f"/images/{rel}")
    # drop Jetpack CDN query strings (?fit=..&ssl=1) left on local image paths
    return re.sub(r'(/images/[^\s)"\'?]+)\?[^\s)"\']*', r'\1', content)


def export(kind, terms):
    out_dir = ROOT / kind
    out_dir.mkdir(parents=True, exist_ok=True)
    items = fetch_all(kind)
    (ROOT / "raw" / f"{kind}.json").write_text(json.dumps(items, indent=2, ensure_ascii=False))
    rows = []
    for it in items:
        slug = it["slug"]
        title = plain(it["title"]["rendered"])
        body_html = it["content"]["rendered"]
        featured = []
        emb = it.get("_embedded", {}).get("wp:featuredmedia") or []
        if emb and emb[0].get("source_url"):
            featured = [emb[0]["source_url"]]
        body_html = download_images(body_html, featured)
        # keep YouTube embeds as bare watch URLs (markdownify drops iframes)
        body_html = re.sub(r'<iframe[^>]*src="https://www\.youtube(?:-nocookie)?\.com/embed/([\w-]+)[^"]*"[^>]*></iframe>',
                           r'<p>https://www.youtube.com/watch?v=\1</p>', body_html)
        body = to_md(body_html, heading_style="ATX").strip() if to_md else body_html.strip()
        cats = [terms["categories"].get(c, str(c)) for c in it.get("categories", [])]
        tags = [terms["tags"].get(t, str(t)) for t in it.get("tags", [])]
        old_url = it["link"]
        new_path = urllib.parse.urlparse(old_url).path  # keep the exact path by default
        fm = [
            "---",
            f"title: {yaml_str(title)}",
            f"slug: {yaml_str(slug)}",
            f"pubDate: {it['date']}",
            f"updatedDate: {it['modified']}",
            f"description: {yaml_str(plain(it.get('excerpt', {}).get('rendered', ''))[:300])}",
            f"categories: {json.dumps(cats, ensure_ascii=False)}",
            f"tags: {json.dumps(tags, ensure_ascii=False)}",
            f"heroImage: {yaml_str('/images/' + featured[0].split('/wp-content/uploads/', 1)[1]) if featured else 'null'}",
            f"originalUrl: {yaml_str(old_url)}",
            f"permalink: {yaml_str(new_path)}",
            "status: \"todo\"   # keep | refresh | merge | archive  (set during content review)",
            "---",
            "",
        ]
        (out_dir / f"{slug}.md").write_text("\n".join(fm) + body + "\n")
        words = len(plain(it["content"]["rendered"]).split())
        rows.append({"type": kind[:-1], "date": it["date"][:10], "modified": it["modified"][:10],
                     "slug": slug, "title": title, "words": words,
                     "categories": "; ".join(cats), "url": old_url, "new_path": new_path})
        print(f"  {kind[:-1]}: {slug} ({words} words)")
    return rows


def main():
    (ROOT / "raw").mkdir(parents=True, exist_ok=True)
    terms = {}
    for t in ("categories", "tags"):
        data = fetch_all(t)
        (ROOT / "raw" / f"{t}.json").write_text(json.dumps(data, indent=2, ensure_ascii=False))
        terms[t] = {x["id"]: x["name"] for x in data}
    rows = export("posts", terms) + export("pages", terms)
    rows.sort(key=lambda r: r["date"], reverse=True)

    with open(ROOT / "inventory.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()) + ["decision", "notes"])
        w.writeheader()
        for r in rows:
            w.writerow({**r, "decision": "", "notes": ""})

    md = ["# Content inventory", "", f"{len(rows)} items exported from {SITE}.", "",
          "| Type | Date | Title | Words | Categories | Decision |", "|---|---|---|---|---|---|"]
    md += [f"| {r['type']} | {r['date']} | [{r['title']}]({r['url']}) | {r['words']} | {r['categories']} | |" for r in rows]
    (ROOT / "INVENTORY.md").write_text("\n".join(md) + "\n")

    with open(ROOT / "redirects.txt", "w") as f:
        f.write("# old_path new_path status  (identical paths need no redirect; edit new_path where URLs change)\n")
        for r in rows:
            p = urllib.parse.urlparse(r["url"]).path
            f.write(f"{p} {r['new_path']} 301\n")
    print(f"\nDone: {len(rows)} items -> {ROOT}")


if __name__ == "__main__":
    main()
