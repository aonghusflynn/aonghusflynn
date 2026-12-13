# Launch runbook: Cloudflare Pages and DNS cutover (T8)

This runbook is for a human to follow. No agent has deployed anything, run
wrangler, called the Cloudflare API, changed DNS or touched the WordPress site.
The site builds and passes every local check. The steps below put it on
Cloudflare Pages (free tier), check it there and then move
`www.aonghusflynn.com` and the apex `aonghusflynn.com` over to it.

Values in `<angle brackets>` are placeholders. Fill them in from your own
accounts. Do not copy guessed values.

## 0. Before you start

**Open items found while preparing T8**

1. **No 404 page.** `dist/` has no `404.html`. Without one, Cloudflare Pages
   [treats the project as a single-page app][pages-404] and returns the homepage
   with **200** for every unknown URL. That creates soft 404s, duplicate content
   and hides broken links. `npm run test:remote` fails on this (`[no-404]`) until
   a `src/pages/404.astro` exists. It needs copy and design, so it was not added
   here. Give it its own ticket before cutover.
2. **WordPress feed URLs.** `/feed/`, `/comments/feed/`, `/tag/<x>/` and
   `/page/N/` are not in `inventory.csv` or the non-negotiables, and the new site
   does not handle them. Feed readers subscribed to `/feed/` will break. If you
   want `/feed/ /rss.xml 301`, add it to `src/lib/redirects.ts` and run
   `npm run redirects`. `test:remote` prints what these URLs return as
   information only.
3. **GitHub is behind local `main`.** When this was written, `origin/main` was at
   `e2b5262`, which is before the homepage copy (`ec60fab`) and the T7 re-review.
   Cloudflare builds from GitHub. Merge T8 and push `main` before connecting
   the repo (step 1).

**Tools you need locally:** Node 24 (`.nvmrc`; `package.json` engines need
`>=22.23.4`), npm, `dig`, `curl`, and Chrome (for Lighthouse).

```sh
npm ci
npm run build && npm run check && npm run test:seo && npm run test:links
```

## 1. Create the Pages project (pick ONE of 1A or 1B)

Choose carefully. A Direct Upload project
[cannot be switched to Git integration later][direct-upload]. You would have to
create a new project.

### 1A. Git integration (recommended): every push to `main` deploys

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** tab →
   **Connect to Git** (Import an existing Git repository). The dashboard puts
   Workers first, so look for the Pages option.
2. Authorise the Cloudflare GitHub app for `aonghusflynn/aonghusflynn` only.
3. Settings:

   | Setting                 | Value                                         |
   | ----------------------- | --------------------------------------------- |
   | Project name            | `<project>` e.g. `aonghusflynn-com`           |
   | Production branch       | `main`                                        |
   | Framework preset        | **Astro**                                     |
   | Build command           | `npm run build`                               |
   | Build output directory  | `dist`                                        |
   | Root directory          | *(leave empty)*                               |
   | Environment variable    | `NODE_VERSION` = `24`                         |

   `NODE_VERSION=24` matches `.nvmrc`. The build image also reads `.nvmrc`, but
   setting it explicitly protects against a changed default. No other
   environment variables or secrets are needed.
4. **Save and Deploy.** The build runs `npm ci` (lockfile present) and then
   `npm run build`. The build log should end with `26 page(s) built` and
   `sitemap-index.xml created`.
5. The production deployment is served at `https://<project>.pages.dev` (the
   dashboard shows the exact subdomain; Cloudflare adds a suffix if the name is
   taken). Each other branch or PR gets a preview at
   `https://<branch>.<project>.pages.dev`, and each commit at
   `https://<hash>.<project>.pages.dev`.

### 1B. Direct upload with wrangler (no GitHub connection)

wrangler is not a dependency of this repo. Run it with `npx`, pinned to the
major version current when this was written (4.x):

```sh
npx wrangler@4 login                       # opens a browser; your Cloudflare account
npx wrangler@4 pages project create <project> --production-branch=main
npm ci && npm run build                    # dist/ includes _redirects
npx wrangler@4 pages deploy dist --project-name=<project> --branch=preview   # preview deploy
# after it checks out (step 2):
npx wrangler@4 pages deploy dist --project-name=<project> --branch=main      # production deploy
```

Always deploy from a clean build of committed `main` (`git status` clean). wrangler
uploads whatever is in `dist/`. Never commit a wrangler API token; `wrangler login`
stores credentials outside the repo.

## 2. Rerun the T6 checks against the deployment

`npm run test:remote` runs the T6 checks over HTTP against any base URL. It only
sends GET requests. Lighthouse reports go to `.lighthouseci/remote-reports/`
(gitignored).

```sh
npm run test:remote -- https://<project>.pages.dev --verbose
npm run test:remote -- https://<branch>.<project>.pages.dev --no-lighthouse   # a preview URL
```

What it checks:

1. Every old WordPress URL (10 from `content-export/inventory.csv` + 12
   category archives) and every `_redirects` rule. Each must answer 200 with a
   real page, or exactly one 301 to the rule's target, and that target must answer 200.
2. The slashless form of each (`/cv`, `/portfolio`, …). It must end at the
   same page as the slashed form, through 301/308 only.
3. Every URL in the deployed sitemap and `rss.xml`, plus `/`, `/rss.xml`,
   `/sitemap-index.xml` and `/robots.txt`. Each must answer 200 directly.
4. A made-up path must answer **404** (see item 1 under Open items).
5. Lighthouse on mobile, with the same four pages and the same `>= 0.95`
   thresholds as `lighthouserc.json`.
6. Information only: what `/feed/`, `/feed`, `/comments/feed/` and
   `/_redirects` return, and whether an `X-Robots-Tag: noindex` header is present.

**Run Lighthouse on the production `https://<project>.pages.dev` URL, not on a
preview URL.** Cloudflare adds [`X-Robots-Tag: noindex`][preview-noindex] to
preview deployments, so Lighthouse SEO fails `is-crawlable` there. For preview
URLs, use `--no-lighthouse`. The canonical tags point at `www.aonghusflynn.com`
on purpose. Lighthouse's canonical audit accepts a cross-domain canonical.

The local checks are unchanged: `npm run test:links` (models `_redirects` over
`dist/`) and `npm run test:lighthouse` (local preview on :4322).

### What only Cloudflare can confirm (all covered by `test:remote`)

| Question                                                                 | Expected                                   | test:remote rule              |
| ------------------------------------------------------------------------ | ------------------------------------------ | ----------------------------- |
| Does `_redirects` win over the meta-refresh stubs in `dist/cv/`, `dist/privacy-policy-2/`, `dist/category/uncategorized/`, `dist/category/web-development/javascript/`? | 301 with `Location` = target, never 200 + stub | `redirect-status`             |
| Slashless `/cv`, `/privacy-policy-2`, `/category/uncategorized`, …      | 301/308 hops ending at `/about/`, `/privacy/`, `/blog/` | `slashless-*`         |
| Slashless post and page URLs (`/portfolio`, `/2019/01/13/rituals`)       | 308 → slashed URL → 200                    | `slashless-*`                 |
| Unknown URL                                                              | 404                                        | `no-404`                      |
| `/feed/`, `/feed`                                                        | your decision (item 2 under Open items)    | informational                 |

To spot-check by hand:

```sh
B=https://<project>.pages.dev
curl -sI $B/cv/ | grep -iE '^(HTTP|location)'        # expect 301, location: /about/
curl -sI $B/cv  | grep -iE '^(HTTP|location)'        # expect 301/308
curl -sI $B/no-such-page/ | head -1                  # expect 404 (fails until 404 page exists)
curl -sI $B/ | grep -iE '^(HTTP|content-type|x-robots-tag)'
```

Do not continue to DNS until `test:remote` passes on the production pages.dev URL.

## 3. DNS cutover

### 3.1 Record the current DNS first (required for rollback)

Write down the **current** records before you change anything. The rollback
depends on them, and nobody has recorded them yet. Do not reconstruct them from
memory.

1. From your current DNS provider's panel, export the zone or screenshot it: every
   record for `aonghusflynn.com` and `www`, including **MX, TXT (SPF/DKIM/DMARC,
   site verifications), CAA**, the TTLs and the registrar's nameservers.
   Also note whether **DNSSEC** is on in the registrar's panel. If it is, record
   the DS record shown there.
2. Also record what the public sees:

   ```sh
   for t in NS A AAAA CNAME MX TXT CAA; do dig +noall +answer aonghusflynn.com $t; done
   for t in A AAAA CNAME; do dig +noall +answer www.aonghusflynn.com $t; done
   dig +noall +answer aonghusflynn.com DS        # any output = DNSSEC is on (note the TTL)
   whois aonghusflynn.com | grep -i 'name server'
   ```

   Save the output to a dated file outside the repo. It may include
   verification tokens, so do not commit it.
3. Optional, run by you: `curl -sI http://aonghusflynn.com/` and
   `curl -sI https://aonghusflynn.com/` to record how WordPress redirects the
   apex today.
4. If DNS is not on Cloudflare, lower the TTL of the apex and `www` records to 300s
   at least one old TTL before cutover.
5. **CAA.** If step 2 found CAA records, they must allow the certificate
   authorities Cloudflare uses for Pages custom domains. Otherwise the
   certificate stays *pending* in 3.3. Check the current list in
   [Cloudflare's CAA documentation][caa] (at the time of writing:
   `letsencrypt.org`, `pki.goog` and `ssl.com`). Add any missing `issue` records
   before cutover, keeping the existing ones. If there are no CAA records,
   nothing needs doing.

### 3.2 Put the zone on Cloudflare (only if it is not already there)

Pages can attach `www` with a plain CNAME from any DNS provider, but
[an apex custom domain needs the zone on Cloudflare][custom-domains]. Do this as
its own step, days before the cutover, so that nothing changes for visitors:

1. **DNSSEC first.** If 3.1 found a DS record, turn DNSSEC **off** at the
   registrar (which removes the DS record). Then wait until
   `dig +noall +answer aonghusflynn.com DS` returns nothing and the recorded DS
   TTL has passed. If you change nameservers while the old DS record is still
   published, resolvers that validate DNSSEC cannot resolve the domain at all
   (web and email) until it expires. If the registrar is also your current DNS
   host, remove the DS record first. Turn off zone signing only after the DS
   TTL has passed, if the panel lets you separate the two steps. If there is
   no DS record, skip this step.
2. Cloudflare dashboard → **Add a domain** → `aonghusflynn.com` → Free plan.
3. Compare the imported records with your record from 3.1, line by line,
   especially MX and TXT. Add anything missing. Set the apex and `www` records
   that point at the WordPress host to **DNS only** (grey cloud), so WordPress is
   served exactly as before.
4. At the registrar, change the nameservers to the two Cloudflare gives you.
   Wait until Cloudflare shows the zone as **Active**.
5. Check that WordPress and email still work. You now have a working baseline on
   Cloudflare DNS.
6. If DNSSEC was on before: in Cloudflare, go to **DNS → Settings → DNSSEC → Enable**,
   then add the DS record Cloudflare shows at the registrar. Wait for the
   dashboard to show DNSSEC as active.

### 3.3 Cutover

1. **Apex → www redirect first.** The canonical is `https://www.aonghusflynn.com`,
   and `_redirects` cannot match on hostname. Go to **Rules → Redirect Rules → Create**:
   - When: Hostname equals `aonghusflynn.com`
   - Then: Dynamic, expression `concat("https://www.aonghusflynn.com", http.request.uri.path)`,
     status **301**, **Preserve query string** on.

   With this rule in place before the apex is attached to Pages, the apex never
   serves a duplicate copy of the site. The rule only acts on proxied (orange
   cloud) traffic, so it does nothing while the apex record is still DNS only
   (as set up in 3.2). If the apex is already proxied, the apex redirects to
   `www`, which is still WordPress, as soon as you save the rule.
2. **www:** Pages project → **Custom domains** → **Set up a custom domain** →
   `www.aonghusflynn.com`. If a `www` record already exists, Cloudflare asks to
   replace it (or you delete it first). It becomes a proxied CNAME to
   `<project>.pages.dev`. Wait until the domain shows **Active** (certificate issued).
3. **Apex:** add `aonghusflynn.com` as a second custom domain in the same way, so
   the apex has a proxied record and a certificate. From this point the rule in
   step 1 redirects it to `www`.
4. **SSL/TLS → Edge Certificates → Always Use HTTPS**: on.
5. Verify:

   ```sh
   npm run test:remote -- https://www.aonghusflynn.com --verbose
   curl -sI https://aonghusflynn.com/cv/ | grep -iE '^(HTTP|location)'   # 301 -> https://www.aonghusflynn.com/cv/
   curl -sI http://www.aonghusflynn.com/ | grep -iE '^(HTTP|location)'   # 301 -> https
   dig +short www.aonghusflynn.com
   ```

   Also check that email still arrives (MX untouched).
6. After it passes: in Google Search Console, submit
   `https://www.aonghusflynn.com/sitemap-index.xml` and check Page indexing over the
   next few weeks. **Keep the WordPress hosting running** for the rollback window
   (at least 2 weeks). Cancel it only after that.

## 4. Rollback

**A bad deploy, DNS fine:** Pages project → **Deployments** → pick the last good
deployment → **Rollback to this deployment**. Or revert the commit on `main`
and push.

**Back to WordPress (DNS):** use only the values you recorded in 3.1.

1. **DNS → Records**: edit the apex and `www` records back to exactly what you
   recorded in 3.1 (type, value, TTL), as **DNS only** (grey cloud). This
   replaces the CNAMEs to `<project>.pages.dev`. Do this first, so traffic goes to
   WordPress straight away. If the recorded type differs from the current one
   (for example, an A record was recorded but the record is now a CNAME), you
   cannot edit it in place. Delete the current record, then add the recorded one
   straight away.
2. Disable the apex → www Redirect Rule (3.3 step 1), so the apex behaves as it did
   on WordPress.
3. Only then go to Pages project → **Custom domains** and remove `www.aonghusflynn.com`
   and `aonghusflynn.com`. If you removed them first, `www` would briefly be a
   proxied CNAME to a project that no longer serves that hostname. Afterwards,
   check in **DNS → Records** that the records you restored in step 1 are still
   there and unchanged.
4. **Caching → Purge Everything.**
5. Check with `dig` and `curl -sI` that the answers match your 3.1 record.
6. Moving the nameservers back to the old provider is only needed if Cloudflare
   DNS itself is the problem. **DNSSEC first**, if you enabled it on Cloudflare
   (3.2 step 6), in this order:
   1. Remove the DS record at the registrar.
   2. Wait until `dig +noall +answer aonghusflynn.com DS` returns nothing **and**
      the DS TTL has passed.
   3. Only then disable DNSSEC in Cloudflare. If you disable it while the DS
      record is still cached, the zone is published unsigned while resolvers
      still expect signatures, and they fail it.
   4. Then restore the recorded nameservers at the registrar. This can take
      up to 24–48 h to propagate.

   If you want DNSSEC again afterwards, turn it on with the old provider and use
   the DS record that provider gives you, not the one recorded in 3.1.

[pages-404]: https://developers.cloudflare.com/pages/configuration/serving-pages/#not-found-behavior
[direct-upload]: https://developers.cloudflare.com/pages/get-started/direct-upload/
[preview-noindex]: https://developers.cloudflare.com/pages/configuration/preview-deployments/
[custom-domains]: https://developers.cloudflare.com/pages/configuration/custom-domains/
[caa]: https://developers.cloudflare.com/ssl/edge-certificates/caa-records/
