# Netritva Drishti: Premium UI Brief for Claude Code

> Put this file in the repo root as `UI_BRIEF.md` and tell Claude Code:
> "Read UI_BRIEF.md. Do Phase 1 (the audit) first and show me the screenshots and the issue list before changing anything."

---

## 0. The problem, in one line

The prototype works, but it looks like a template. It has to look like a product a party leader would trust with an election: calm, expensive, fast, and unmistakably ours.

**Do not change features, data, routes or rules.** This brief is about look, feel and motion only. Every hard rule in `BRIEF.md` section 1 still applies, and every test must still pass.

---

## 1. The feeling we want

Three words: **command, calm, craft.**

- **Command:** it feels like a mission control room at night. Dark, focused, everything important visible at a glance.
- **Calm:** nothing shouts. One red accent, used rarely, so that when something is red it matters.
- **Craft:** every number aligned, every edge crisp, every movement smooth. The kind of detail people feel before they notice it.

References to study for quality (not to copy): Linear, Vercel dashboard, Stripe dashboard, Bloomberg terminal, Arc browser, the Financial Times graphics desk. Mix the precision of a trading terminal with the warmth of an Indian newspaper front page.

Things that make it look cheap today and must go:

- Default shadcn grey everywhere, default card shadows, default Recharts colours.
- Flat grey boxes with the same weight, so nothing leads the eye.
- Mixed font sizes with no clear scale; numbers that jump width as they change.
- Instant, jumpy state changes; spinners instead of skeletons; layout shift on load.
- Emoji or random icon sizes; borders that are too strong; too many colours.

---

## 2. Design tokens (build these first, use only these)

Put tokens in `src/styles/tokens.css` as CSS variables and map them into `tailwind.config.ts`. No raw hex values in components after this phase. Add a lint rule or a test that fails on hex colours in `src/components` and `src/app`.

### Colour

Dark is the default (war room on a TV). Light mode exists for print, PDFs and phones in sunlight.

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `--bg` | `#0a0a0a` | `#f7f5ec` | App background |
| `--surface-1` | `#111111` | `#ffffff` | Cards |
| `--surface-2` | `#161616` | `#f0eee2` | Raised panels, table headers |
| `--surface-3` | `#1e1e1e` | `#e8e5d6` | Hover, selected rows |
| `--line` | `rgba(240,238,226,0.07)` | `rgba(30,30,30,0.09)` | Hairline borders |
| `--line-strong` | `rgba(240,238,226,0.14)` | `rgba(30,30,30,0.18)` | Focused borders, dividers |
| `--text` | `#f0eee2` | `#1e1e1e` | Main text (cream, never pure white) |
| `--text-2` | `#a8a69c` | `#5a5750` | Secondary text |
| `--text-3` | `#6e6c64` | `#8a877d` | Labels, hints |
| `--red` | `#cb2525` | `#cb2525` | The one accent: primary actions, alerts, the live dot |
| `--red-soft` | `rgba(203,37,37,0.14)` | `rgba(203,37,37,0.08)` | Red backgrounds |
| `--gold` | `#d8d355` | `#9a9620` | Approved, sent, success highlights |
| `--gold-soft` | `rgba(216,211,85,0.12)` | `rgba(154,150,32,0.10)` | Gold backgrounds |
| `--amber` | `#e0a040` | `#b87a18` | Warnings (tasks behind, film bank low) |
| `--blue` | `#5b8def` | `#2f63c9` | Neutral data series, links |

Rules:

- Red appears at most **3 times per screen**. If more things need attention, rank them and show only the top ones in red.
- Status colours always come with a word or icon (colour is never the only signal).
- Charts use a fixed series order: cream, blue, gold, then greys. Red only for "the one that matters".

### Type

| Role | Font | Size / line height | Weight | Notes |
| --- | --- | --- | --- | --- |
| Display (page titles, big numbers) | Montserrat | 40/44, 32/36 | 800 | Letter spacing -0.02em |
| Heading | Montserrat | 22/28, 18/24 | 700 | -0.01em |
| Body and UI | Inter | 15/22, 14/20 | 400, 500 | Inter for dense UI; it reads better small |
| Label | Inter | 12/16 | 600 | Sentence case, `--text-3`, no all caps except tiny status pills |
| Numbers | Inter | as context | 600 | `font-variant-numeric: tabular-nums` everywhere |
| Hindi | Noto Sans Devanagari | +1px over Latin size | 400, 600 | Line height 1.6 |

Load fonts with `next/font` (self-hosted, `display: swap`, subset `latin` and `devanagari`). No layout shift on font load.

### Space, radius, elevation

- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 56, 72. Nothing in between.
- Radius: 6 (inputs, pills), 10 (cards), 14 (panels, dialogs), 999 (dots, avatars).
- Elevation in dark mode is done with **light, not shadow**: each raised surface gets a 1px top inner highlight `inset 0 1px 0 rgba(255,255,255,0.04)` and a slightly lighter surface. Shadows only on floating layers (menus, dialogs, toasts): `0 12px 40px rgba(0,0,0,0.45)`.
- Hairline borders everywhere instead of heavy ones. Never two borders touching.

### Motion

Use **Framer Motion** (or `motion`), with these tokens only:

| Token | Value | Use |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Almost everything |
| `--ease-spring` | spring, stiffness 400, damping 32 | Toggles, check marks, drag |
| `--dur-1` | 120ms | Hover, press |
| `--dur-2` | 200ms | Menus, tooltips, row expand |
| `--dur-3` | 320ms | Page enter, panels, dialogs |

Rules:

- Pages enter with opacity 0 to 1 and 6px rise, children staggered 30ms, max 8 staggered items.
- Numbers that change count up over 600ms (never jump).
- Lists reorder with layout animation (issues re-ranking after the pipeline runs is a demo moment).
- Respect `prefers-reduced-motion`: keep fades, drop movement and count-ups.
- Nothing animates for more than 400ms except the pipeline progress and loading shimmer.
- 60 fps: animate only `transform` and `opacity`.

---

## 3. Component polish (rebuild these primitives, then use them everywhere)

Create `src/components/ui-premium/` and migrate pages to it. Each component gets a Storybook-like preview page at `/dev/ui` (dev only) showing every state.

1. **Card**: surface-1, hairline border, radius 10, inner highlight, 20px padding. Optional header row with label on the left and an action on the right. Hover lifts the border to `--line-strong` (no movement).
2. **Stat**: big tabular number (Montserrat 800), small label above, delta pill below (`+12% vs last night` in gold or amber, with an arrow icon). Count-up on change.
3. **Status pill**: 22px tall, radius 6, dot + word. States: Live (red dot pulsing slowly), Approved (gold), In review (blue), Behind (amber), Draft (grey).
4. **Table**: sticky header on surface-2, 44px rows, hairline row dividers, row hover surface-3, numbers right aligned, a selected row has a 2px red left edge. Skeleton rows while loading. Empty state with an icon, a line and an action.
5. **Buttons**: Primary (red fill, cream text), Secondary (surface-2, hairline), Ghost. 36px default, 44px on mobile. Press state scales to 0.98 over 120ms. Loading state keeps width and shows a small spinner inside.
6. **Inputs and selects**: surface-2, hairline, 36px, focus ring `0 0 0 3px var(--red-soft)` plus border `--line-strong`.
7. **Tooltip and popover**: surface-2, radius 10, shadow, 200ms fade and 4px rise.
8. **Toasts**: use `sonner`, styled to tokens, bottom right, with undo where an action can be undone.
9. **Command palette** (`Cmd/Ctrl + K`): jump to any seat by number or name (Hindi or English), any page, any action ("Run tonight's cycle", "Open approvals"). This single feature makes the app feel premium.
10. **Skeletons**: shimmer gradient moving left to right over 1.4s, matching the real layout exactly, so nothing jumps when data arrives.
11. **Icons**: lucide only, 16px in tables and buttons, 20px in headers, stroke width 1.75, always `--text-2` unless active.
12. **Sidebar navigation**: 240px, collapsible to 64px icons. Active item has a surface-3 background and a 2px red bar on the left. Section labels in `--text-3`. Bottom: campaign switcher, role, theme toggle.
13. **Top bar**: breadcrumb on the left, the 7 am countdown in the centre (tabular, ticking), search hint (`Ctrl K`) and the user on the right. 56px tall, blurred background (`backdrop-filter: blur(12px)`) when scrolling.

---

## 4. Screen by screen

Keep every feature. Change the composition so each screen has **one hero** and a clear reading order.

### 4.1 Login / "View as" page (first impression, make it beautiful)

- Full-bleed `--bg`. A large, very faint line drawing of the state's outline (UP or Uttarakhand, from the seat GeoJSON, stroke `--line-strong`, 6% opacity) slowly drawing itself on load over 1.2s.
- Left column: the "N" mark, "Netritva Drishti" in Montserrat 800 at 44px, the Hindi line नेतृत्व दृष्टि · चुनाव वॉर रूम below in Noto Sans Devanagari, and one sentence on what this is.
- Right column: the 8 roles as a 2 x 4 grid of cards. Each card: icon, English name, Hindi name, one line. Hover: border brightens and a soft red glow appears at the top edge. Click: the card scales to 0.98, then the app enters with a 320ms fade.
- Footer line about public data stays, smaller, in `--text-3`.
- A small "Sample data" pill in the corner in demo mode.

### 4.2 War room home

The hero is a **state seat map**:

- Replace any plain grid with a **tile map**: every seat as a rounded square tile, arranged by district roughly in the shape of the state (precompute positions once and store them in seed data). Tile colour shows status. Hover a tile for a mini card (seat, wave, today's top issue, tasks done). Click to open the seat.
- Above the map, a row of 4 stats: seats live, briefs approved today, tasks done, cleared films in the bank.
- Right rail: "Tonight" pipeline as a vertical stepper (Ingest, Classify, Rank, Forecast, Draft, Review, Approve, Send) with times, live pulse on the current step and a checkmark draw animation as steps finish.
- Below: top 5 statewide issues as rows, each with a sparkline, trend arrow, score and source count.
- The "Run tonight's cycle" button opens a full-screen progress view: steps light up one by one, counters tick (items read, issues found, briefs drafted). This is the demo's wow moment; give it room.

### 4.3 Seat page

- Header band: seat number in a large outlined numeral, name in Montserrat 800, chips for reserved type, wave and status, and three stats (2022 margin, electors, tasks today).
- Tabs with an animated underline: Issues, Forecast, Booths, Tasks, Brief.
- **Issues:** each issue is a card with a rank number, title, two-line summary, score ring (thin circular progress), sparkline of the last 7 nights and source avatars (outlet initials). Click expands smoothly to show the score breakdown as five small bars and the source list.
- **Booths:** dark map style (no bright default tiles), booths as small glowing dots, a side list synced with the map, hover on one highlights the other.

### 4.4 Brief editor (the heart of the demo)

Make this feel like a premium writing tool:

- Centred document column, 680px wide, generous line height, on surface-1 with a subtle paper edge.
- Each brief line is a row with a hairline below. On the left, a round check button. Checking it plays a short spring animation (circle fills gold, checkmark draws in 200ms), and the line's text eases from `--text-2` to `--text`.
- The "AI drafted, human checked" label is a small pill, quiet until checked.
- Sources show as inline numbered superscripts; hover shows a source card.
- A progress bar fixed at the top: "11 of 14 lines checked", filling smoothly.
- The "Send for approval" button stays disabled with a clear reason until everything is checked; when it unlocks it gets a subtle one-time glow.
- Keyboard shortcuts shown in a small legend (`J` `K` to move, `C` to check, `E` to edit).

### 4.5 Approval (point person, often on a phone)

- Mobile first. One card per item, full width, big type, the 3 most important lines of the brief visible.
- Two large buttons: "Approve" (gold) and "Send back" (secondary). Approve plays a satisfying 300ms animation (card turns gold edge, checkmark, slides away), and the next card slides up.
- A small counter: "4 left today".

### 4.6 Brief preview (WhatsApp mock)

- A realistic phone frame (rounded, notch), dark chat background, the brief as a message bubble with proper WhatsApp-like spacing, the reader watermark visible but subtle.
- The phone gently floats in (scale 0.96 to 1, 320ms).

### 4.7 Film bank

- Kanban columns on surface-1 with column counts. Cards show a 16:9 thumbnail placeholder (a brand gradient with the film title, never a stock photo), status pill, seat, and "Plays from 14 Jan".
- Drag between columns with spring physics. If a move breaks the MCMC rule, the card shakes once and a tooltip explains why.
- A banner at the top when any seat is short of cleared films, in amber.

### 4.8 Screens, roll watch, polling day, scorecard

- Same visual language: one hero chart or map per page, stats above, table below.
- Charts: thin 1.5px lines, soft gradient fill under area charts (series colour at 20% fading to 0), no grid lines except faint horizontal ones, tooltips styled as section 3.7, axis labels in `--text-3` 12px.
- Polling day: a large turnout curve for the state with the target line dashed, booth list sorted by "most behind".
- Scorecard: a clean table with inline mini bars, the best and worst seats subtly marked, export button.

### 4.9 Field report form (mobile)

- Feels like a native app: big Hindi labels, large touch targets (48px), topic chips you tap, a camera button, and a bottom sticky "Send report" button.
- Offline state is shown with a friendly banner ("Saved on this phone, will send when online") and a queue count.

---

## 5. Speed and smoothness

- **Render cold starts:** the free Render plan sleeps when idle and the first visit can take 30 to 60 seconds. Before any demo: move to a paid instance, or add an uptime ping every 10 minutes, and add a branded loading screen (the N mark with a soft pulse) so a slow start never looks broken.
- Use Next.js streaming with `loading.tsx` skeletons on every route.
- Prefetch seat pages on hover of a tile or row.
- Optimistic updates for checks, approvals and task status, with rollback on error and a toast.
- Virtualise any list longer than 100 rows (booths, sources).
- Images and maps lazy load below the fold. No layout shift: reserve space for every chart and map.
- Targets: Lighthouse performance 90+, accessibility 95+, CLS under 0.05, interaction latency under 100ms on a mid-range laptop.

---

## 6. Work plan

### Phase 1: Audit (no code changes)

1. Write a Playwright script that screenshots every route at 1440 x 900 (dark), 1440 x 900 (light) and 390 x 844 (mobile), logged in as each of: point person, analyst, seat lead, field worker.
2. Save to `docs/ui-audit/before/`.
3. Write `docs/ui-audit.md`: for each screen, the top 5 problems against this brief, with screenshot references. Show this to me and wait.

### Phase 2: Foundations

Tokens, fonts, Tailwind mapping, the hex-colour lint rule, the primitives in section 3, and `/dev/ui`.

### Phase 3: Signature screens

In this order: login, war room home (with the pipeline run view), brief editor, approval, WhatsApp preview. These carry the demo.

### Phase 4: The rest

Seat page, film bank, screens, roll watch, polling day, scorecard, admin, field form.

### Phase 5: Motion and finish

Page transitions, count-ups, layout animations, the command palette, reduced-motion pass.

### Phase 6: QA

1. Re-run the screenshot script into `docs/ui-audit/after/` and build a simple before/after HTML page.
2. Check contrast (AA) for every text token on every surface it sits on.
3. Keyboard-only walkthrough of the demo script at `/demo`.
4. Lighthouse on the 5 signature screens.
5. All existing unit and E2E tests pass. Add visual regression snapshots for the 5 signature screens.

Stop after each phase, deploy to the Render link, and list what changed.

---

## 7. Definition of done

- A first-time viewer says "this looks like a real product" within 5 seconds of the login page.
- No raw hex colours in components; every colour, size, radius and duration comes from tokens.
- No spinner anywhere a skeleton fits; no layout shift on any page.
- Every interactive element has hover, focus, active, disabled and loading states.
- The `/demo` walkthrough runs start to finish without a stutter, in dark mode, on the Render link.
- Hindi text renders beautifully everywhere it appears.
- Features, data, rules and tests are unchanged.
