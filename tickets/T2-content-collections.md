# T2 Content collections and import
Station: builder. Depends on: T1, and `content-export/` existing.
Define `posts` and `pages` collections with a zod schema matching the export frontmatter
(title, slug, pubDate, updatedDate, description, categories, tags, heroImage, originalUrl, permalink, status).
Copy `content-export/posts|pages/*.md` into `src/content/`, images into `src/assets/images/` and fix paths.
Clean leftover WordPress markup (block comments, empty paragraphs, `wp-image-*` classes). Do not rewrite prose.
Done when: build passes, every exported item is in a collection, no image 404s.
