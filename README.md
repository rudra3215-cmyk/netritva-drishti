# Netritva Drishti (prototype)

An AI war room for election campaigns. Every evening it collects public signals per assembly seat, ranks the issues, looks 3 to 5 days ahead, and drafts a 7 am brief. Analysts check every line, a point person approves, and only then is it sent.

This is a **prototype**. In demo mode every number on screen is sample data and is labelled that way.

## Run it

You need Node 22, pnpm 10, and Docker (or any Postgres 16).

```bash
cp .env.example .env
```

```bash
docker compose up -d
```

```bash
pnpm i && pnpm db:migrate && pnpm db:seed && pnpm dev
```

Open http://localhost:3000 and pick a role ("View as").

To start again from a clean database:

```bash
pnpm db:reset
```

## Present it

Sign in as **Admin** and open **Demo script** in the side bar, then press **Start the demo**. The story takes about five minutes in eight steps, each on the real screen:

1. It is 8 pm in Lucknow: run tonight's cycle on the war room home.
2. Drishti found tonight's issue: the seat page with a rising issue and its sources.
3. It looks ahead: the 3 to 5 day forecast.
4. It drafts, people check: the brief editor.
5. The party approves: the approval view.
6. 7 am: the brief on a phone, watermarked for its reader.
7. Every screen, cleared: the film bank and the screens map.
8. Every week, a scorecard.

A bar at the bottom of each screen says what to say and what to press, with **Back** and **Next**. It keeps its place if you click around or reload. The links for each step are worked out when you get there, so they always open tonight's seat and brief. Everything works offline in demo mode; the maps draw on a plain background without map tiles.

For a fresh evening before a meeting:

```bash
pnpm db:seed
```

## Demo mode

`DEMO_MODE=true` (the default in `.env.example`) gives you:

- a role picker instead of email login,
- the MockProvider instead of real AI calls (no keys needed),
- seeded sources instead of live feeds.

## Tonight's cycle

Sign in as **Admin** or **War room lead**, open **Admin**, and press **Run tonight's cycle**. You will see each step run in turn: ingest, classify, rank, forecast, draft. It stops there, because a person checks and approves every brief.

The same run from the command line:

```bash
pnpm pipeline:run --campaign up-2027
```

Add `--date 2026-12-10` to run for a given morning. In demo mode each step is slowed to a few seconds so a room can follow it; `DEMO_STEP_MS=0` makes it instant.

## Review, approve, send

1. Sign in as **Analyst**, open **Brief review**, and open a brief. Check each line (`j` / `k` move, `c` check, `e` edit). A line with no source cannot be checked: link one from the sources panel or delete the line. Then **Send for approval**.
2. Sign in as **Point person** and open **Approvals**. Approve, or send back with a note. Then **Send now** (it stands in for the 7 am send).
3. **Preview as reader** shows the brief on a phone with the reader's watermark, the outbox (one copy per reader, nothing leaves the system), and **Export PDF**.

PDF export uses Chromium. On a laptop, install it once:

```bash
pnpm exec playwright install chromium
```

## Message lab and film bank

1. Sign in as **Analyst** (reads Hindi, Awadhi, Bhojpuri, Garhwali) and open **Message lab**. Pick an issue; each language sits side by side. A local language draft stays "Needs native review" until a reader of that language ticks it. Bundeli is greyed out for the analyst.
2. Sign in as **Content**, check a Hindi film script, and press **Make film**. In **Film bank**, press **Mark edited**.
3. Sign in as **Point person**: the film waits in **Approvals**. Approve it.
4. Sign in as **Compliance**: **Submit to MCMC**, then **Record clearance**. The card shows the earliest play date (clearance date plus 2 days). **Schedule** a film on a screen: a date before that is refused, with the reason.

The yellow box at the top lists live seats with fewer cleared films than the target (UP 10, UK 5).

## Field form, screens, polling day, scorecard

- **Field form** (`/report`, sign in as **Field worker**, try it on a phone): pick a booth, write what you saw, tap topics, add a photo if you like. With no network the report waits on the phone and goes when the signal returns. The second tab sends booth turnout every 2 hours.
- **Screens**: map and list of every screen, the day's plays with proof photos, and dark screens or plays with no proof at the top. Compliance can add a proof photo.
- **Roll watch**: Form 6, 7 and 8 counts by seat and period, and the booths that changed most. Counts only, never names.
- **Polling day**: a rehearsal with sample figures. Turnout through the day against the 2022 pace, and the booths behind or late in each seat.
- **Scorecard**: the week per live seat, with spend against the limit. **Export CSV**. Compliance books expenses here, each to one candidate seat.

## Real AI (optional)

Demo mode needs no key: the built-in sample writer drafts everything and no AI call is made. To use Claude instead, put these in `.env`:

```bash
DEMO_MODE=false
ANTHROPIC_API_KEY=your-key
ANTHROPIC_MODEL=claude-opus-5-5
```

Then check the setup with one small call on made-up text:

```bash
pnpm ai:smoke
```

Prompts are plain text files in `src/lib/ai/prompts`. **Admin** shows which writer runs, the token budget per run, and the tokens and estimated cost of each run. Everything the model drafts still goes through review and approval, labelled AI drafted.

## Add a news feed

Sign in as **Admin**, open **Admin**, and use **Add a public RSS feed** under News feeds: a name, the feed's address and its language. Only public RSS feeds, and only ones whose terms allow it. In demo mode the cycle keeps reading the sample file and no internet is used; with `DEMO_MODE=false` the ingest step reads every feed that is on.

## Switch campaign

Use the state selector in the top bar. Campaigns live in `config/campaigns/*.json`; add a file and register it in `src/lib/campaign.ts`.

## Put it online in one click (Render)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/rudra3215-cmyk/netritva-drishti)

Press the button, sign in with GitHub, and press "Deploy Blueprint". Render makes the app and its Postgres database from `render.yaml` and fills in every variable. The first build takes about ten minutes. On the free plan the app sleeps when nobody uses it, so the first visit after a quiet spell takes about a minute to wake.

## Put it online (Railway)

The repository has a `Dockerfile` and `railway.json`, so Railway can run it as it is.

1. On railway.com, make a new project and pick "Deploy from GitHub repo". Choose this repository.
2. In the same project, add a Postgres database.
3. On the app service, set these variables:
   * `DATABASE_URL` to `${{Postgres.DATABASE_URL}}`
   * `AUTH_SECRET` to a long random string (`openssl rand -base64 32`)
   * `DEMO_MODE` to `true`
4. Under the app's Settings, press "Generate Domain". That is the live link.

On the first boot the app sets up the database and loads the sample data. A restart keeps what people did. To reset the demo on every boot, set `SEED_ON_BOOT=always`. No AI key is needed: demo mode uses the built in writer.

## Tests

```bash
pnpm test
```

```bash
pnpm e2e
```

The e2e suite builds the app and runs it in production mode, then reseeds the database. If something is already serving port 3000 it uses that instead, so stop `pnpm dev` first if you want the production run.

## Accessibility and speed

- Every screen is checked with axe in both light and dark themes, against WCAG 2.1 A and AA, as part of `pnpm e2e`. Colours for small text were chosen to pass AA contrast in both themes.
- Every control works from the keyboard, with a visible focus ring and a **Skip to content** link. The brief editor has `j`, `k`, `c` and `e`.
- Hindi text uses Noto Sans Devanagari, bundled with the app, so it renders the same with no internet.
- On the seeded data every page answers in well under a second (the slowest, polling day, took about 60 ms in the milestone 8 check).

## Docs

- `BRIEF.md`: the product brief
- `docs/plan.md`: milestones and open questions
- `docs/architecture.md`: the nightly cycle and the data model, with diagrams, and why each choice was made
- `docs/production-notes.md`: what CaratSense must change for real use
- `docs/rules.md`: the hard rules and where each is enforced
- `docs/decisions.md`: small choices and why

## Status

Milestones 1 (skeleton), 2 (seed and read), 3 (pipeline), 4 (review and approval), 5 (message lab and film bank), 6 (screens, roll watch, field form, polling day, scorecard), 7 (Claude provider) and 8 (demo script and polish) are done. See `docs/plan.md`.

![Demo script](docs/screenshots/m8-demo.png)
![Demo bar on the seat page](docs/screenshots/m8-demo-seat.png)
![Demo bar on the phone preview](docs/screenshots/m8-demo-phone.png)
![War room, light theme](docs/screenshots/m8-home-light.png)
![Admin AI writer](docs/screenshots/m7-admin-ai.png)
![Screens](docs/screenshots/m6-screens.png)
![Polling day](docs/screenshots/m6-polling-day.png)
![Scorecard](docs/screenshots/m6-scorecard.png)
![Field form](docs/screenshots/m6-field-form.png)
![Film bank](docs/screenshots/m5-film-bank.png)
![Message lab](docs/screenshots/m5-message-lab.png)
![Brief editor](docs/screenshots/m4-brief-editor.png)
![Reader preview](docs/screenshots/m4-preview.png)
![Tonight's cycle](docs/screenshots/m3-admin-done.png)
![War room](docs/screenshots/m3-war-room.png)
![Seat page](docs/screenshots/m2-seat.png)
