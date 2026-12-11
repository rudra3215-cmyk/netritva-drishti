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
| 2026-12-10 | Seat lists come from the Wikipedia constituency list pages (which cite ECI and CEO data), parsed once into `seed/seats/*.json` | Real names and numbers without typing 473 rows by hand. The file is checked in, so the demo needs no internet. |
| 2026-12-10 | UP clusters are the 18 revenue divisions; UK regions are Garhwal and Kumaon | Public, stable groupings that party teams already use. |
| 2026-12-10 | Waves are worked out from config: wave 0 = named seats, wave 1 = lost by under 5,000 (sample margins), wave 2 = the next closest seats up to the configured count, wave 3 = the rest | Follows the wave rules in the config, so real results would re-sort the waves on their own. |
| 2026-12-10 | In the demo, waves 0 and 1 are live | Shows a war room partway through the campaign. Labelled as sample. |
| 2026-12-10 | Sample sources are generated relative to the day the seed runs (last 30 nights) | The demo always looks like "last night", whatever day it is shown. Run `pnpm db:seed` on the morning of a demo. |
| 2026-12-10 | Issues are grouped by seat and topic; the statewide view groups by topic across the state | Simple and explainable. The M3 pipeline uses the same rule. |
| 2026-12-10 | Trend compares the last 2 nights with the 3 nights before, and needs a change of at least 1 item a night | One noisy night should not flip the arrow in front of leaders. |
| 2026-12-10 | Booth map uses Leaflet; street tiles are optional and the booth dots draw without them | Works offline. A cached tile set is planned for milestone 8. |
| 2026-12-10 | Raw SQL subqueries use explicit table aliases | Drizzle can drop table names inside sql``, which silently matched the wrong column. |
| 2026-12-10 | The seed builds its history through the real pipeline steps (ingest, dedupe, seat match, classify, rank, forecast, draft) | What the demo shows is what the code does. No hand-made issues. |
| 2026-12-10 | Tonight's news arrives as a sample feed file (`seed/sources/<campaign>-tonight.json`); demo mode never fetches RSS | Works offline and never touches a real outlet. Real RSS feeds are read only outside demo mode. |
| 2026-12-10 | Seat matching uses a gazetteer of seat names, district names and known places, with whole-word matching in Hindi and English | Explainable, no AI needed, and the analyst can see why an item landed in a seat. |
| 2026-12-10 | Two items count as the same story when they share a URL or their text trigrams overlap 90% or more | Stops one syndicated story inflating an issue's volume. |
| 2026-12-10 | MockProvider sorts topics with a fixed keyword list (word-start matching only) | Same input, same output, zero keys. The Claude provider replaces it in milestone 7. |
| 2026-12-10 | Each automated step is its own pg-boss queue; a step queues the next one when it finishes, with one retry | A failed step shows exactly where the night stopped and can be re-run alone. |
| 2026-12-10 | In demo mode each step takes at least 3.5 seconds (`DEMO_STEP_MS` overrides it) | The room can follow the progress bar. Set `DEMO_STEP_MS=0` for tests and the seed. |
| 2026-12-10 | Steps are idempotent: re-running a night replaces that night's issues, forecasts and draft lines; briefs already in review are left alone | Pressing the button twice is safe. |
| 2026-12-10 | Only one run per campaign at a time; a run stuck for 10 minutes is marked failed | Stops double runs from a double click; recovers after a crash. |
| 2026-12-10 | The cycle stops after drafting: review and approve show as waiting for a person | Hard rule 4. Sending arrives with approval in milestone 4. |
| 2026-12-10 | Workers start with the Next server (`src/instrumentation.ts`) and the CLI starts its own | No separate worker process to remember on demo day. |
| 2026-12-10 | Brief statuses: AI draft, in review (first human touch), waiting for approval (`checked`), approved, sent, sent back | Matches the schema enum and the 2 am / 6:30 am / 7 am steps. |
| 2026-12-10 | A line with no source cannot even be checked, not only blocked at approval | An analyst should not vouch for a claim with nothing behind it. They link a source or delete the line. |
| 2026-12-10 | Editing a line takes its check away; removing its last source does too | A changed line needs a fresh pair of eyes. |
| 2026-12-10 | The mock drafts calendar forecasts even when no news stands behind them, with no source | Real nights have these. It shows rule 3 working in the demo. |
| 2026-12-10 | Re-running the cycle replaces only untouched AI drafts | Analyst work is never overwritten. |
| 2026-12-10 | Approve and send back also exist as `POST /api/briefs/[id]/decision` | The brief asks for rule 3 in the API, so it is tested there directly. |
| 2026-12-10 | Send is a separate step after approval ("Send now" stands in for the 7 am send) and needs `brief.approve` | Keeps approval and sending as two recorded events. |
| 2026-12-10 | Readers: a seat brief goes to that seat's seat lead and cluster lead plus the war room lead; the statewide brief to the point person, war room lead and cluster leads | Simple and visible in the preview's outbox panel. Real assignments come with user management. |
| 2026-12-10 | PDF export renders the print page in headless Chromium (`playwright-core`) | Chromium shapes Devanagari correctly; most PDF libraries do not. If Chromium is missing, the route says how to install it and the print page still works with Print, Save as PDF. |
| 2026-12-10 | The phone preview uses a generic chat look, no app logo or name | WhatsApp-style without borrowing anyone's branding. |
| 2026-12-10 | The e2e suite reseeds the database before it runs | Every run starts from the same state. |
| 2026-12-10 | Messages are drafted for the top issue in each live seat with signals, plus the top two statewide, in every campaign language | Enough to work with each night without flooding the lab. |
| 2026-12-10 | The mock writes Hindi only; other languages get the Hindi base with a "needs a native writer" note | We should not invent Awadhi or Garhwali text. A native reader rewrites it, then checks it. |
| 2026-12-10 | A native check needs the language on the checker's profile and at least one source; editing a checked draft unchecks it | Rules 3 and 4 applied to messages, same as brief lines. |
| 2026-12-10 | A film starts from a checked script ("Make film") and moves Scripting, Edited, Submitted, Cleared, then Expired or Rejected | Matches the brief's Kanban. Send back returns it to Scripting with a note. |
| 2026-12-10 | Point person approval is a mark on an Edited film, not a separate column | Keeps the five columns the brief asks for. Compliance cannot file without it. |
| 2026-12-10 | The clearance day is the IST calendar day; earliest play date = that day plus `mcmc_lead_days` | One clear rule, easy to check by hand. |
| 2026-12-10 | Party-wide cleared films count toward every live seat's target | A statewide film can play anywhere. |
| 2026-12-10 | The schedule date picker allows any date; the server refuses with a reason | Rule 6 lives in one place and the screen says why. |
| 2026-12-10 | Ranking updates issues in place when seat and topic match | Messages and films keep their issue link across nights. |
| 2026-12-10 | Seed: 60 UP films and 50 screens, 36 UK films and 20 screens, one film cleared yesterday | Covers every column; the scheduling test relies on that film. |
| 2026-12-10 | Field form queues every report in IndexedDB first, then sends; `client_ref` makes a resend a no-op | Works the same online and offline, and a dropped line never makes a duplicate. |
| 2026-12-10 | A small service worker (`public/sw.js`, scope `/report`) serves the form network first, cache second | The page opens with no signal once it has been opened once. Posts are never cached. |
| 2026-12-10 | Photos are shrunk on the phone to 1280 px JPEG and stored in `.uploads/`, served only to signed-in users | Fits a slow line. Production would use object storage (see production notes). |
| 2026-12-10 | Proof of play for sample plays is an SVG drawn by `/api/proof/[id]` | The brief asks for locally generated placeholders, no stock photos of people. |
| 2026-12-10 | Polling day target: booth electors × 2022 booth turnout × share of the day by that hour (17%, 40%, 62%, 82%, 100%); behind is under 90% | Simple, explainable, tested. A count cannot go down from one report to the next. |
| 2026-12-10 | Turnout for the same booth and hour corrects the earlier entry and is audited | Field workers fix typos; the audit log keeps the old number. |
| 2026-12-10 | Polling day shows a rehearsal with sample figures | The real day is in 2027; the screen says so. |
| 2026-12-10 | Roll watch flags booths whose changes reach 3% of electors | A prompt for the booth committee to check, not an accusation. Counts only, never names. |
| 2026-12-10 | An expense that takes a seat over the limit is still recorded, with a loud warning | A true record matters more than a tidy one. |
| 2026-12-10 | Scorecard week is the 7 days ending on the chosen day; spend and cleared films are totals to date | Matches how the war room reviews a week. CSV escapes formula-like cells. |
| 2026-12-10 | Map tiles are optional (a "Street map" switch); dots draw on a plain dark background without them | Works offline in demo mode. |
| 2026-12-10 | No `loading.tsx` in the `(app)` route group | In Next.js 15.5 production builds a loading boundary above a page whose data streams in a moment later made refreshes hang: an action saved its change but the screen never updated, about half the time on the film bank. Dev mode hid it. Found by bisecting with probe pages; without the boundary every refresh lands. |
| 2026-12-10 | Buttons that call server actions use a small `useBusy` hook, not `useTransition` | The busy flag clears when the action answers, so a slow page update can never leave buttons disabled. The action's own `revalidatePath` updates the page, so no extra `router.refresh()`. |
| 2026-12-10 | The e2e suite runs against a production build (`pnpm build && pnpm start`) | Dev mode restarted mid-run when low on memory and compiled pages on first visit. Production runs all 20 tests in about 1.2 minutes. |
| 2026-12-10 | Tests wait for a `data-hydrated` mark on the page before typing or clicking, and sign in through one shared helper that leaves the page before clearing cookies | A key press before React attaches its handlers is lost; a late response from the previous page could put the old session cookie back. |
| 2026-12-10 | Default model is `claude-opus-5-5`, set by `ANTHROPIC_MODEL` | The current default Claude model. The env var switches it without code changes; the admin card shows which one runs. |
| 2026-12-10 | Prompts live as plain files in `src/lib/ai/prompts`, each with a `version:` line and a shared `_rules.md` | Easy for a non-engineer to read and change. The version is stored with every draft, so a change in wording can be traced. |
| 2026-12-10 | The model answers in a plain "wire" shape (structured output), then the strict Zod schemas run on top | Structured output keeps the JSON valid; our own checks (every item classified, every language and channel drafted, the 3 to 5 day window) decide what is kept. A failed check asks again, up to 3 tries with backoff. Rate limits and server errors are retried by the SDK. |
| 2026-12-10 | Source ids the model returns are checked against its input; unknown ids are dropped | The model cannot invent a source. A brief line left with none is blocked at approval, as before. |
| 2026-12-10 | One token budget per nightly run, shared by all its steps | Each step gets what is left of `AI_TOKEN_BUDGET_PER_RUN`. Past it the step stops with a clear error instead of spending more. Tokens and cost are saved to the run even when a step fails. |
| 2026-12-10 | Server side refusal fallback is on (`fallbacks: "default"`) | If the model declines a request, the API retries it on a fallback model. A refusal that still comes back stops that step with a clear error; nothing is retried blindly. |
| 2026-12-10 | Cost per run is an estimate from list prices, by the model that actually answered | Shown in admin as "about $X". An unknown model shows no price rather than a guess. |
| 2026-12-10 | The demo script is a bar that follows the presenter across the real screens, not a separate slideshow | The brief asks for each step to deep link to the real screen. The bar keeps its step in the browser, so clicking around or reloading does not lose the place. |
| 2026-12-10 | Demo step links are worked out on the server when the presenter gets there (`/demo/go/[step]`) | After the cycle runs, the seat and brief ids change. Working them out late means Next always opens tonight's rising issue and its brief. |
| 2026-12-10 | No "reset demo data" button in the app | Reseeding wipes every table; a button that can do that is too easy to press in front of a room. The presenter's checklist says to run `pnpm db:seed` before the meeting. |
| 2026-12-10 | Small red and gold text use their own theme colours (`text-accent`, `text-gold-fg`) | The brand red and gold fail AA contrast for small text, red on the dark theme and gold on the light one. Buttons and fills keep the brand colours. |
| 2026-12-10 | Accessibility is tested with axe on every screen in both themes, inside the e2e suite | A one off check drifts; a test keeps it true as screens change. |
| 2026-12-10 | Admins can add RSS feeds from the admin screen | The brief lists the sources list under admin and asks the README to explain adding a feed. Address checked on the server, written to the audit log. |
| 2026-12-10 | Deploy with a Dockerfile, and load sample data only when the database is empty | One image runs the same on Railway or any Docker host, with Chromium inside for the PDF export. Seeding only an empty database means a restart never wipes a demo in progress. |
| 2026-12-10 | Also offer a one click Render deploy (`render.yaml`) | Railway needs several manual steps; Render builds the app and its database from one file and generates the secret itself. |
| 2026-12-10 | UI brief colours kept as given, each with an AA "-fg" text twin | The brief's red, gold, amber, blue and quiet grey fail AA as small text on some surfaces. The brief's values stay for fills, dots, borders and large type; small text uses the twin. A unit test checks every text colour on every surface in both themes. |
| 2026-12-10 | Design tokens live in `src/styles/tokens.css` and are mapped in the Tailwind 4 `@theme` block, not a `tailwind.config.ts` | Tailwind 4 reads its config from CSS. `tokens.ts` holds the same values for charts, maps and the proof image, and a test keeps the two files equal. |
| 2026-12-10 | No raw hex colours in components or pages | A unit test fails on any hex colour under `src/components` or `src/app`. Colours come from tokens only. |
| 2026-12-10 | Inter, Montserrat and Noto Sans Devanagari are self hosted through `next/font/local` | No call to Google at build or run time, and no layout shift while fonts load. |
| 2026-12-10 | Loading states use Suspense boundaries, not `loading.tsx` | A route level `loading.tsx` hung a production page earlier in this project. |
| 2026-12-10 | The old "ok" colour maps to gold | The UI brief has no green; gold is its colour for done and approved. |
| 2026-12-10 | The brief countdown moved from the home page to the top bar | It now shows on every screen, so it is not shown twice on home. |
| 2026-12-10 | The UI kit page `/dev/ui` is open in demo builds and in development only | It is a design reference, not a feature; a real production build returns 404 for it. |
| 2026-12-10 | The seat map places tiles from approximate district HQ positions at render time, not from stored tile coordinates | The UI brief asks for tile positions in seed data. Working them out from districts gives the same picture without changing data. The layout is deterministic, so a seat never moves. |
| 2026-12-10 | The faint state outline on the login page is traced from those tiles | There is no state boundary file in the repo, and fetching one would add an outside dependency. It is drawn in the text colour at 6% opacity. |
| 2026-12-10 | Home stat cards have no "vs last night" change | There is no stored history to compute it honestly, and an invented change would break the rule that every figure has a source. |
| 2026-12-10 | Line checks in the brief editor show at once and roll back if the server refuses | The screen feels instant, but "Send for approval" still unlocks only from checks the server has confirmed. |
| 2026-12-10 | Rising issues show in amber; red is kept for seats whose tasks are behind | Red on every rising issue made the screen look alarmed when it was not. |
| 2026-12-10 | The full screen run view opens only when the cycle is started from home; admin keeps its inline panel | Admins start runs to test sources and want to stay on their screen. |
| 2026-12-10 | The phone preview uses a generic dark chat look with no messaging app branding | The brief forbids imitating a real product, and the dark look shows how a brief reads on a phone at night. |
| 2026-12-10 | The gold button is solid, with its own `--on-gold` text colour | A soft gold button did not stand out next to the primary red. `--on-gold` keeps its text at AA in both themes. |
| 2026-12-10 | Page entry animations move but do not fade | A fade makes text fail contrast while it plays, which axe caught. Overlays and dialogs may still fade. |
| 2026-12-11 | Seat page tabs are section links with a scroll spy, not tabs that hide content | Planners print the seat page and read it top to bottom; hiding sections would also hide them from search and tests. |
| 2026-12-11 | The seat page Brief section reads the latest brief through a new read only `seatBrief` query | It shows status and lines checked without changing any brief rule or route. |
| 2026-12-11 | Booth glow comes from CSS on one marker per booth | Extra glow markers would double every booth on the map and on screen readers. |
| 2026-12-11 | Street maps darken through a CSS filter in dark mode | No extra tile service or key is needed, and the map still works with tiles turned off. |
| 2026-12-11 | Dragging a film calls the same server actions as its buttons | Drag and drop adds no new rule. A move the rules forbid shakes the card and says why, and the server still refuses it on its own. |
| 2026-12-11 | Film thumbnails are brand colour gradients with the film title | The data has no frames or lengths, so a picture or a duration tag would be made up. |
| 2026-12-11 | "Plays from" shows a short date, with the full ISO date for screen readers and tests | The short date reads faster; the exact date is still there. |
| 2026-12-11 | Scorecard marks the best and lowest seat by share of tasks done | It is the one measure every seat has every week. Spend is shown, not ranked. |
| 2026-12-11 | Roll watch charts use neutral colours | A name added or deleted is neither good nor bad by itself, so red and gold would suggest a judgement the data does not make. |
| 2026-12-11 | The 3% booth flag moved to `lib/rules/roll.ts` | It is a rule, so it sits with the other rules and has one home. |
| 2026-12-11 | Dark screens show an amber "behind" pill, not the pulsing live one | Pulsing is kept for things that are live; a dark screen needs a chase, not attention grabbing motion. |
| 2026-12-11 | Inner screens share one page header and stat tile | The same top band on every screen makes them feel like one product and cuts repeated code. |
| 2026-12-11 | The field form's offline banner is not a live status region | The form already announces saves through its status line; a second live region would speak twice. |
| 2026-12-11 | The middleware decodes percent encoded `/_next/static/` paths before serving them | Render's edge encodes the brackets in chunk paths like `seats/[number]`, which Next will not serve, so every dynamic page failed to load live. Only paths that stay under `/_next/static/` are decoded. |
| 2026-12-11 | Every screen enters through one `template.tsx` stagger, not per page classes | Same 6px rise, 30ms apart, capped at 8, on every page. It still does not fade (see the axe row above), and it lets go of its transform when done so fixed overlays stay put. |
| 2026-12-11 | Numbers count up only when they change, not on first load | Counting from zero on load would flash the wrong figure first and make tests read half counted values. A booked expense or a new proof of play still counts up. |
| 2026-12-11 | Issue lists reorder with a FLIP list that keeps server rendered rows | Rows glide to their new rank after a refresh, without wrapping each `li` in a client component or breaking list markup. |
| 2026-12-11 | The command palette lists only what the sidebar already allows the role | Field workers see their report page and no seats; seats load from a server action that checks the same rule. "Run tonight's cycle" appears only with pipeline rights and runs the same checked server action. |
| 2026-12-11 | Palette seat search uses the Hindi names already in the data | Only 6 sample seats and no districts have Hindi names, so Hindi search finds those. Adding names would change data, which the UI brief rules out. |
| 2026-12-11 | Reduced motion keeps fades and drops movement, scaling, shimmer, pulses and count-ups | As the UI brief asks. Motion components follow the reader's setting through one `MotionConfig`, and CSS press scales use `motion-safe`. |
| 2026-12-11 | The demo bar sits at the foot of the main column, not over the whole window | It no longer covers the sidebar or the page's last row, and the keyboard reaches it in reading order. A keyboard walkthrough test checks every step. |
| 2026-12-11 | Seats, briefs, messages, demo, error and not found pages moved to the premium pieces; the old `components/ui` kit is gone | Every screen now uses one set of parts, so the look cannot drift back. Labels, test ids and links stayed as they were. |
| 2026-12-11 | Message text and edit boxes carry the message's own `lang` | Screen readers and fonts treat Hindi as Hindi. This changes markup only, not data. |
| 2026-12-11 | Dark theme small red text lightened from `#da6262` to `#e26c6c` | It read 4.3 to 1 on the red tint over the darkest surface, under AA. `src/styles/contrast.ts` now checks every text colour on every surface, tint and fill, and a unit test fails if any pair drops under 4.5. |
| 2026-12-11 | Visual snapshots run from their own config, `pnpm e2e:visual` | Pictures depend on the browser build and fonts of the machine that made them, so they are a deliberate check, not part of every E2E run. Clock times and dates are written over with fixed text first. |
| 2026-12-11 | The app has an icon and a `robots.txt` that blocks all crawlers | The missing icon was a 404 on every page. A campaign war room must not be indexed, so Lighthouse SEO reads 63 on purpose. |
| 2026-12-11 | brand/BRAND_BRIEF.md wins over UI_BRIEF.md where they differ | As the brand kit asks. The kit is kept as delivered in `brand/`; its logo files are served from `public/brand/`. |
| 2026-12-11 | The credit line names the role, not the people: "Netritva · Campaign Architects · Production partner: RedRay Studios" | BRIEF.md section 1 allows no real names except public officials. The product owner chose the title only, and no about page (no new routes). |
| 2026-12-11 | Brand tokens map onto the existing token names | Night, Paper and Red set the same variables the screens already use (`--bg`, `--surface-*`, `--text*`), plus the brand's own names (`--ground`, `--figure`, `--field` and the rest). Every screen moved at once without touching its markup. |
| 2026-12-11 | On Night, small alert text is white on a solid red field | The brand forbids red text under 24px on deep black. `--red-fg` is white on Night and `--red-soft` is solid red, so alerts and "No source" pills read white on red. A unit test fails if Night's `--red-fg` turns red again. |
| 2026-12-11 | Fonts stay self hosted through `next/font/local`, not `next/font/google` | Same result, with no call to a font service at build or run time. Inter is removed; Montserrat is the only Latin face. |
| 2026-12-11 | Page titles are lowercased and get their full stop in CSS | The words stay as written in the page, so screen readers, search and the tests read them unchanged. |
| 2026-12-11 | Corners are 0 everywhere; only status dots, avatars, step markers and the spinner stay round | As the brand asks. Bars and pills are square. A unit test fails on any other radius, any shadow, blur or gradient, a typed placeholder logo, or a second Latin font. |
| 2026-12-11 | Floating layers sit on `--surface-3` with a `--line-strong` edge; active states are a 2px bar, not an inset shadow | The brand allows no shadows except the focus ring. The focus ring is a 2px red outline (white inside the Red theme). |
| 2026-12-11 | Film card thumbnails are solid red, ink or black fields, chosen by title | No gradients; the title keeps a card's colour steady across reseeds, so visual snapshots hold. |
| 2026-12-11 | The splash shows once per browser tab, then fades on its own after about a second | A splash on every page change would slow people down. It is plain CSS, so it never waits on JavaScript, and it is skipped for automated browsers so tests see the screen at once. It cannot cover Render's own cold start page, which comes before our app answers. |
| 2026-12-11 | The splash and run view use the on-red lockup, not the cream one | The brief names the cream lockup, but its rule is gold and the brand never puts gold on red. The on-red file is made for a red ground (white letters, ink rule). |
| 2026-12-11 | Inside the Red theme, gold marks turn white and a red fill turns ink | Keeps "never gold on red" in the run view's progress, and lets a primary button show on a red ground. Checked in `src/styles/contrast.ts`. |
| 2026-12-11 | The printed and PDF brief keep white paper | Paper tokens and the ink lockup apply, but the page itself prints white, so printers do not lay down a cream field. On screen the print page sits on cream. |
| 2026-12-11 | The share image is a static 1200 x 630 PNG made from the kit's black wordmark tile | No runtime image code and no raw colour in components. `metadataBase` comes from Render's `RENDER_EXTERNAL_URL`. |
| 2026-12-11 | Empty states lose their icons and gain at most one link button | As the brand asks: a lowercase title line, a muted caption, one button. Buttons only link to screens that already exist. |
| 2026-12-11 | Stat rows on seats, briefs, approvals, films, messages and admin count what the page already loads | A stat row leads every main page, with no new queries or data. |
| 2026-12-11 | A GitHub Actions job requests `/robots.txt` every 10 minutes to keep the free Render instance awake | Chosen over a paid instance for now. The repository is public, so the job costs nothing, and a free service has enough monthly hours to run all month. It cannot make the PDF faster; only a larger instance would. GitHub can run it a few minutes late and pauses it after 60 days with no commits. |
| 2026-12-11 | Second brand kit: the Drishti eye leads inside the app; Netritva signs small | As the new BRAND_BRIEF.md asks. Drishti logos are in the sidebar, the top bar, the login poster, the splash, the run view, the demo title, the PDF header, the empty states, the icons and the link preview. The Netritva wordmark sits at the login foot, the sidebar foot and the PDF footer. This replaces the earlier rows that put the Netritva lockup and monogram in those places. |
| 2026-12-11 | The splash is now deep black with a red progress line, and the eye blinks once | As the new kit asks. The lockup file is placed inline so only its eye (the first three shapes, unchanged) closes and opens over 300ms. No blink with reduced motion. The run view does not blink: its wordmark has no eye. |
| 2026-12-11 | The default app icon is the black Drishti eye; the red one is for light tab bars | As the kit asks. A unit test fails if any app icon is not a Drishti file or if the Netritva monogram comes back into the app. |
| 2026-12-11 | The kit still names an about page; there is none | You chose no about page earlier; the kit's mentions of it are left unbuilt. |
| 2026-12-11 | Page title and manifest name are "Drishti by Netritva" | Drishti is the product and Netritva its maker, as the kit's lockup says. |
