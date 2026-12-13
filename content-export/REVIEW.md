# Content review: suggested decisions

Suggestions only. Final call is yours; set `status:` in each file's frontmatter once decided.
Every kept post keeps its exact date-based URL (no redirects needed).

| Item | Suggest | Why |
|---|---|---|
| Optimize your website's Robot experience with Metadata (2020) | **refresh** | Core to your SEO expertise. Update for 2027: structured data, AI crawlers/LLM visibility, current Google docs links. Replace screenshots. |
| Running a web team for internet marketing (2020) | **keep** (light edit) | Still relevant; fix "SCRUM" casing, add a short 2027 note on AI in team workflow. |
| Interaction Bank: building and protecting your brand (2019) | **keep** | Evergreen brand/UX idea. Check outbound links (Business Insider, Guardian). |
| Component based web systems (2019) | **archive** or rewrite | Dated (Polymer, "frameworks of 2019"). Either keep with a "written in 2019" note or rewrite as a current piece. |
| Rituals (2019) | **keep** | Personal/productivity, evergreen. Amazon links are amzn.to affiliate shortlinks; decide whether to keep them. |
| Micro Adventures (2019) | **keep** | Personal; pairs well with the photo/Killiney content. |
| Killiney Hill (2021) | **merge** | Only a YouTube video, no text. Either add a paragraph or fold into a "Micro adventures" / photos section. |
| About me (/cv/) | **rewrite** | Reads as a 2021 job-hunt cover note. Rewrite around current work; keep the /cv/ URL (or 301 it to /about/). |
| Portfolio | **rebuild** | Was a Visual Portfolio plugin gallery of 6 photos (2025/01). Images exported; rebuild as a native Astro gallery. |
| Privacy Policy | **rewrite** | Boilerplate tied to WordPress/AdSense/GTM. Rewrite for whatever tracking the new site actually uses. |

## Notes
- 2025/01 photo originals (~50 MB) were not downloaded; resized versions up to 2048px were. Enough for the web.
- Post `description:` fields come from WP excerpts. Yoast meta descriptions (if better) are in `raw/*.json` under `yoast_head_json`.
- Category archives (/category/<name>/) exist on the live site; see raw/categories.json.
