// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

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
    // Markdown images get srcset/sizes too.
    layout: "constrained",
  },
  markdown: {
    shikiConfig: {
      themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
    },
  },
});
