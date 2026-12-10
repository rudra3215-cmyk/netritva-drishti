# Hard rules and where they are enforced

This file grows each milestone. "Planned" means the rule is designed into the schema but its enforcing code lands in the milestone shown.

| # | Rule | Where it is enforced | Status |
| --- | --- | --- | --- |
| 1 | Public data and the party's own reports only. No private groups, no bought data, no personal voter profiles. | Schema has no table for individual voters. `roll_changes` holds aggregates only. Ingest reads configured public RSS feeds (outside demo mode), the sample feed file, and the party's own field reports. Nothing else. | Done |
| 2 | No profiling by caste or religion. | `src/lib/rules/forbidden.ts` patterns; `tests/unit/schema-rules.test.ts` checks every table, column, enum value, topic and migration file. | Done |
| 3 | Every claim has a source. | `brief_lines.source_ids`, `messages.source_ids`, `issue_sources`. The pipeline links every issue to its sources and every drafted line to the sources it came from; a line with nothing behind it is drafted with no source so the analyst sees it. `approvalProblems()` in `src/lib/briefs/rules.ts` is checked by the service on every approval, from the screen or from `POST /api/briefs/[id]/decision`. A line with no source cannot be checked either. Unit tests and an e2e test call the API directly. | Done |
| 4 | Humans in the loop. | `brief_status` state machine, `approvals_log`, `outbox` only written after approval. `sendBrief()` refuses unless the brief is approved and an approve row exists in `approvals_log`. Role checks via `requirePermission()` on every action. `decideFilm()` records the point person's approval in `approvals_log`; `submitToMcmc()` refuses a film without it. | Done |
| 5 | AI content is labelled. | `ai_drafted` on `brief_lines`, `messages`, `films`; `ai_meta` stores model, prompt version, input hash, time. The pipeline sets both on every drafted line. The editor, approval view, phone preview, print page and PDF all show "AI drafted, human checked". Message cards and film cards show the same label; a message is "human checked" only after a reader of that language checks it. | Done |
| 6 | MCMC clearance at least 2 days before play. | `src/lib/rules/mcmc.ts`: `recordClearance()` sets `earliest_play_date` to the clearance date plus `mcmc_lead_days`; `scheduleFilm()` runs `playProblem()` on the server for the film bank screen and `POST /api/films/[id]/schedule`. Unit tests, and an e2e test that tries today through the screen and the API. | Done |
| 7 | Every cost booked to one candidate; totals against the limit. | `expenses.seat_id` NOT NULL; `spend_limit_inr` in config. | Schema done; UI in M6 |
| 8 | No secrets in the repo. Demo mode runs with zero keys. | `.env` is git-ignored; `.env.example` only. Demo login and MockProvider need no key. | Done |
| 9 | Briefs watermarked per reader. | `watermarkText()` puts the reader's name and the IST time on the phone preview, each outbox copy, the print page and the PDF (repeated diagonally and in the footer). | Done |

Every mutation writes to `audit_log` through `writeAudit()` in `src/lib/audit.ts` (user, role, time, before, after).
