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
