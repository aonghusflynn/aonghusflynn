#!/usr/bin/env python3
"""Import content-export/ into src/content/ and src/assets/images/ (ticket T2).

content-export/ is read-only input; this script only reads from it.
Re-running regenerates src/content/{posts,pages} and src/assets/images from scratch.

What it does:
- Copies posts/*.md and pages/*.md into src/content/posts|pages/.
- Rewrites root-relative `/images/...` paths (body and heroImage) to paths relative
  to the Markdown file, so astro:assets optimises them.
- Copies only the images that content references into src/assets/images/
  (WordPress's pre-resized variants are dropped; astro:assets makes its own).
- Strips leftover WordPress markup: block comments, empty paragraphs,
  wp-image-* classes, and the Visual Portfolio plugin's logo, duplicate lightbox
  images, item-title links and pagination. Prose is not changed.
"""
from __future__ import annotations

import os
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXPORT = ROOT / "content-export"
CONTENT = ROOT / "src" / "content"
ASSETS = ROOT / "src" / "assets" / "images"

IMG_PATH = re.compile(r"(?<![\w/.])/images/([^\s)\"']+)")


def clean_wp_markup(body: str) -> str:
    # Gutenberg block comments: <!-- wp:paragraph --> ... <!-- /wp:paragraph -->
    body = re.sub(r"<!--\s*/?wp:[\s\S]*?-->\n?", "", body)
    # Empty paragraphs (HTML or &nbsp;-only lines)
    body = re.sub(r"<p[^>]*>\s*(&nbsp;| )?\s*</p>\n?", "", body)
    body = re.sub(r"^(&nbsp;| )\s*$\n?", "", body, flags=re.M)
    # wp-image-NNN classes (remove the class token; drop class attr if empty)
    body = re.sub(r"\s*\bwp-image-\d+\b", "", body)
    body = re.sub(r'\s+class="\s*"', "", body)
    return body


def clean_visual_portfolio(body: str) -> str:
    """Visual Portfolio plugin gallery -> one plain image per photo."""
    if "visual-portfolio" not in body:
        return body
    out: list[str] = []
    for line in body.splitlines():
        s = line.strip()
        if "visual-portfolio" in s:  # plugin logo
            continue
        if re.fullmatch(r"\[## [^\]]*\]\([^)]*\)", s):  # item-title link
            continue
        if "wp-json" in s or s == "1":  # pagination ("1", "[2](...wp-json...)")
            continue
        m = re.fullmatch(r"\[(!\[[^\]]*\]\(([^)]+)\))+\]\(\2\)", s)
        if m:  # lightbox link wrapping duplicated <img> -> single image
            out.append(f"![]({m.group(2)})")
            continue
        out.append(line)
    return "\n".join(out)


def collapse_blank_lines(body: str) -> str:
    body = re.sub(r"\n{3,}", "\n\n", body)
    return body.strip("\n") + "\n"


def main() -> int:
    for sub in ("posts", "pages"):
        shutil.rmtree(CONTENT / sub, ignore_errors=True)
    shutil.rmtree(ASSETS, ignore_errors=True)

    referenced: set[str] = set()
    missing: list[str] = []

    for sub in ("posts", "pages"):
        dest_dir = CONTENT / sub
        dest_dir.mkdir(parents=True, exist_ok=True)
        for src in sorted((EXPORT / sub).glob("*.md")):
            text = src.read_text(encoding="utf-8")
            m = re.match(r"^---\n([\s\S]*?)\n---\n", text)
            if not m:
                print(f"no frontmatter: {src}", file=sys.stderr)
                return 1
            fm, body = m.group(1), text[m.end():]

            body = clean_visual_portfolio(clean_wp_markup(body))
            body = collapse_blank_lines(body)

            rel_prefix = os.path.relpath(ASSETS, dest_dir).replace(os.sep, "/")

            def rewrite(match: re.Match[str]) -> str:
                rel = match.group(1)
                if not (EXPORT / "images" / rel).is_file():
                    missing.append(f"{src.relative_to(ROOT)}: /images/{rel}")
                    return match.group(0)
                referenced.add(rel)
                return f"{rel_prefix}/{rel}"

            fm = IMG_PATH.sub(rewrite, fm)
            body = IMG_PATH.sub(rewrite, body)

            (dest_dir / src.name).write_text(f"---\n{fm}\n---\n{body}", encoding="utf-8")

    for rel in sorted(referenced):
        dest = ASSETS / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(EXPORT / "images" / rel, dest)

    if missing:
        print("Missing images:\n  " + "\n  ".join(missing), file=sys.stderr)
        return 1
    print(f"Imported content; copied {len(referenced)} images.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
