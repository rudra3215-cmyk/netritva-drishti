# How Netritva Drishti is built

This is the plain map of the prototype: what runs when, where the data sits, and why each piece was chosen. The small choices and their reasons are in `docs/decisions.md`; the hard rules and where each is enforced are in `docs/rules.md`.

## The nightly cycle

Every evening one run goes through the steps below, in order. Each step is a pg-boss job. It records its progress in `pipeline_runs`, so the admin screen can show it live, and it can be run again safely: running it twice gives the same result.

```mermaid
flowchart LR
  subgraph In["What comes in"]
    RSS["Public news feeds (RSS)"]
    FR["Party field reports"]
    RC["Roll change counts"]
    EV["Calendar of events"]
  end
  RSS --> ING
  FR --> ING
  RC --> ING
  ING["20:00 Ingest<br/>dedupe by link and by text"] --> CLS["20:30 Classify<br/>seat and topic for each item"]
  CLS --> RNK["21:30 Rank<br/>score issues, explain them"]
  EV --> FC
  RNK --> FC["22:00 Forecast<br/>3 to 5 days ahead"]
  FC --> DR["23:00 Draft<br/>briefs and messages"]
  DR --> AC["02:00 Analyst checks<br/>every line (person)"]
  AC --> AP["06:30 Point person<br/>approves (person)"]
  AP --> SND["07:00 Send<br/>outbox and watermarked PDF"]
```

The first five steps are automatic. The last three need people: nothing is sent until a line has been checked and the brief approved, and the server refuses to skip either.

**AI in the cycle.** Classify, Rank (the issue explanation), Forecast and Draft ask the AI writer. There are two writers behind one interface (`src/lib/ai/types.ts`):

- **MockProvider**: builds its answers from the seed data. Used in demo mode or when no key is set. It never calls out.
- **ClaudeProvider**: real calls to Claude, with prompts kept as text files in `src/lib/ai/prompts`. Every answer is checked with Zod and by our own rules before anything is saved. A source the model invents is dropped. One token budget covers the whole night, and an estimated cost is shown for each run.

Every AI output stores the model, the prompt version, a hash of the input and the time, and carries `ai_drafted: true` until a person checks it.

## The data

```mermaid
erDiagram
  campaigns ||--o{ regions : has
  regions ||--o{ districts : has
  districts ||--o{ seats : has
  seats ||--o{ booths : has
  seats ||--o{ results : "2022 result"
  campaigns ||--o{ sources : "news and reports"
  sources }o--o{ issues : "issue_sources"
  seats ||--o{ issues : "rises in"
  seats ||--o{ forecasts : "expects"
  seats ||--o{ briefs : "morning brief"
  briefs ||--o{ brief_lines : "lines, each with source ids"
  briefs ||--o{ outbox : "sent copies"
  issues ||--o{ messages : "speech, WhatsApp, script"
  campaigns ||--o{ films : "film bank"
  films ||--o{ screen_plays : "played on"
  screens ||--o{ screen_plays : "proof of play"
  seats ||--o{ expenses : "booked to one seat"
  seats ||--o{ tasks : "today's work"
  booths ||--o{ field_reports : "ground reports"
  booths ||--o{ turnout_reports : "polling day"
  booths ||--o{ roll_changes : "counts only"
  users ||--o{ approvals_log : "who approved"
  users ||--o{ audit_log : "who did what"
```

There are 29 tables in `src/db/schema.ts`. A few things are deliberately missing: no table for individual voters, and no column, enum or topic for caste or religion. A unit test scans the schema and the migrations to keep it that way.

Every row that came from seed data carries `is_sample: true`, and the screens show a "Sample data" chip in demo mode.

## The screens

The app is one Next.js project. Pages are server components that read the database directly through small query files in `src/lib/queries`. Changes go through server actions or route handlers. Each one checks the user's role on the server and validates its input with Zod before touching the database. Every change also writes a row to `audit_log` with the user, role, time, before and after.

The field form (`/report`) is the one page built for phones with a poor signal. A service worker keeps it working offline, and reports wait in IndexedDB until the network comes back.

`/demo` walks a presenter through the story. A bar at the bottom of each real screen says what to say and what to press. The links for each step are worked out when the presenter gets there, so they always point at tonight's seat and brief.

## Why these choices

| Choice | Why |
| --- | --- |
| Next.js App Router, React, TypeScript strict | One project for pages, server actions and API routes. Strict types catch mistakes before the demo does. |
| Postgres with Drizzle | Plain SQL tables that are easy to inspect, typed queries, and migrations as SQL files that a person can read. |
| pg-boss for the nightly jobs | The queue lives in the same Postgres, so there is no extra service to install on a laptop. Jobs can be retried and resumed. |
| Auth.js | Demo role picker today; email magic link or the party's SSO in production, with no change to the pages. |
| Tailwind and small local components | Fast to style and consistent. The theme colours are chosen to pass WCAG AA in both light and dark mode. |
| Leaflet with an optional street map | The booth and screen maps draw on a plain background with no internet, so the demo never waits on map tiles. |
| Two AI providers behind one interface | The demo looks the same with no key, and real AI can be switched on without touching the screens. |
| Rules in code, not in guidelines | Every hard rule is a check on the server with a test behind it, so a hurried user cannot skip it. |
