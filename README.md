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

## Switch campaign

Use the state selector in the top bar. Campaigns live in `config/campaigns/*.json`; add a file and register it in `src/lib/campaign.ts`.

## Tests

```bash
pnpm test
```

```bash
pnpm e2e
```

## Docs

- `BRIEF.md`: the product brief
- `docs/plan.md`: milestones and open questions
- `docs/rules.md`: the hard rules and where each is enforced
- `docs/decisions.md`: small choices and why

## Status

Milestones 1 (skeleton) and 2 (seed and read) are done. See `docs/plan.md`.

![War room](docs/screenshots/m2-war-room.png)
![Seat page](docs/screenshots/m2-seat.png)
