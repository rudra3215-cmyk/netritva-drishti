# Decisions

Small choices made while building, so the production team knows why.

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-10 | Next.js pinned to 15.5 (the brief says 15), TypeScript 5.9, Tailwind 4 | Match the brief; Next 16 and TS 7 are newer than the brief assumes. |
| 2026-12-10 | shadcn/ui style components written by hand in `src/components/ui` instead of running the shadcn CLI | Same look and API, no interactive CLI step, fewer files. |
| 2026-12-10 | Fonts from `@fontsource` packages, not `next/font/google` | The demo laptop may be offline; Google Fonts fetches at build time. |
| 2026-12-10 | Auth.js v5 with a Credentials provider named `demo` that only works when `DEMO_MODE=true` | Role picker for the demo. Magic link left for production. |
| 2026-12-10 | Middleware runs on the Node runtime | Lets Auth.js share one config with the database lookup. Fine for a laptop demo. |
| 2026-12-10 | Campaign choice stored in a cookie (`drishti_campaign`), theme in `drishti_theme` | Simple, server-rendered, survives reloads. |
| 2026-12-10 | Every table carries `campaign_id` (directly or through its seat) | One database holds both states; queries always scope by campaign. |
| 2026-12-10 | Results store `margin` as signed: positive means the client party won by that much | One number drives colouring and the "close fight" rule. |
| 2026-12-10 | `pnpm db:reset` drops and recreates the schema, then migrates and seeds | One command to get back to a clean demo. |
| 2026-12-10 | Playwright reads `PW_CHROMIUM_PATH` if set | Lets CI containers use a preinstalled browser; unset on a laptop. |
| 2026-12-10 | Docker is the default database. The local Postgres 16 server works too, with the same `DATABASE_URL` | The build container had no Docker daemon. |
| 2026-12-10 | Seat lists come from the Wikipedia constituency list pages (which cite ECI and CEO data), parsed once into `seed/seats/*.json` | Real names and numbers without typing 473 rows by hand. The file is checked in, so the demo needs no internet. |
| 2026-12-10 | UP clusters are the 18 revenue divisions; UK regions are Garhwal and Kumaon | Public, stable groupings that party teams already use. |
| 2026-12-10 | Waves are worked out from config: wave 0 = named seats, wave 1 = lost by under 5,000 (sample margins), wave 2 = the next closest seats up to the configured count, wave 3 = the rest | Follows the wave rules in the config, so real results would re-sort the waves on their own. |
| 2026-12-10 | In the demo, waves 0 and 1 are live | Shows a war room partway through the campaign. Labelled as sample. |
| 2026-12-10 | Sample sources are generated relative to the day the seed runs (last 30 nights) | The demo always looks like "last night", whatever day it is shown. Run `pnpm db:seed` on the morning of a demo. |
| 2026-12-10 | Issues are grouped by seat and topic; the statewide view groups by topic across the state | Simple and explainable. The M3 pipeline uses the same rule. |
| 2026-12-10 | Trend compares the last 2 nights with the 3 nights before, and needs a change of at least 1 item a night | One noisy night should not flip the arrow in front of leaders. |
| 2026-12-10 | Booth map uses Leaflet; street tiles are optional and the booth dots draw without them | Works offline. A cached tile set is planned for milestone 8. |
| 2026-12-10 | Raw SQL subqueries use explicit table aliases | Drizzle can drop table names inside sql``, which silently matched the wrong column. |
