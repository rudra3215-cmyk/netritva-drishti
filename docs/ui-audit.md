# UI audit, before the premium pass

This is Phase 1 of `UI_BRIEF.md`. No app code was changed.

**How the pictures were taken.** `pnpm ui:shots` (script: `scripts/ui-audit-shots.ts`) signed in as the point person, analyst, seat lead and field worker. It opened every route at 1440 x 900 dark, 1440 x 900 light and 390 x 844 phone. That gave 207 full-page screenshots in `docs/ui-audit/before/<role>/<screen>--<view>.jpg`, plus `manifest.json` with where each route landed and how long it took. Sample data was freshly seeded and tonight's cycle had not run. For the busy states of the demo (cycle running, an analyst checking lines, a film being approved), the walkthrough pictures in `walkthrough/img/` are the reference.

Map tiles come from the internet and are blocked in this sandbox, so maps show their plain background in these shots. On the Render link they show street tiles.

Paths below are relative to `docs/ui-audit/before/`. "pp" is the point person.

---

## Across the whole app

These show up on every screen. Fixing them in the shell and the primitives fixes most of the list below.

1. **Red everywhere.** Red marks the page kicker ("WAR ROOM · LUCKNOW"), the active nav item, score badges, behind tiles, the Export button, segmented controls, error text and the logo. The home screen has 13 red marks against the brief's limit of 3 (`point-person/home--dark.jpg`).
2. **One font for everything, and no clear type scale.** Montserrat sets body text, tables and labels. There is no Inter. The code uses 13 different text sizes, including 9, 10, 11 and 13 px one-offs. Only one place uses tabular numbers, so totals and countdowns shift width as they change.
3. **ALL CAPS letter-spaced labels** head every card ("TONIGHT'S CYCLE", "SEATS BY CLUSTER", "TOP ISSUES"). The brief asks for sentence case labels in `--text-3`.
4. **Gold "SAMPLE DATA" pills repeat on almost every card** (four on the seat page, `point-person/seat--dark.jpg`), and the top bar has a bright gold "Demo mode · Sample data" pill too. Together they become the loudest thing on the screen. One quiet pill per page, plus the top bar one, would do.
5. **The shell is plain.** The sidebar has no sections and can't collapse. The top bar has a native `<select>` for the campaign, a "Switch" button, no breadcrumb, no Ctrl K hint, and the 7 am countdown sits in the page header instead of the bar.
6. **Raw colours and off-palette greens.** Seven files use raw hex values (55 places), mostly maps, the turnout chart and the brief document. Green marks "checked", "live", "active" and "playable", but green is not in the brief's palette.
7. **No motion system.** There's no Framer Motion, sonner or cmdk. State changes are instant. There are 4 spinners and no skeletons.
8. **Native form controls** (`<select>`, checkbox, file input) keep browser styling: white map zoom buttons, a blue checkbox, a native dropdown chevron.
9. **The 404 page is Next.js's default:** white, unstyled, inside the dark shell (`field/admin--dark.jpg`).

---

## Login (`signed-out/login--dark.jpg`, `--light`, `--mobile`)

1. Everything sits in one narrow centred column with large empty space around it. There's no left and right composition, and no state outline drawing.
2. The 8 role cards have no icons and equal weight. The Field worker card is vertically centred while the other seven are top-aligned, so its text sits lower than its neighbours'.
3. "VIEW AS" is a gold all-caps kicker. The title is 28 px, not the 44 px display size.
4. There is no "Sample data" pill here, though it's demo mode. The footer line about public data is the same size as the body text.
5. There's no hover glow or press feedback. A click jumps straight to the next page.

## War room home (`point-person/home--dark.jpg`, `--light`, `--mobile`)

1. The seat grid is 21 cluster boxes of numbered squares. It isn't shaped like the state, every tile has the same weight, and there is no hover card.
2. Five equal stat cards (live seats plus four waves) lead the page. None is the hero, and they aren't the four stats the brief asks for (seats live, briefs approved today, tasks done, cleared films).
3. Tonight's cycle is a row of 8 equal boxes with empty progress bars. One box shows leftover build text: "After approval (milestone 4)".
4. Red appears 13 times (6 behind tiles, 5 score badges, the trend arrows, the kicker). The two red "Rising" arrows and the red score badges compete with the behind tiles.
5. Issue rows repeat their category: "HEALTH" above "Health · Urban health centre…". The sparklines are tiny, with no axis. On the phone the page is 3,650 px tall, mostly the seat grid (`home--mobile.jpg`).

## Seats list (`seat-lead/seats--dark.jpg`)

1. All 403 rows render at once. The page is 13,500 px tall, and nothing is virtualised.
2. The columns are dense small text, with no row hover and no selected state.
3. Status uses tiny coloured words with no dot or pill.
4. The filter row uses native selects.
5. It's the slowest page here (about 1 s server time), from rendering every row.

## Seat page (`point-person/seat--dark.jpg`)

1. The header band is a plain card. The seat number is small red caps, and "Lost by 1,873" is red text that adds a fourth or fifth red mark.
2. There are no tabs. Issues, next days, tasks and booths stack as one long page, and the 11 source cards of issue 1 fill most of the screen.
3. The issue card has no score ring and no source avatars. The score is a red badge.
4. The booth map uses saturated green, red and orange dots, Leaflet's white zoom buttons, a native checkbox, and a red filled toggle.
5. Done tasks use strikethrough grey that is hard to read. Times like "Fri, 10:00 am" are not aligned to a tabular column.

## Brief review list (`point-person/briefs--dark.jpg`)

1. It's a plain table of briefs with no hero. The briefs that need action don't stand out from the ones already sent.
2. Status pills are tiny, green, with no dot ("Sent").
3. The kicker and title pattern repeats the page header of every other screen, so nothing says "this is where the work is".
4. Progress bars are green, an off-palette colour, and all the same length when complete, so they carry no information on a sent day.
5. Dates use a native date select, and "Last change" sits in a column far from the brief name. On a quiet day, two thirds of the page is empty.

## Brief editor (`analyst/brief-editor--dark.jpg`, reference for the checking state: `walkthrough/img/4-check.jpg`)

1. It's a two-column layout, not a centred 680 px document. The brief reads like a list of form rows, not a page.
2. The check state is green text ("Checked by Demo Analyst") and a green progress bar. The brief asks for a gold check that springs in, and text that eases from `--text-2` to `--text`.
3. Every line has a boxed all-caps "AI DRAFTED, HUMAN CHECKED" chip plus boxed source chips ("S1 · Lok Awaaz"). Three to four boxes per line make it busy. Sources should be numbered superscripts.
4. The sources panel cuts off mid-item at its bottom edge with no fade (the half-visible Hindi headline).
5. The keyboard legend is 12 px grey in the corner and easy to miss. The progress bar is not fixed at the top while scrolling.

## Approvals (`point-person/approvals--dark.jpg`, `--mobile`, reference: `walkthrough/img/5-approve.jpg`)

1. Films show as small cards in a two-column grid on desktop. On the phone the type is the same small size, not the "big type, one card per item" the brief asks for.
2. Each card has a solid gold "Waiting for point person" bar and a solid gold Approve button. Two gold blocks per card make gold mean two different things.
3. Approving has no animation. The card just disappears on refresh.
4. There's no "4 left today" counter.
5. The "Nothing waiting" empty box for briefs takes as much space as the work itself.

## Brief preview (`point-person/brief-preview--dark.jpg`)

1. The phone frame is a rounded rectangle with a dark header, with no notch or real device edge. It's cropped at the bottom with no scroll hint.
2. The message bubble is pale green on beige, a light theme inside the dark app, with tight spacing and 11 px "Source:" lines.
3. The watermark is readable but scattered diagonally over the text in mid-grey, so it competes with the brief.
4. The Outbox table on the right has the same weight as the phone. The phone should be the hero.
5. The reader picker is a native select.

## Message lab (`point-person/messages--dark.jpg`)

1. A three-column grid of language cards runs off the right edge (Bhojpuri is cut mid-word) with no scroll cue.
2. Native-review notes like "[Awadhi: needs a native writer. Hindi base below.]" are body text inside the draft, rather than a quiet banner.
3. The left issue list uses a red border for the selected item, which adds more red.
4. The "Draft" and "Needs native review" pills and the "AI DRAFTED" chip all differ in style.
5. The Hindi sets well, but at body size with Montserrat's line height. It needs the brief's 1.6 line height.

## Film bank (`point-person/films--dark.jpg`)

1. The page is 5,550 px tall, because the Cleared column holds 25 cards in one long stack.
2. The columns are narrow (about 210 px), so titles wrap to three lines and dates wrap ("2026-12-13" on two lines).
3. There are no thumbnails, and dates are ISO format instead of "Plays from 14 Jan".
4. The shortage banner is gold with 26 seat chips, which is a wall of text. The brief asks for amber and a short summary.
5. Approve and Send back buttons sit inside cards in the narrow column. There's no drag, and no shake explaining an MCMC block.

## Screens (`point-person/screens--dark.jpg`)

1. The red "Screens to chase today" box lists 16 lines in two columns, which is red overload above the hero.
2. The map is small (450 px wide) with saturated dots and white zoom buttons. It's not the hero.
3. The 50-row table repeats "322 Gorakhpur Urban" eleven times with no grouping.
4. Status pills ("active", "dark", "maintenance") are lowercase, tiny, and green, red or gold.
5. The play list's "No proof" placeholders are grey boxes with no icon.

## Roll watch (`point-person/roll-watch--dark.jpg`)

1. Green "+" and red "−" numbers on every row fill the page with red.
2. There's no hero chart. The page opens with a table.
3. The flagged-percentage pills are gold, so gold means "warning" here but "approved" elsewhere.
4. Periods are written as "2026-11-11 to 2026-12-10" instead of short dates.
5. The booth table cuts off at the page bottom (inner scroll) with no fade.

## Polling day (`point-person/polling-day--dark.jpg`)

1. The chart is good, but small. It shares the row with a seat table of equal weight, so it isn't the hero.
2. The target line is gold dashed and the actual line is a heavy 3 px red. The brief asks for 1.5 px lines and red only for the one that matters.
3. Every "Last report" cell is a gold "11:00, late" pill, so a whole column of gold.
4. The gap column is all red ("-20%" down to "-13%").
5. There are grid lines at every 20%, with 10 px axis labels.

## Scorecard (`point-person/scorecard--dark.jpg`)

1. The spend bars are green, then change to solid gold pills above 60%, two styles for one measure.
2. Films cleared shows as gold "6/10" text on almost every row.
3. The red filled "Export CSV" button is the loudest thing on the page.
4. The best and worst seats aren't marked.
5. "Latest expenses" is a second full table with ISO dates and no visual link to the first.

## Field report (`field/report--mobile.jpg`)

1. The Hindi labels are good, but the main textarea and the selects are native.
2. The disabled "रिपोर्ट भेजें" (send report) button is a dark red block that looks broken rather than disabled. It is not sticky at the bottom.
3. Topic chips are about 36 px tall, short of the brief's 48 px touch target.
4. The online pill is green (off-palette). The queue count is plain text, not a banner.
5. The bottom privacy note is English-only, in 11 px grey.

## Admin, demo script, print

* **Admin** (`point-person` and `analyst` get 404 by design; for the admin role see `docs/screenshots/m7-admin-ai.png`): the cards are form-like, with run history as a plain table.
* **Demo script** (`point-person/demo--dark.jpg`): eight red numbered circles plus a red Start button make 9 red marks. The steps read like a list of forms, not stage cue cards. "Open step N" buttons repeat eight times.
* **Print** (`point-person/brief-print--light.jpg`): fine for paper, and it stays light by design.

---

## Decisions I need from you before Phase 2

1. **Some brief colours fail AA contrast for small text,** and the accessibility tests (axe, both themes, every screen) will fail on them. Measured worst case on the brief's surfaces:
   * Dark `--text-3` `#6e6c64`: 3.2 (needs 4.5)
   * Dark `--red` `#cb2525` as text: 3.0
   * Light `--text-3`: 2.8; light gold: 2.5; light amber: 2.9; light red: 4.3; light blue: 4.4

   **My proposal:** keep your exact values for fills, dots, borders, bars and large text. Add a text-safe twin for each (for example `--text-3` dark becomes `#8a887f`, and red text becomes `--red-fg`), as the app already does today. The look stays the same, and the tests keep passing.
2. **`loading.tsx` on every route.** Adding `loading.tsx` to the app section made the production build hang earlier in this project (`docs/decisions.md`). I'd get the same skeleton effect with `<Suspense>` boundaries inside each page instead. Same result for the viewer.
3. **Inter.** The fonts are self-hosted today through npm packages (no Google call at build or run time). I'd add Inter the same way (`@fontsource-variable/inter` with `next/font/local`), which meets "self-hosted, swap, no layout shift".
4. **Render cold starts.** A paid Render instance (about $7 a month) or an uptime ping is your call. A ping on the free plan keeps it awake but uses the free hours. I'll build the branded loading screen either way.

## One thing outside this brief

The field worker role can open every screen except Admin by typing the address: seats, brief review, a brief's text, films. Their menu shows only "Field report", and every change is still blocked on the server, so nothing can be edited. But they can read briefs meant for other readers. This is an access question, not a look question, so I haven't touched it. Should field workers be limited to the report screen?
