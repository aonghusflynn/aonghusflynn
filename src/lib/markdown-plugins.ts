/**
 * Sätteri hast plugins for Markdown content (Astro 7's default processor).
 */
import type { SatteriProcessorOptions } from "@astrojs/markdown-satteri";
import { PROSE_SIZES } from "./image-sizes";

type HastPlugin = NonNullable<SatteriProcessorOptions["hastPlugins"]>[number];

/**
 * Wrap tables in a focusable region that scrolls horizontally on small screens.
 * Regions are landmarks, so each gets a unique label: "Table 1", "Table 2", ...
 */
export const wrapTables: HastPlugin = {
  name: "wrap-tables",
  element: {
    filter: ["table"],
    visit(node, ctx) {
      const count = ((ctx.data.tableCount as number | undefined) ?? 0) + 1;
      ctx.data.tableCount = count;
      ctx.wrapNode(node, {
        type: "element",
        tagName: "div",
        properties: {
          className: ["table-wrap"],
          role: "region",
          ariaLabel: `Table ${count}`,
          tabIndex: 0,
        },
        children: [],
      });
    },
  },
};

/** Give Markdown images a `sizes` that matches the prose column; Astro passes it to getImage. */
export const proseImageSizes: HastPlugin = {
  name: "prose-image-sizes",
  element: {
    filter: ["img"],
    visit(node, ctx) {
      if (!node.properties?.sizes) ctx.setProperty(node, "sizes", PROSE_SIZES);
    },
  },
};

/**
 * An image that opens the page (alone in the first block of the Markdown body)
 * is above the fold, so it loads eagerly with high priority; Astro passes both
 * attributes through. Every other Markdown image keeps loading="lazy".
 */
export const eagerLeadImage: HastPlugin = {
  name: "eager-lead-image",
  element: {
    filter: ["img"],
    visit(node, ctx) {
      const p = ctx.parent(node);
      if (p.type !== "element" || p.tagName !== "p") return;
      if (p.children.filter((c) => c.type === "element").length !== 1) return;
      const root = ctx.parent(p);
      if (root.type !== "root") return;
      const first = root.children.findIndex((c) => c.type === "element");
      if (ctx.indexOf(p) !== first) return;
      ctx.setProperty(node, "loading", "eager");
      ctx.setProperty(node, "fetchpriority", "high");
    },
  },
};
