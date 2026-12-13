// Axe + screenshots for the styleguide pages (T3). Its deps are not in package.json,
// and ESM resolves packages next to the script, so run a copy from a scratch dir:
//   mkdir -p /tmp/sg-qa && cp scripts/styleguide-qa.mjs /tmp/sg-qa/ && cd /tmp/sg-qa
//   npm init -y && npm i playwright-core @axe-core/playwright
//   node styleguide-qa.mjs http://localhost:4321 <repo>/docs/screens
// Needs `npm run build && npx astro preview` running and Google Chrome installed.
import { chromium } from "playwright-core";
import { AxeBuilder } from "@axe-core/playwright";
const [base, outDir] = process.argv.slice(2);
const pages = [["styleguide", "/styleguide/"], ["post", "/styleguide/post/"], ["page", "/styleguide/page/"]];
const viewports = [["desktop", { width: 1280, height: 900 }], ["mobile", { width: 390, height: 844 }]];
const browser = await chromium.launch({ channel: "chrome" });
let total = 0;
for (const scheme of ["light", "dark"]) {
  for (const [vname, viewport] of viewports) {
    const ctx = await browser.newContext({ viewport, colorScheme: scheme, deviceScaleFactor: vname === "mobile" ? 2 : 1 });
    const page = await ctx.newPage();
    for (const [name, path] of pages) {
      await page.goto(base + path, { waitUntil: "load" });
      // force lazy images to load for the screenshot
      await page.evaluate(async () => { for (const img of document.images) { img.loading = "eager"; } await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); });
      const res = await new AxeBuilder({ page }).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa","best-practice"]).analyze();
      total += res.violations.length;
      console.log(`${scheme} ${vname} ${path}: ${res.violations.length} violations`);
      for (const v of res.violations) console.log("  ", v.id, v.impact, v.help, v.nodes.map(n => n.target.join(" ")).slice(0,5).join(" | "));
      if (outDir) await page.screenshot({ path: `${outDir}/${name}-${vname}-${scheme}.png`, fullPage: true });
    }
    await ctx.close();
  }
}
await browser.close();
console.log("TOTAL", total);
process.exit(total ? 1 : 0);
