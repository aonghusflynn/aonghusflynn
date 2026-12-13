/**
 * Writes public/_redirects (Cloudflare Pages) from the rules in
 * scripts/redirect-rules.ts. Run: npm run redirects
 */
import { writeFileSync } from "node:fs";
import { REDIRECTS_HEADER, redirectRules } from "./redirect-rules.ts";

const rules = redirectRules();
writeFileSync(
  new URL("../public/_redirects", import.meta.url),
  `${REDIRECTS_HEADER}\n${rules.join("\n")}\n`,
);
console.log(`public/_redirects: ${rules.length} rule(s)`);
