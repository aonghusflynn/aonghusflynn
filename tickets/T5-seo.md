# T5 SEO and feeds
Station: builder. Depends on: T4.
Head component outputs title, description, canonical, OG and Twitter tags, `article:published_time`,
JSON-LD (`Person` on home/about, `BlogPosting` on posts). Generate sitemap (excluding noindex pages),
RSS (non-archived posts), robots.txt pointing at the sitemap. Write `public/_redirects` from
content-export/redirects.txt plus `/cv/ /about/ 301` and `/privacy-policy-2/ /privacy/ 301`.
Done when: every page has a unique title and description (add a script that asserts this over `dist/`).
