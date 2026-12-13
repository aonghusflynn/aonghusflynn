// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import { proseImageSizes, wrapTables } from "./src/lib/markdown-plugins.ts";

export default defineConfig({
  site: "https://www.aonghusflynn.com",
  trailingSlash: "always",
  output: "static",
  integrations: [
    sitemap({
      // Styleguide pages are noindex and stay out of the sitemap.
      filter: (page) => !new URL(page).pathname.startsWith("/styleguide/"),
    }),
  ],
  image: {
    // Markdown images get srcset too; sizes come from proseImageSizes.
    layout: "constrained",
  },
  markdown: {
    processor: satteri({ hastPlugins: [wrapTables, proseImageSizes] }),
    shikiConfig: {
      themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
    },
  },
});
