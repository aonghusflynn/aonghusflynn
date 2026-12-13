import type { APIContext } from "astro";

export function GET({ site }: APIContext) {
  const sitemap = new URL("/sitemap-index.xml", site ?? "https://www.aonghusflynn.com");
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap.href}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
