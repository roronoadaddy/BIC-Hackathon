# MediBridge release review

## Deployment steps

1. Set `SITE_URL` to the public HTTPS origin and rebuild. Vercel's production
   project domain works as a fallback. An unconfigured build omits absolute
   URLs and returns a sitemap with no entries. Check the deployed HTML for
   canonical links on the home and directory pages. Check that the sitemap
   lists exactly those two pages. Keep demo listings out of production.
2. Deploy the updated recovery API with its server-only Supabase credential.
   Apply any missing migrations in order, ending with
   [the review and appointment policies](../supabase/migrations/20270111000000_protect_reviews_and_visit_status.sql).
   Run [the status query](../supabase/sql_editor_status.sql). The new rules
   protect future writes. They do not establish the provenance of old reviews.
3. Verify the [SQL checks](../supabase/checks.sql) in a disposable staging
   project using the documented accounts. Confirm a pending check-in can
   transition to follow-up and then to a saved review. Verify past appointment
   actions are unavailable and future visits can still be confirmed.
4. Exercise real email links, Google sign-in, image replacement and recovery
   with fictional data in staging. Confirm original host and HTTPS scheme
   reach the app through the deployment proxy. Apply provider quotas and
   deployment-wide rate limits for AI requests. A process-local concurrency
   limit does not cap total spend.

Do not commit a locally configured demo seed containing account addresses.
Keep the service key and both Gemini keys out of all public environment variables.

## Checks run in the workspace

| Check | Evidence | Coverage boundary |
| --- | --- | --- |
| Build and static analysis | Production build and ESLint passed. npm audit returned zero known advisories. | Dependency reports only cover published advisories. |
| JavaScript | Eight tests passed with `npm test`. | Covers parsing, origins, upload limits, directory matching, chat routing, recovery guards and Nepal date boundaries. |
| Browser | 47 page routes loaded in Chromium at 320 and 1366 pixels with no document overflow or uncaught page errors. Automated WCAG A/AA checks at mobile size returned no violations in the scanned states. | Synthetic roles and responses on localhost. Map tiles blocked. No physical device or screen reader testing. |
| Interactions | Mobile navigation, chat shortcut and Escape, password mismatch, city and specialty search, booking consent reset, PDF and CSV downloads passed. | No external invitations, real appointments, file submissions to Gemini or emergency actions. |
| HTTP | 33 checks covered 11 API routes with local fixtures. Checked origin handling, missing sessions, selected role checks, request parsing, upload consent, chat fallback and booking options. | Does not exercise all provider responses. |
| Database | All migrations ran in local PGlite with mock auth and storage schemas. 29 policy and booking checks passed. Repeated demo runs yielded four visits, four intakes and eight check-ins. | No live schema or data changes. |
| Production configuration | Public directory contained two profiles. Four dashboard routes redirected signed-out requests to login. None of the three configured private key values appeared in the 54 built browser JavaScript files. | Public read-only requests. No signed-in live workflows. |

The browser, API and database totals describe this review run. The reusable
repository tests are the Node suite and SQL checks. These results cannot
establish that every branch, style or external integration is correct.

## Design references

- Google Search Central recommends [absolute canonical links](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) and explains [why crawlers must see noindex directives](https://developers.google.com/search/docs/crawling-indexing/block-indexing). Workspace authentication and database policies remain the access controls.
- The [OWASP HTTP Headers Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html) informed the response headers. The current content security policy limits embedding, objects, base URLs and form submissions. It does not restrict script execution.
