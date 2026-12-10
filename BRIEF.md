# Netritva Drishti: Prototype Build Brief for Claude Code

> Put this file in the root of an empty repository as `BRIEF.md`, then start Claude Code there and say:
> "Read BRIEF.md and build the prototype, milestone by milestone. Stop after each milestone and show me what works."

---

## 0. Who you are and what you are building

You are a senior full stack engineer building a **working, demo-ready prototype** of **Netritva Drishti**, an AI war room for election campaigns in India. The prototype will be shown to senior political leaders (Uttar Pradesh and Uttarakhand, 2027 assembly elections) by a presenter who is not technical. It must look finished, run reliably on a laptop with no internet surprises, and tell a clear story in five minutes.

It is a **prototype**, not production. Optimise for:

1. A demo that never breaks (seeded data, a "demo mode" that needs no API keys).
2. A clean architecture that a production team (CaratSense) can extend later without a rewrite.
3. Honesty: every number on screen comes from seed data or a real computation, and is labelled as sample data where it is sample data.

### The product in one paragraph

Every evening Drishti collects public signals for each assembly seat (local news, public posts, field workers' reports, voter roll changes, past booth results). Overnight it ranks the issues per seat, forecasts the issues likely to matter in 3 to 5 days, and drafts a **7 am brief** plus messages in Hindi and local languages. Human analysts check every line. A party point person approves. At 7 am the brief reaches every candidate and seat team. Through the day the war room tracks tasks, LED screen play, and a bank of films that are cleared by the election media committee. On polling day it tracks turnout booth by booth.

---

## 1. Hard rules (read before writing any code)

These are product rules, not suggestions. Encode them in code, tests and UI copy.

1. **Public data and the party's own reports only.** No scraping of private groups, no buying data, no personal profiles of individual voters.
2. **No profiling by caste or religion.** The system never infers, stores or scores the caste or religion of any person or booth. Issue topics may mention community events in the news, but there is no field, filter, model feature or score for caste or religion anywhere in the schema. Add a test that fails if such a field appears.
3. **Every claim has a source.** Every issue, brief line and message draft links to at least one source item. A brief line without a source cannot be approved (enforced in the API, not just the UI).
4. **Humans in the loop.** AI drafts. Analysts check. The point person approves. Nothing is "sent" without a recorded approval.
5. **AI content is labelled.** Any message or film script drafted by the model carries an `ai_drafted: true` flag and a visible "AI drafted, human checked" label.
6. **Election rules.** Under the Model Code, a film for screens or paid social media needs media committee (MCMC) clearance at least 2 days before it runs. The film bank enforces this: a film cannot be scheduled on a screen before its clearance date plus the rule's lead time.
7. **Spending.** Every cost is booked to one candidate. Show running totals against the legal limit (₹40 lakh per assembly candidate, configurable).
8. **Secrets.** No keys in the repo. `.env.example` only. Demo mode must run with zero keys.
9. **Confidentiality.** Briefs are watermarked per reader (name and timestamp in the rendered brief and its PDF export).

---

## 2. Tech stack

Use boring, proven tools. One repository, one `pnpm` workspace.

| Layer | Choice | Why |
| --- | --- | --- |
| App | **Next.js 15** (App Router), **TypeScript** strict | One codebase for UI and API routes |
| UI | **Tailwind CSS** + **shadcn/ui** + **lucide-react** icons | Fast, consistent, accessible |
| Charts | **Recharts** | Simple, good enough |
| Maps | **MapLibre GL** with an offline style or **Leaflet** with OpenStreetMap tiles; seat shapes from a seeded GeoJSON | Booth and seat map |
| Database | **PostgreSQL 16** (Docker) with **Drizzle ORM** and migrations | Typed schema, easy for the production team |
| Jobs | **pg-boss** (queues in Postgres) for the nightly pipeline | No extra Redis to run |
| AI | **Anthropic API** (Claude) via the official SDK, with **Zod**-validated structured outputs | Sorting, ranking explanations, drafting, translation |
| Auth | **Auth.js** with email magic link in production, a role picker in demo mode | Simple RBAC demo |
| PDF | **@react-pdf/renderer** for brief export | Watermarked brief PDFs |
| Tests | **Vitest** (unit), **Playwright** (end to end) | |
| Lint | ESLint + Prettier, `tsc --noEmit` in CI | |

Provide a `docker-compose.yml` for Postgres, and `pnpm dev`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm pipeline:run`, `pnpm test`, `pnpm e2e` scripts.

### AI provider wrapper

Create `src/lib/ai/` with one interface:

```ts
interface DrishtiAI {
  classifyItems(items: SourceItem[], seat: Seat): Promise<ClassifiedItem[]>;
  explainIssue(issue: IssueCluster): Promise<IssueSummary>;
  draftBrief(input: BriefInput): Promise<BriefDraft>;
  draftMessages(input: MessageInput): Promise<MessageDraft[]>;
  forecast(input: ForecastInput): Promise<ForecastItem[]>;
}
```

Two implementations:

- `ClaudeProvider`: real calls, model name from env (`ANTHROPIC_MODEL`), JSON output validated with Zod, retries with backoff, and a token budget per nightly run.
- `MockProvider`: deterministic outputs built from seed data. Used when `DEMO_MODE=true` or no API key is set. The demo must look identical in quality with the mock.

Every AI output stores: model name, prompt version, input hash, created time, and `ai_drafted: true`.

---

## 3. Configuration: one engine, two states

The same code runs for any state. A **campaign config** file selects the state.

`config/campaigns/up-2027.json` and `config/campaigns/uk-2027.json`:

```json
{
  "id": "up-2027",
  "state": "Uttar Pradesh",
  "party_label": "Client party",
  "seats_total": 403,
  "majority": 202,
  "war_room_city": "Lucknow",
  "languages": ["hi", "awa", "bho", "bns", "bra"],
  "language_names": { "hi": "Hindi", "awa": "Awadhi", "bho": "Bhojpuri", "bns": "Bundeli", "bra": "Braj" },
  "spend_limit_inr": 4000000,
  "mcmc_lead_days": 2,
  "brief_send_time": "07:00",
  "approval_cutoff": "06:30",
  "go_ahead_date": "2026-12-15",
  "waves": [
    { "id": 0, "name": "Seed", "seats": "named", "live_by_day": 3 },
    { "id": 1, "name": "Close fights", "rule": "lost_by_under_5000_in_2022", "live_by_day": 21 },
    { "id": 2, "name": "Swing", "count": 75, "live_by_day": 42 },
    { "id": 3, "name": "All contested", "live_by_day": 56 }
  ]
}
```

Uttarakhand: 70 seats, majority 36, war room Dehradun, languages Hindi, Garhwali, Kumaoni, Jaunsari, go ahead 2026-12-20, 4 waves (Day 3, Day 21, Day 35, Day 49). A switcher in the top bar changes campaign in demo mode.

Do not hardcode party names in UI copy. Use `party_label` from config.

---

## 4. Users and roles

| Role | Can do |
| --- | --- |
| `admin` | Everything, user management, config |
| `point_person` | Approve or send back briefs and films, see all seats, scorecard |
| `war_room_lead` | Pick answers, assign tasks, edit briefs, trigger rapid response |
| `analyst` | Review AI drafts line by line, edit, mark checked |
| `content` | Scripts, film entries, message lab |
| `compliance` | MCMC submissions, permits, expense entries, approvals log |
| `seat_lead` / `cluster_lead` | Own seats: read brief, update tasks, file reports |
| `field` | Mobile form only: submit a ground report |

Demo mode: a role picker on the login page ("View as: Point person / Analyst / Seat lead / Field worker"). Every action writes to an audit log with user, role, time, before and after.

---

## 5. Data model (Drizzle schema)

Design for these tables. Use UUIDs, `created_at`, `updated_at` everywhere.

- `campaigns` (from config)
- `regions` (UP clusters and districts; UK Garhwal and Kumaon), `districts`
- `seats`: number, name, district, reserved type (GEN/SC/ST), wave, status (`planned | live`), live date
- `booths`: seat, number, name, lat, lng (seeded approximate), electors
- `results`: seat or booth level past results (year, party label, votes, margin, turnout). Keep party names as plain labels.
- `sources`: type (`news | public_post | field_report | roll_change | result`), url, title, language, published_at, seat (nullable), district, raw_text, fetched_at
- `field_reports`: booth, seat, reporter user, text, voice note url (optional), tags, created_at
- `roll_changes`: seat, booth, additions, deletions, form type (6, 7, 8), period. Aggregates only, never individual names.
- `issues`: seat (nullable for statewide), topic, title, summary, score, trend (`rising | steady | falling`), first_seen, last_seen
- `issue_sources`: issue to source links (many to many)
- `forecasts`: seat, topic, horizon_days (3 to 5), likelihood, reason, sources
- `briefs`: seat or statewide, date, status (`draft | in_review | checked | approved | sent | sent_back`), approved_by, approved_at
- `brief_lines`: brief, section (`top_issue | answer_today | booths_to_visit | screens | watch`), text, language, ai_drafted, checked_by, checked_at, source ids (required)
- `messages`: seat, issue, language, channel (`speech_points | whatsapp_text | script`), text, ai_drafted, status
- `films`: title, seat or `party`, issue, script, duration, sizes (`large | mid | small`), status (`scripting | edited | submitted | cleared | rejected | expired`), submitted_at, cleared_at, earliest_play_date, clearance reference
- `screens`: type (`large | mid | small`), vendor, seat, location label, lat, lng, status
- `screen_plays`: screen, film, date, slot, proof photo url, proof time
- `tasks`: seat, booth (nullable), brief line (nullable), owner, title, due, status
- `expenses`: candidate seat, item, vendor, amount, invoice ref, date
- `approvals_log`: object type, object id, action, user, note, time
- `turnout_reports`: booth, time slot, votes polled, reporter
- `audit_log`

Seed data must be realistic and clearly marked `is_sample = true` where invented.

---

## 6. The nightly pipeline

Implement as pg-boss jobs, chained, each idempotent and resumable. `pnpm pipeline:run --campaign up-2027 --date 2026-12-18` runs it on demand. A "Run tonight's cycle" button in the admin panel runs it with a live progress view (this is a great demo moment).

| Time | Job | What it does |
| --- | --- | --- |
| 20:00 | `ingest` | Pull RSS from a configurable list of Hindi news feeds; load field reports and roll changes since last run. In demo mode, load from `seed/sources/*.json`. Dedupe by URL and by text similarity (MinHash or trigram). |
| 20:30 | `classify` | Map each item to seat(s) by place names (seeded gazetteer of seat, district, tehsil and town names in Hindi and English), then AI classifies topic from a fixed taxonomy (below) and sentiment toward the client party and the government. |
| 21:30 | `cluster_rank` | Group items into issues per seat. Compute score (below). Mark trend vs the last 3 nights. |
| 22:00 | `forecast` | Find issues likely in 3 to 5 days: scheduled events (melas, exam dates, paddy procurement windows, roll deadlines from a seeded calendar) plus rising clusters. |
| 23:00 | `draft` | Draft one brief per live seat and one statewide brief; draft messages per top issue in the campaign's languages. |
| 02:00 to 05:00 | human `review` | Analysts check line by line (UI). |
| 06:30 | human `approve` | Point person approves or sends back. |
| 07:00 | `send` | Mark sent. Render watermarked PDF per reader. In prototype, "send" writes to an outbox table and shows a WhatsApp-style preview. Never call a real messaging API in demo mode. |

### Topic taxonomy (fixed list, editable in config)

Jobs and recruitment exams, prices, farmers and crops, water, roads, electricity, health, schools, law and order, women's safety, migration, voter roll, local development works, government schemes, environment and land rights, tourism and pilgrimage, other.

No topic, tag or field may encode caste or religion.

### Issue score (transparent, shown in UI)

```
score = 0.35 * volume_norm
      + 0.25 * growth_vs_3_night_avg
      + 0.15 * source_diversity        (distinct outlets and report types)
      + 0.15 * field_confirmation      (1 if a field report confirms it)
      + 0.10 * seat_relevance          (named place match strength)
```

Show the breakdown in a tooltip. Analysts can pin or hide an issue with a reason (logged).

### Prompting rules

- Store prompts as versioned files in `src/lib/ai/prompts/*.md`.
- Every prompt receives only the source snippets it needs, with ids, and must return source ids for every sentence.
- System prompt includes the hard rules from section 1 in plain words.
- Validate every model response with Zod. On failure, retry once with the validation error, then fall back to a "needs analyst" placeholder line. Never crash the run.
- Drafts in local languages must be marked `needs_native_review: true` until a user with that language on their profile checks them.

---

## 7. Screens to build (in priority order)

Design language: the client brand is **RedRay red `#cb2525`, ink `#1e1e1e`, deep black `#0a0a0a`, cream `#f0eee2`, gold `#d8d355`**. Fonts: **Montserrat** for UI, **Noto Sans Devanagari** for Hindi. Dense but calm, like a newsroom wall. Dark mode is the default for the war room screens (they run on a TV), light mode for print and mobile.

1. **War room home (statewide)**
   - Header: campaign, date, countdown to the 7 am send, live seats count by wave.
   - Seat grid or map: every seat coloured by status (not live, live, brief approved, tasks behind). Click a seat to open it.
   - Top 5 statewide issues with score, trend arrow and source count.
   - Tonight's pipeline status bar (ingest to send).
2. **Seat page**
   - Seat header: number, name, reserved type, wave, 2022 margin, electors.
   - Issue radar: ranked issues, each with summary, score breakdown, trend sparkline, and source cards (headline, outlet, time, link).
   - 3 to 5 day forecast list.
   - Booth map: booths as dots, coloured by last result margin or by open field reports; click for booth card.
   - Tasks for today with owners and status.
3. **Brief editor and review** (the heart of the demo)
   - Left: the draft 7 am brief, sections as in section 5. Each line shows its sources on hover, the "AI drafted" label, and a check button for the analyst.
   - Right: sources panel and an edit history.
   - Status bar: lines checked / total. The "Send for approval" button is disabled until every line is checked and has a source.
4. **Approval view (point person)**
   - Clean list of today's briefs and films waiting. Approve or send back with a note. Mobile friendly. Big buttons.
5. **Brief preview and send**
   - WhatsApp-style phone mock showing the brief as the seat lead will see it, with the reader watermark.
   - PDF export.
6. **Message lab**
   - For an issue: speech points, a WhatsApp text and a 30 second film script, in each campaign language, side by side. Native review checkbox per language.
7. **Film bank**
   - Kanban: Scripting, Edited, Submitted to MCMC, Cleared, Expired or Rejected.
   - Each card shows the earliest play date (cleared date plus lead time). A warning when any live seat has fewer than the target number of cleared films (10 for UP, 5 for UK, from config).
8. **Screens**
   - Map and list of large, mid, small screens; today's play list; proof-of-play photos; dark screens flagged.
9. **Roll watch**
   - Per seat and booth: additions and deletions by period, with booths that changed most. Aggregates only.
10. **Field report form** (mobile, `/report`)
    - Booth picker, free text, optional photo, topic chips. Works offline (queue in IndexedDB, sync when back online). Large text, Hindi UI.
11. **Polling day**
    - Booth turnout every 2 hours entered by field users; seat view of booths below target; a statewide turnout curve.
12. **Scorecard (weekly)**
    - Per seat: briefs sent, lines checked, tasks done %, screens played, films cleared, spend vs limit. Export to CSV.
13. **Admin**
    - Campaign config, users and roles, sources list (RSS feeds), gazetteer upload, "Run tonight's cycle", audit log.

Every page needs loading, empty and error states. Every table is sortable and filterable. Keyboard shortcuts on the review screen (`j`/`k` to move between lines, `c` to check, `e` to edit).

---

## 8. Seed data (the demo lives or dies here)

Create `seed/` with realistic, clearly labelled sample data:

- **UP:** all 403 seat names and numbers with district (from public lists), 2022 margins for at least 40 seats including 25 lost by under 5,000 votes (use real public results if you can verify them; otherwise mark as sample), 3 named seed seats chosen by config.
- **UK:** all 70 seats with district and region (Garhwal 41, Kumaon 29), 2022 margins for the 12 seats lost by under 5,000 votes and the 6 won by under 2,500 votes.
- Booths: 150 to 300 per demo seat for 6 demo seats, with approximate coordinates around the seat's main town.
- Sources: 400+ sample news items and field reports in Hindi and English across 30 nights, written to create believable rising and falling issues (for example, recruitment exam paper leak re-exam, paddy procurement delays, a road washed out, a hospital without a doctor, a voter roll correction camp). Mark all as sample. No real people's names in sample stories except public officials in their public role, and nothing defamatory.
- A seeded event calendar (melas, exam dates, roll deadlines, expected Code start).
- Films: 60 entries across all statuses. Screens: 50 with proof photos (placeholder images generated locally, no stock photos of real people).
- Expenses: enough to show 3 seats near 60%, 80% and 95% of the limit.

All sample items carry `is_sample: true` and the UI shows a small "Sample data" chip in demo mode.

---

## 9. Milestones (stop and demo after each)

1. **Skeleton.** Repo, Docker Postgres, Drizzle schema and migrations, Auth with demo role picker, layout with brand theme, campaign switcher. `pnpm dev` shows an empty war room home.
2. **Seed and read.** Seed loader for both campaigns. War room home, seat page, issue radar and booth map render from seed data.
3. **Pipeline with MockProvider.** All nightly jobs, idempotent, with the "Run tonight's cycle" progress view. Issues, forecasts and draft briefs appear.
4. **Review and approval.** Brief editor with line checks and source enforcement, approval view, WhatsApp preview, watermarked PDF. End to end Playwright test: run cycle, check every line, approve, see it in outbox.
5. **Message lab and film bank.** Languages side by side, native review flags, film Kanban with MCMC lead time rule and shortage warnings.
6. **Screens, roll watch, field form, polling day, scorecard.**
7. **ClaudeProvider.** Real model calls behind the same interface, prompt files, Zod validation, retries, token budget, cost estimate per run shown in admin.
8. **Polish for the pitch.** Demo script mode (section 10), performance pass (every page under 1 second on seeded data), accessibility pass (keyboard, contrast, labels), README with screenshots.

---

## 10. Demo script mode

Add `/demo` that walks through the story with a "Next" button, each step deep-linking to the real screen:

1. "It is 8 pm in Lucknow." War room home, pipeline runs live (about 20 seconds in mock mode).
2. "Drishti found tonight's issue." Seat page, a rising issue with its sources and score.
3. "It looks ahead." The 3 to 5 day forecast.
4. "It drafts, people check." Brief editor, an analyst checks lines.
5. "The party approves." Approval view, approve.
6. "7 am." WhatsApp preview on a phone mock.
7. "Every screen, cleared." Film bank and the screens map.
8. "Every week, a scorecard." Scorecard.

It must work fully offline in demo mode. Cache map tiles for the demo seats or ship a simple offline style.

---

## 11. Quality bar

- TypeScript strict, no `any` except at typed boundaries.
- Server actions or route handlers validate input with Zod. Role checks on the server for every mutation.
- Unit tests: issue scoring, dedupe, seat matching from text, MCMC earliest play date, spend totals, the "no caste or religion fields" schema test.
- E2E: the full nightly cycle to sent brief; film cannot be scheduled before its earliest play date; a brief line without a source blocks approval; field form works offline and syncs.
- Accessibility: all interactive elements reachable by keyboard, visible focus, contrast AA, Hindi text renders with Noto Sans Devanagari.
- Performance: seed both campaigns and keep the war room home under 1 second server time.
- Logging: structured logs per job with run id; a run history page in admin.

---

## 12. Out of scope for the prototype

- Real WhatsApp or SMS sending (outbox and preview only).
- Scraping any platform in ways its terms forbid. RSS and official APIs only, and only when keys are provided.
- Any individual voter data, voter lists with names, phone numbers of voters, or targeting of individuals.
- Payments and invoicing systems (expenses are entered by hand).
- Production hosting, SSO, data retention automation (note them in `docs/production-notes.md` instead: Netritva owns the code; data kept for one year then deleted; CaratSense to harden for production).

---

## 13. Deliverables

1. The repository, runnable with `docker compose up -d && pnpm i && pnpm db:migrate && pnpm db:seed && pnpm dev`.
2. `README.md`: what it is, how to run, demo mode, how to switch campaign, how to add a news feed, screenshots.
3. `docs/architecture.md`: diagram of the pipeline and data model, and why each choice was made.
4. `docs/production-notes.md`: what CaratSense must change for production (scale, security, retention, monitoring, model costs).
5. `docs/rules.md`: the hard rules in section 1, and where each one is enforced in code.
6. Passing `pnpm test` and `pnpm e2e`.

---

## 14. How to work

- Start by writing `docs/plan.md` with your milestone plan and any questions. Ask before guessing on anything in section 1.
- Commit after each milestone with a clear message.
- When a choice is unclear, pick the simpler option, write it down in `docs/decisions.md`, and move on.
- Never invent real-world facts in UI copy. If a number is sample data, label it.
- At the end of each milestone, print the exact commands to see the new feature, and a short list of what is not done yet.
