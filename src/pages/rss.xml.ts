import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { describe, getListedPosts } from "../lib/content";
import { SITE } from "../lib/site";

/** Feed of listed (non-archived) posts, newest first. */
export async function GET(context: APIContext) {
  const posts = await getListedPosts();
  return rss({
    title: SITE.name,
    description: `Posts by ${SITE.name}`,
    site: context.site ?? "https://www.aonghusflynn.com",
    trailingSlash: true,
    items: posts.map((post) => ({
      title: post.data.title,
      link: post.data.permalink,
      pubDate: post.data.pubDate,
      description: describe(post),
      categories: post.data.categories,
    })),
    customData: `<language>${SITE.lang.toLowerCase()}</language>`,
  });
}
