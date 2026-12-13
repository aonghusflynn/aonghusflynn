# T4 Routes
Station: builder. Depends on: T2, T3 (approved).
Implement every path in docs/SPEC.md "Information architecture". Posts are served at their `permalink`.
Archived posts build with `noindex` and are excluded from indexes, RSS and sitemap.
Homepage intro copy: use a clearly marked placeholder; a human writes the final text.
Done when: every `originalUrl` path from content-export/inventory.csv returns 200 in `astro preview`.
