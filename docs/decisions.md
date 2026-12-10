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
