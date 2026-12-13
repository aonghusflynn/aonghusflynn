# T6 QA gate
Station: tester. Depends on: T5.
Add `npm run test:links` (link check over `dist/`, internal links must all resolve) and a Lighthouse CI
run on home, /blog/, one post and /about/ with the thresholds in AGENTS.md. Check every old URL from
inventory.csv against the built site including `_redirects`.
Done when: all checks pass, or the result file lists each failure with the page and the rule broken.
