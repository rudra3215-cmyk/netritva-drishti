# Build plan

The brief is `BRIEF.md`. Each milestone ends with a demo, a commit, and a list of what is not done yet.

| # | Milestone | Status |
| --- | --- | --- |
| 1 | Skeleton: repo, Postgres, Drizzle schema and migrations, demo role picker, brand layout, campaign switcher, empty war room home | Done |
| 2 | Seed and read: seed loader for UP and UK, war room home, seat page, issue radar, booth map | Next |
| 3 | Pipeline with MockProvider: pg-boss jobs, "Run tonight's cycle" with live progress | |
| 4 | Review and approval: brief editor, source enforcement, approval view, WhatsApp preview, watermarked PDF, full e2e | |
| 5 | Message lab and film bank: languages side by side, native review, Kanban, MCMC rule, shortage warning | |
| 6 | Screens, roll watch, field form (offline), polling day, scorecard | |
| 7 | ClaudeProvider: real calls, prompt files, Zod, retries, token budget, cost per run | |
| 8 | Polish: `/demo` script mode, performance, accessibility, README with screenshots | |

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

## Questions for you (nothing below blocks milestone 2; I will use the default shown)

1. **UP seed seats.** Config uses seats 173 (Lucknow Central), 322 (Gorakhpur Urban), 390 (Varanasi Cantt) as wave 0. Are these the right three, or do you have named seats? UK has no seed seats named yet; default: I will pick three from the close-fight list and mark them in config.
2. **2022 results.** The brief asks for real public results where they can be verified. Default: I will seed seat names, numbers and districts from public lists, and mark every margin and vote figure as `is_sample` unless you give me a verified results file (ECI Form 20 or the statistical report). I would rather not put an unverified real margin on screen in front of party leaders.
3. **Party label.** Default "Client party" everywhere. Opponents in results are shown as "Party A", "Party B" and so on. OK?
4. **Production login.** The prototype only wires the demo role picker. Email magic link is noted for CaratSense in `docs/production-notes.md`. OK?
