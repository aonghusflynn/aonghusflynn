# Factory log

- 2026-12-13 18:29 foreman: started; T1 ready, worktree ../wt-T1 (branch T1), builder build-t1 in pane w4:p3
- 2026-12-13 18:31 build-t1: done (Astro 7.5.1 scaffold, result file tickets/T1.result.json)
- 2026-12-13 18:31 foreman: npm run build && npm run check pass in wt-T1 (0 errors/warnings)
- 2026-12-13 18:31 review-t1: APPROVE
- 2026-12-13 18:31 foreman: merged T1 into main (--no-ff), removed wt-T1, closed panes w4:p3 and w4:p4
- 2026-12-13 18:34 foreman: T2 ready, worktree ../wt-T2, builder build-t2 in pane w4:p5
- 2026-12-13 18:34 foreman: T3 ready, worktree ../wt-T3, builder build-t3 in pane w4:p6
- 2026-12-13 18:36 build-t2: done (result tickets/T2.result.json)
- 2026-12-13 18:36 foreman: build && check pass in wt-T2
- 2026-12-13 18:36 foreman: review-t2 started in pane w4:p7
- 2026-12-13 18:37 review-t2: APPROVE (prose diffed against content-export; only path rewrites and Portfolio plugin markup removed)
- 2026-12-13 18:37 foreman: merged T2 into main (--no-ff), removed wt-T2, closed panes w4:p5 and w4:p7
- 2026-12-13 18:39 build-t3: done (result tickets/T3.result.json, 12 screenshots in docs/screens/)
- 2026-12-13 18:39 foreman: build && check pass in wt-T3; no merge conflicts with main
- 2026-12-13 18:39 foreman: review-t3 started in pane w4:p8
- 2026-12-13 18:40 review-t3: APPROVE with 3 nits (image sizes, stacked-heading spacing, axe deps not in package.json)
- 2026-12-13 18:40 foreman: sent build-t3 fixes: mobile table mid-word breaks, nits 1-2; nit 3 deferred to T6
- 2026-12-13 18:46 build-t3: fixes committed (25c6bfd); foreman reran build && check (pass); screenshots sent to Aonghus for design approval
- 2026-12-13 18:49 Aonghus: approved T3 design
- 2026-12-13 18:49 foreman: merged T3 into main (--no-ff), build && check pass on main, removed wt-T3, closed panes w4:p6 and w4:p8
- 2026-12-13 18:50 foreman: found wt-T4 (branch T4) with uncommitted work from an unknown session, based on pre-fix T3; Aonghus chose to keep it
- 2026-12-13 18:50 foreman: committed T4 WIP as is (09bdd9f), merged main into T4 cleanly (fcfc2e3); build && check pass
- 2026-12-13 18:50 foreman: builder build-t4 started in pane w4:p9 to finish T4
- 2026-12-13 18:53 build-t4: done (97d8333, result tickets/T4.result.json)
- 2026-12-13 18:53 foreman: build && check pass in wt-T4; no merge conflicts with main
- 2026-12-13 18:53 foreman: review-t4 started in pane w4:pA
- 2026-12-13 18:55 review-t4: APPROVE, 4 non-blocking notes (sitemap noindex check fragile, placeholder home description, About needs rewrite, no-slash URLs 404 in preview)
- 2026-12-13 19:02 foreman: found actions not taken by this foreman: main merged T3 pre-approval at 18:42 (45dd3d8) and pushed to origin/main at 18:43; T4 merged into main at 18:54 (3acaef8); T5 branch/worktree created 18:54, committed 18:57, merged 18:59 (f3950df). No T6 branch, worktree or agent exists. Paused; reported to Aonghus.
- 2026-12-13 19:04 Aonghus: review T5 before T6
- 2026-12-13 19:04 foreman: build, check and test:seo pass in wt-T5 (26 pages); review-t5 started in pane w4:pB on 3acaef8...T5; closed review-t4 pane w4:pA
- 2026-12-13 19:06 review-t5: REQUIRED FIXES (5 in scripts/check-seo.ts: placeholder copy passes, canonical self-match, robots Disallow, sitemap completeness, _redirects staleness) + 2 should-fix; output itself correct. Reported to Aonghus.
- 2026-12-13 19:17 foreman: Aonghus asked to start T6. Before starting, found more outside actions: T5 review fixes committed 19:09 (5bcb608), merged into main 19:10 (e727fb6), main and T5 branch pushed to origin 19:12; T5 marked blocked on homepage copy; wt-T4/wt-T5 worktrees and local T4/T5 branches removed. T6 not started; reported to Aonghus.
- 2026-12-13 19:19 foreman: main moved to b817b14 (outside actor committed and pushed docs/factory-log.md at 19:18)
- 2026-12-13 19:19 Aonghus: start T6 (repeated after risks raised); placeholder test:seo failure treated as known exception
- 2026-12-13 19:19 foreman: worktree ../wt-T6 from b817b14; tester build-t6 in pane w4:pC; closed stale panes w4:p9, w4:pB
- 2026-12-13 19:26 build-t6: done (60c4082); checks_passed false only for known placeholder exception
- 2026-12-13 19:26 foreman: reran in wt-T6: build, check, test:links (579 links, 22 old URLs, 0 failures), test:lighthouse (all assertions pass) pass; test:seo fails only on placeholder
- 2026-12-13 19:26 foreman: review-t6 started in pane w4:pD
- 2026-12-13 19:34 review-t6: REQUIRED FIXES (test:lighthouse can audit the wrong server on :4322); test:links verified against 23 planted faults
- 2026-12-13 19:34 foreman: sent fixes to build-t6
- 2026-12-13 19:40 build-t6: fixes committed (b633301)
- 2026-12-13 19:40 foreman: reran build, check, test:links, test:lighthouse (pass); test:lighthouse fails fast with port 4322 occupied; test:seo only placeholder; review-t6 re-review requested
- 2026-12-13 19:43 review-t6: APPROVE on re-review (b633301)
- 2026-12-13 19:43 foreman: merged T6 into main (--no-ff), removed wt-T6 and branch T6, closed panes w4:pC and w4:pD
- 2026-12-13 19:44 Aonghus: start T7 with Gemini
- 2026-12-13 19:44 foreman: worktree ../wt-T7 from a7115ed; review-t7 (gemini) in pane w4:pE, reviewing 4346fd4...HEAD
- 2026-12-13 19:46 review-t7: Gemini API 403 PERMISSION_DENIED / SUBSCRIPTION_REQUIRED (no valid license); no review done. Reported to Aonghus.
- 2026-12-13 19:48 foreman: quit Gemini in w4:pE; started Antigravity (agy) as review-t7; blocked on folder-trust prompt for wt-T7 (left for Aonghus). agy model shown: Claude Opus 5.5 (Low).
- 2026-12-13 19:51 Aonghus: Antigravity running Gemini 4 Neon in w4:pE; foreman renamed it review-t7 and sent the T7 review prompt
- 2026-12-13 19:52 review-t7: blocked on Antigravity file-access prompt for wt-T7/.git (Herdr reported idle); left for Aonghus
- 2026-12-13 19:58 review-t7 (Antigravity, Gemini 4 Neon): BLOCK (8ce2621) on homepage placeholder copy only; all engineering checks pass. Not merged; reported to Aonghus.
- 2026-12-13 20:00 Aonghus: merge T7 review into main; foreman merged T7 (--no-ff), removed wt-T7 and branch T7, closed pane w4:pE. T7 status blocked on homepage copy; T8 waiting.
- 2026-12-13 20:02 Aonghus: push everything; foreman pushed main to origin (fast-forward b817b14..cc3d192). Local T1-T3 branches and origin/T5 had already been deleted by someone else.
- 2026-12-13 20:32 Aonghus: homepage copy written; foreman stripped template labels at his request, set placeholder false (ec60fab); build, check, test:seo, test:links pass
- 2026-12-13 20:32 foreman: T7 re-review: worktree ../wt-T7 (branch T7-recheck) from ec60fab; review-t7 (agy, gemini-4-neon-high) in pane w4:pF
- 2026-12-13 20:36 review-t7 (agy, Gemini 4 Neon): PASS (9082cda) after homepage copy
- 2026-12-13 20:36 foreman: merged T7-recheck into main (--no-ff), removed wt-T7 and branch T7-recheck, closed pane w4:pF. T8 next (human-gated).
- 2026-12-13 20:46 Aonghus: chose Cloudflare Pages (free tier) for T8
- 2026-12-13 20:46 foreman: worktree ../wt-T8 from 376e100; integrator build-t8 in pane w4:pG (prepare only: no deploy, no Cloudflare, no DNS)
- 2026-12-13 20:52 build-t8: done (489323c), status blocked on human steps; found no 404 page
- 2026-12-13 20:52 foreman: build, check, test:seo, test:links pass in wt-T8; review-t8 started in pane w4:pH
- 2026-12-13 20:54 review-t8: REQUIRED FIXES (DNSSEC handling in LAUNCH.md) + 3 recommended (CAA, cutover order, rollback order); sent all to build-t8
- 2026-12-13 20:55 build-t8: fixes committed (55642d0); foreman reran build, check, test:seo, test:links (pass); review-t8 re-review requested
- 2026-12-13 20:56 review-t8: re-review, 1 required fix left (rollback DNSSEC order) + 2 nits; sent to build-t8
- 2026-12-13 20:56 build-t8: fix committed (0bab52c); build, check, test:links pass; review-t8 re-review requested
- 2026-12-13 20:57 review-t8: APPROVE (0bab52c)
- 2026-12-13 20:57 foreman: merged T8 into main (--no-ff), removed wt-T8 and branch T8, closed panes w4:pG and w4:pH. T8 status blocked on human steps (404 page, deploy, DNS). Factory stopped at T8 gate.
- 2026-12-13 21:47 Aonghus: add 404 ticket and push main; foreman wrote tickets/T9-404.md (blocked on 404 copy from Aonghus) and pushed main
- 2026-12-13 22:17 Aonghus: approved draft 404 copy and /feed/, /comments/feed/ -> /rss.xml redirects; added to T9 ticket
- 2026-12-13 22:17 foreman: worktree ../wt-T9; builder build-t9 in pane w4:pJ
- 2026-12-13 22:20 build-t9: done (683325f); foreman reran build (27 pages), check, test:seo, test:links (pass), verified copy verbatim, noindex, not in sitemap; review-t9 in pane w4:pK
- 2026-12-13 22:21 review-t9: APPROVE (683325f), 5 non-blocking notes
- 2026-12-13 22:21 foreman: merged T9 into main (--no-ff), removed wt-T9 and branch T9, closed panes w4:pJ and w4:pK, pushed main
2026-12-13 23:42 T9 follow-up merged: 404 sitemap comment corrected; test:links redirect targets limited to pages and .xml (bad .webp target verified to fail)
2026-12-13 23:44 Feed stubs fixed: file targets (/rss.xml) no longer get Astro meta-refresh stubs; _redirects unchanged; build/check/test:seo/test:links pass
2026-12-13 23:45 README updated: all npm scripts listed (redirects, import:content, each test), done checklist includes test:links
2026-12-13 23:46 Homepage placeholder flag, comments and CSS removed; build/check/test:seo/test:links pass
2026-12-13 23:47 Favicon dark-mode contrast fixed: #151517 on #f0916b (7.79:1); light mode unchanged (6.27:1)
2026-12-13 23:49 T5/T6 result files updated: done, checks_passed true (rerun on main: build, check, test:seo, test:links, test:lighthouse 100s); original notes kept. Main checkout was missing @lhci/cli; ran npm ci
2026-12-13 23:54 Portfolio alt text added for 6 photos (drafted from the images, approved by Aonghus); new eagerLeadImage plugin makes a Markdown image that opens the page load eagerly (only /portfolio/ affected); build/check/test:seo/test:links/test:lighthouse pass
2026-12-14 07:22 Post image alt text added (6 body images, 5 heroes via new heroAlt field, also og:image:alt/twitter:image:alt), approved by Aonghus; only image lines changed in posts; build/check/test:seo/test:links/test:lighthouse pass
2026-12-14 07:25 Post descriptions set for all 7 posts (5 from Aonghus's Yoast copy, Rituals apostrophe fixed; Interaction Bank and Killiney Hill drafted and approved); no cut-off excerpts left in posts or RSS; build/check/test:seo/test:links/test:lighthouse pass
2026-12-14 21:13 Aonghus created a Cloudflare Workers project (aonghusflynn) with Workers Builds; first build failed (no wrangler config; wrangler auto-ran astro add cloudflare). Added assets-only wrangler.jsonc and 301s for slashless old URLs (30 rules). Verified locally with wrangler dev: test:remote (no lighthouse) passes; build/check/test:seo/test:links pass. Nothing deployed by foreman. LAUNCH.md still describes Pages.
