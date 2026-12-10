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

## Switch campaign

Use the state selector in the top bar. Campaigns live in `config/campaigns/*.json`; add a file and register it in `src/lib/campaign.ts`.

## Tests

```bash
pnpm test
```

```bash
pnpm e2e
```

The e2e suite builds the app and runs it in production mode, then reseeds the database. If something is already serving port 3000 it uses that instead, so stop `pnpm dev` first if you want the production run.

## Docs

- `BRIEF.md`: the product brief
- `docs/plan.md`: milestones and open questions
- `docs/rules.md`: the hard rules and where each is enforced
- `docs/decisions.md`: small choices and why

## Status

Milestones 1 (skeleton), 2 (seed and read), 3 (pipeline), 4 (review and approval), 5 (message lab and film bank), 6 (screens, roll watch, field form, polling day, scorecard) and 7 (Claude provider) are done. See `docs/plan.md`.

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
