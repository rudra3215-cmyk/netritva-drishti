# Production notes for CaratSense

The prototype is built to run on one laptop for a demo. This file lists what CaratSense must change before real use. It was started in milestone 1 and filled out in milestone 8.

## Ownership and retention

- Netritva owns the code.
- Data is kept for one year, then deleted. The prototype has no retention automation. Production needs a nightly job that deletes or anonymises rows older than a year in `sources`, `field_reports`, `turnout_reports`, `outbox`, `audit_log` and the photo store, and that writes a record of what it removed.
- Backups must follow the same one year rule, or a deleted row lives on in a backup.

## Login and roles

- Replace the demo role picker with Auth.js email magic link (needs a database adapter and an SMTP or email API key) or the party's SSO. Remove the `demo` Credentials provider and the role picker page.
- Add a screen to invite users and change roles. Today roles come from the seed.
- Turn on two factor sign in for Admin and Point person.
- Middleware runs on the Node runtime in the prototype. For edge hosting, split the Auth.js config so middleware does not import the database.

## Security

- **Secrets.** Use a secret manager. `AUTH_SECRET` must be a strong random value. `ANTHROPIC_API_KEY` and any email or SMS key never sit in the repo or in `.env` files on shared machines.
- **Network.** Postgres must not be reachable from the internet. Serve the app over HTTPS only, with secure cookies and a strict content security policy.
- **Briefs.** PDFs carry the reader's name as a watermark. For stronger leak tracing, add an invisible per reader mark and log every download in `audit_log`.
- **Photos.** Field and proof of play photos sit in a local folder (`.uploads/`). Production needs object storage with signed links, virus scanning, stripping of photo location data (phones embed it), and the same one year deletion.
- **Rate limits.** Add limits on sign in, the field form and the brief APIs.
- **Review.** A security review and a penetration test before the first real campaign day.

## Scale

- The prototype seeds 6 demo seats in detail. A full campaign is 403 seats in UP and 70 in Uttarakhand, with about 1.6 lakh and 11,000 booths.
- The nightly run should process seats in parallel batches. pg-boss already supports more workers; run them as a separate process from the web server.
- Add indexes as real data arrives. The current ones cover the demo screens, and the war room home stays under 1 second on the seeded data.
- The field form on polling day is the busiest moment: thousands of turnout reports in a few minutes. Test it under load, and put the web servers behind a load balancer with at least two instances.
- Postgres should be a managed service with point in time recovery.

## Monitoring

- Each job already logs one structured line per step with its run id. Ship these logs to a central place and alert when a run fails, when a step takes far longer than usual, or when the brief is not ready by 06:30.
- Track page errors in the browser and on the server.
- A simple uptime check on the login page and on `/report` from outside the network.

## AI and model costs

- Real AI runs only with `DEMO_MODE=false` and a key. The default model is `claude-opus-5-5`, set by `ANTHROPIC_MODEL`.
- Each night has a token budget (`AI_TOKEN_BUDGET_PER_RUN`, default 2,000,000) shared by all steps. Admin shows tokens and an estimated cost for each run. The estimate uses list prices; check it against the real bill every month and keep the price table in `src/lib/ai/claude/pricing.ts` current.
- Before going live, measure a week of real nights at full seat count to set the budget, and try a lower effort setting or a smaller model for the classify step, which is the bulk of the calls. Keep any change only if the analysts see no drop in quality.
- Have native speakers review prompt output in every campaign language before relying on it. Languages the model writes poorly are marked "needs a native writer".
- Prompts are files with versions. Treat a prompt change like a code change: review it, and note the new version.

## Offline field form

- The service worker is deliberately small. Production should version its cache per release and cap how many queued reports a phone keeps.

## Data sources

- RSS feeds only, and only feeds whose terms allow it. Keep a record of each feed's terms in admin.
- No scraping, no private groups, no bought data, no individual voter data. These are rules of the product, not settings.
