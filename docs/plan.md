# Build plan

The brief is `BRIEF.md`. Each milestone ends with a demo, a commit, and a list of what is not done yet.

| # | Milestone | Status |
| --- | --- | --- |
| 1 | Skeleton: repo, Postgres, Drizzle schema and migrations, demo role picker, brand layout, campaign switcher, empty war room home | Done |
| 2 | Seed and read: seed loader for UP and UK, war room home, seat page, issue radar, booth map | Done |
| 3 | Pipeline with MockProvider: pg-boss jobs, "Run tonight's cycle" with live progress | Done |
| 4 | Review and approval: brief editor, source enforcement, approval view, WhatsApp preview, watermarked PDF, full e2e | Done |
| 5 | Message lab and film bank: languages side by side, native review, Kanban, MCMC rule, shortage warning | Done |
| 6 | Screens, roll watch, field form (offline), polling day, scorecard | Done |
| 7 | ClaudeProvider: real calls, prompt files, Zod, retries, token budget, cost per run | Done |
| 8 | Polish: `/demo` script mode, performance, accessibility, README with screenshots | Done |

## How each hard rule is built in (summary; full map in `docs/rules.md`)

1. Public data only: the ingest job reads only RSS feeds listed in admin and the party's own field reports. No scraper code exists.
2. No caste or religion: no column, enum, topic or feature for it. `tests/unit/schema-rules.test.ts` scans the schema, enums, topic list and migration SQL.
3. Every claim has a source: `brief_lines.source_ids`; the approval API refuses a brief with any sourceless line (milestone 4).
4. Humans in the loop: brief status machine `draft → in_review → checked → approved → sent`; send requires an `approvals_log` row.
5. AI labelled: `ai_drafted` column on lines, messages, films; UI label "AI drafted, human checked".
6. MCMC: `earliest_play_date = cleared_at + mcmc_lead_days`; screen scheduling refuses earlier dates (milestone 5).
7. Spending: `expenses.seat_id` is NOT NULL; totals against `spend_limit_inr` from config.
8. Secrets: `.env.example` only; demo mode runs with zero keys.
9. Confidentiality: per-reader watermark on the rendered brief and its PDF (milestone 4).

## Answers so far

1. **Seed seats.** UP: 174 Lucknow Central, 322 Gorakhpur Urban, 390 Varanasi Cantt. (My first draft said 173, which is Lucknow East; the real list caught it.) UK: 20 Rajpur Road, 59 Haldwani, 31 Roorkee, picked by me. Change them in `config/campaigns/*.json`.
2. **2022 results.** Every margin and vote figure is sample data and labelled so. Seat names, numbers, districts, reserved type and electors are real.
3. **Party names.** "Client party" and "Party A/B/C".
4. **Production login.** Left for CaratSense.

## Still open

- Do you have a verified 2022 results file (ECI Form 20 or the statistical report) to replace the sample margins?
- Which GitHub repository should this be pushed to?
