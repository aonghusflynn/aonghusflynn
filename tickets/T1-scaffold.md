# T1 Scaffold
Station: builder. Depends on: nothing.
Create the Astro project at repo root (minimal template, TypeScript strict), add `@astrojs/sitemap`,
`@astrojs/rss`, `@astrojs/check`. Configure `site: "https://www.aonghusflynn.com"`, `trailingSlash: "always"`,
static output. Add npm scripts `build`, `check`, `preview`.
Done when: `npm run build && npm run check` pass on a clean clone; README lists the commands.
