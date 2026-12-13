# T8 Deploy (human-gated)
Station: integrator. Depends on: T7 pass. A human runs the DNS step.
Connect the repo to Cloudflare Pages (build `npm run build`, output `dist`), deploy to the pages.dev
preview URL, rerun T6 checks against it. Write the DNS cutover steps and the rollback (point DNS back
to the WordPress host) into docs/LAUNCH.md. Do not change DNS.
