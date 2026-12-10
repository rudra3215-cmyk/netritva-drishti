# Hard rules and where they are enforced

This file grows each milestone. "Planned" means the rule is designed into the schema but its enforcing code lands in the milestone shown.

| # | Rule | Where it is enforced | Status |
| --- | --- | --- | --- |
| 1 | Public data and the party's own reports only. No private groups, no bought data, no personal voter profiles. | Schema has no table for individual voters. `roll_changes` holds aggregates only. Ingest reads configured public RSS feeds (outside demo mode), the sample feed file, and the party's own field reports. Nothing else. | Done |
| 2 | No profiling by caste or religion. | `src/lib/rules/forbidden.ts` patterns; `tests/unit/schema-rules.test.ts` checks every table, column, enum value, topic and migration file. | Done |
| 3 | Every claim has a source. | `brief_lines.source_ids`, `messages.source_ids`, `issue_sources`. The pipeline links every issue to its sources and every drafted line to the sources it came from; a line with nothing behind it is drafted with no source so the analyst sees it. Approval API rejects a brief with any line lacking a source. | Pipeline done; API in M4 |
| 4 | Humans in the loop. | `brief_status` state machine, `approvals_log`, `outbox` only written after approval. Role checks via `requirePermission()` in `src/lib/auth/session.ts`. | Roles done; flow in M4 |
| 5 | AI content is labelled. | `ai_drafted` on `brief_lines`, `messages`, `films`; `ai_meta` stores model, prompt version, input hash, time. The pipeline sets both on every drafted line. | Pipeline done; UI in M4 and M5 |
| 6 | MCMC clearance at least 2 days before play. | `films.earliest_play_date`; `mcmc_lead_days` in campaign config. | Schema done; rule in M5 |
| 7 | Every cost booked to one candidate; totals against the limit. | `expenses.seat_id` NOT NULL; `spend_limit_inr` in config. | Schema done; UI in M6 |
| 8 | No secrets in the repo. Demo mode runs with zero keys. | `.env` is git-ignored; `.env.example` only. Demo login and MockProvider need no key. | Done |
| 9 | Briefs watermarked per reader. | `outbox.watermark`; rendered brief and PDF. | Schema done; render in M4 |

Every mutation writes to `audit_log` through `writeAudit()` in `src/lib/audit.ts` (user, role, time, before, after).
