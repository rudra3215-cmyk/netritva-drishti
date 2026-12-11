# Netritva Drishti: Brand Brief for Claude Code

> Unzip this kit into the repo root so you have `brand/BRAND_BRIEF.md`, `brand/logos/` and `brand/tokens.css`. Then tell Claude Code:
> "Read brand/BRAND_BRIEF.md together with UI_BRIEF.md. Use the Drishti logo in the app and the Netritva logo as the maker's mark. Where they disagree, BRAND_BRIEF.md wins. Show me the login page and war room home first."

---

## 1. Who is who

- **Netritva** is the company the leader is buying from. Its logo signs the work: login footer, PDF briefs, the about page, link previews.
- **Drishti** is the product, the AI war room itself. It has **its own logo**, and that logo leads inside the app: app icon, sidebar, top bar, loading screen.
- **RedRay Studios** is Netritva's production partner. The whole app is designed in the **RedRay design language**: red, ink, cream, heavy lowercase Montserrat, square edges, big numbers.
- **Rudra and Pia** are Netritva's **Campaign Architects** (अभियान शिल्पी). Use this term wherever the team is named (about page, login footer, PDF brief footer).

The line that ties them together, used once on the login page and on exported PDFs:

> **Netritva · Campaign Architects · Production partner: RedRay Studios**

---

## 2. The Drishti logo (in `brand/logos/drishti/`)

Drishti means sight. The mark is a **geometric eye**: an almond outline with a red pupil and a small square glint. The wordmark is **drishti.** in RedRay's heavy lowercase Montserrat, ending in a red square full stop, the RedRay way. The lockup puts the eye beside the wordmark, with **by NETRITVA** and **दृष्टि** under it, so the product always carries its maker.

| File | Use it on | Where in the app |
| --- | --- | --- |
| `drishti-lockup-cream.svg` | Dark grounds | Login hero, loading screen, `/demo` title |
| `drishti-lockup-ink.svg` | Light grounds | Paper theme login, printed and PDF brief headers |
| `drishti-lockup-on-black.svg` / `-on-red.svg` | Self-contained tiles | Presentations, Open Graph image (1200 x 630) |
| `drishti-wordmark-cream.svg` | Dark grounds | Sidebar top (expanded), top bar on small screens |
| `drishti-wordmark-ink.svg` | Light grounds | Sidebar in Paper theme |
| `drishti-wordmark-on-red.svg` | Self-contained | Red poster moments, the pipeline run view |
| `drishti-mark-cream.svg` / `-ink.svg` | Transparent | Collapsed sidebar, loading pulse, empty states |
| `drishti-icon-black.svg` / `-red.svg` / `-cream.svg` | Self-contained squares | Favicon, app icon, PWA icon, notification icon |
| `drishti-app-icon-*-512.png` | | `manifest.json`; generate 192, 180 (apple-touch), 32 and 16 from these |

**Default app icon:** `drishti-icon-black` (the war room runs dark). Use `drishti-icon-red` where it sits on a light home screen or a light browser tab bar.

### Drishti logo rules

- **Clear space:** the height of the pupil on every side.
- **Minimum size:** lockup 160px wide, wordmark 80px wide; below that, use the eye mark alone.
- The pupil is red on dark and light grounds, ink on red. The full stop follows the same rule. Don't change them.
- **Motion:** the eye may do one slow blink (the almond closes and opens over 300ms) on the loading screen and when tonight's cycle finishes. Nowhere else, and never on a loop.
- Never stretch, rotate, outline, shadow, add a gradient or glow, or redraw the eye.

## 3. The Netritva logo (in `brand/logos/`)

All files are SVG with the lettering converted to outlines, so they need no font to render. Copy them to `public/brand/` and import them as images or inline SVG. **Never retype the logo in a font.**

| File | Use it on | Where in the app |
| --- | --- | --- |
| `netritva-wordmark-cream.svg` | Dark grounds (`#0a0a0a`, `#111`) | Login footer, sidebar foot, about page |
| `netritva-wordmark-ink.svg` | Cream or white grounds | Light theme, printed and PDF briefs |
| `netritva-wordmark-on-red.svg` | Self-contained red tile | Social share image, splash screen |
| `netritva-wordmark-on-black.svg` | Self-contained black tile | Open Graph image, email header |
| `netritva-lockup-cream.svg` | Dark grounds | Login page hero, loading screen |
| `netritva-lockup-ink.svg` | Light grounds | PDF brief cover, print |
| `netritva-lockup-on-black.svg` / `-on-red.svg` | Self-contained tiles | Presentations, `/demo` title card |
| `netritva-monogram-red.svg` | Self-contained | Netritva's own website and documents, not the Drishti app |
| `netritva-monogram-black.svg` | Self-contained | Dark favicon variant, notification icon |
| `netritva-app-icon-red-512.png` / `-black-512.png` | | `manifest.json` icons; generate 192, 180 (apple-touch), 32 and 16 from these |

The wordmark is **NETRITVA** in wide-spaced classical capitals. The lockup adds a short rule and **नेतृत्व** in Devanagari. The monogram is a single **N** with a short rule under it.

### Logo rules

- **Clear space:** the height of the letter N on every side. Nothing enters it.
- **Minimum size:** wordmark 96px wide on screen; below that, use the monogram.
- **Rule colour:** gold on dark, red on light, ink on red. It is part of the lockup; don't move or recolour it.
- **Never** stretch, rotate, outline, add a shadow, a gradient or a glow, place it on a busy picture, or recolour it outside the files given.
- The logo font (a classical serif) is **for the logo only**. Never set UI text in it.
- Inside the Drishti app, Netritva appears small, as the maker's signature. Drishti's logo leads.

If the team later supplies official logo files for either brand, they replace these one for one with the same names.

---

## 4. RedRay design language, applied to the app

The RedRay system was made for decks and social posts. Here is how it carries into a dense web app. These rules **override** anything in `UI_BRIEF.md` that conflicts. They apply to both logos' surroundings and to every screen.

### 4.1 Colour

The six brand colours, as solid fields, never as gradients:

| Token | Hex | Role in the app |
| --- | --- | --- |
| `redray-red` | `#CB2525` | Primary actions, the live dot, the one alert that matters, the login hero field |
| `ink-black` | `#1E1E1E` | Headlines on light grounds; raised surfaces on dark |
| `deep-black` | `#0A0A0A` | The war room ground (dark theme) |
| `white` | `#FFFFFF` | Text and figures on red |
| `accent-gold` | `#D8D355` | Approved, sent, done; big numbers on dark. **Dark grounds only.** |
| `cream` | `#F0EEE2` | Text on dark (instead of pure white); the light theme ground |

Three themes, mapped from RedRay's `red`, `paper` and `night`:

- **Night** (default, war room on a TV): ground `#0A0A0A`, text cream, figures gold.
- **Paper** (light, print, PDFs, phones in sunlight): ground cream, text ink, figures red.
- **Red** (poster moments only): the login hero, splash screen, the "Run tonight's cycle" full-screen view and the `/demo` title. White text, ink headlines.

Use the semantic tokens in `brand/tokens.css` (`--ground`, `--display`, `--text`, `--text-muted`, `--figure`, `--rule`, `--field`, `--field-alt`, plus the app tokens for surfaces and lines). No raw hex in components.

**Contrast rules from the RedRay system, enforce them:**

- White on red is fine at any size.
- Ink on red only at 24px and above (headlines, never body).
- Never gold on red. Gold lives on dark grounds.
- Never red text on deep black below 24px. Red on black is for dots, bars, fills and big numbers only.

### 4.2 Type

- **Montserrat is the only Latin face in the UI.** This overrides `UI_BRIEF.md`, which suggested Inter. ExtraBold 800 for display and big numbers, Bold 700 for titles and labels, Medium 500 for ledes, captions and table text, Regular 400 for body.
- **Hindi:** Noto Sans Devanagari, one pixel larger than the Latin text beside it, line height 1.6.
- Load both with `next/font/google`, `display: swap`, subsets `latin` and `devanagari`.
- **Numbers:** `font-variant-numeric: tabular-nums` everywhere. Indian units as written: Rs, lakh, Cr; and Indian digit grouping (1,06,126).

Scale for the app (scaled down from the deck scale, same character):

| Style | Size / line height | Weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| `display` | 56/52 | 800 | -0.04em | Login hero, splash, pipeline run view |
| `headline` | 36/36 | 800 | -0.03em | Page titles |
| `stat` | 40/40 | 800 | -0.02em | Big numbers in stat rows |
| `title` | 20/26 | 700 | 0 | Section and panel titles |
| `lede` | 17/26 | 500 | 0 | One-line page intros |
| `body` | 15/22 | 400 | 0 | Running text, brief lines |
| `table` | 14/20 | 500 | 0 | Table cells, lists |
| `caption` | 13/18 | 500 | 0 | Captions, metadata lines |
| `label` | 11/16 | 700 | +0.08em, uppercase | Column headers, footer labels only |

### 4.3 Voice in the UI

- **Page titles and hero lines are lowercase and end with a full stop**, the RedRay way: "tonight’s cycle.", "the 7 am brief.", "every seat, read by AI." Panel titles, buttons and labels stay in sentence case without a full stop ("Approve brief", "Sources").
- Lead with numbers: a stat row of two to four big figures with a short caption under each, at the top of every main page.
- Metadata on one line with middots: "Seat 210 · Wave 1 · Lost by 2,277 in 2022 · Sample data".
- Write ranges as "5 to 9 Jan", never with dashes.
- One optional feeling line per page at most, in Hindi, in `--text-muted`: for example "आज का मुद्दा, कल सुबह तक जवाब।" Never use it for facts.

### 4.4 Shape and layout

- **Square.** Radius 0 on everything: panels, buttons, inputs, pills, tiles, images, the seat map tiles. The only round things are status dots and user avatars. This overrides the radius values in `UI_BRIEF.md`.
- **No shadows, no gradients, no bordered cards.** Separate areas the RedRay way: with **solid fields** (`--surface-1`, `--surface-2`, `--field`) and **single hairline rules** (`--line`). Floating layers (menus, dialogs, toasts) sit on `--surface-3` with a 1px `--line-strong` edge and a dark scrim behind dialogs, not a shadow.
  - The one gradient exception: chart area fills may fade the series colour from 20% to 0, because a solid fill hides the line.
- **One left edge.** Every page aligns its title, stat row and first column to the same left margin (32px inside the content area, 16px on mobile).
- **Cover recipe for hero areas** (login, splash, pipeline run, `/demo` steps): logo top-left, `display` headline, `lede` 16px below, stat row 32px below with 48px between columns, then the metadata line in `caption`. Right side mostly empty.
- **Footer recipe** for exported PDF briefs: a single rule across the text width, labels under it, title left and date right.

### 4.5 Icons

RedRay has no icon set, so this is a new decision for the app: **lucide**, one stroke width (1.75), square line caps where the set allows, 16px in tables and buttons, 20px in headers, in `--text-muted` unless active. No filled or duotone icons, no emoji.

---

## 5. Where the brand shows (do these first)

1. **Favicon and app icons:** the Drishti eye (`drishti-icon-black`, with `drishti-icon-red` for light tab bars). Generate all sizes and the web manifest. The Netritva monogram is not used as the app icon.
2. **Splash / loading screen** (also covers Render's cold start): deep black field, the Drishti cream lockup centred with one slow blink, a thin red progress line at the bottom, and the line "Netritva · Campaign Architects · Production partner: RedRay Studios" in `caption`.
3. **Login / "View as":** a left half in the Red theme (the Drishti lockup on red, `display` line "every seat, read every night.", the Hindi line, the lede, and the small cream Netritva wordmark at the bottom as the maker's mark) and a right half in Night with the 8 role tiles as square fields. Hover turns a tile's top edge red (a 2px bar), with no glow.
4. **Sidebar:** the Drishti cream wordmark at the top (the eye mark when collapsed), square active state with a 2px red bar on the left. At the very bottom, the small Netritva wordmark in `--text-muted`.
5. **Top bar:** page title in `headline` lowercase with a full stop, the 7 am countdown in `stat`-style tabular figures, Ctrl K hint.
6. **War room home:** stat row first (seats live, briefs approved, tasks done, films cleared), then the square seat tile map, then the issues list.
7. **PDF brief:** Paper theme, Drishti ink lockup top-left, the Netritva ink wordmark in the footer, the reader watermark, the footer recipe.
8. **Open Graph image** (1200 x 630): the Drishti lockup on black, centred, so shared links look right.
9. **Empty states:** a large lowercase line in `title`, a muted caption, one button. No illustrations.

---

## 5. Checks before you call it done

- No raw hex outside `brand/tokens.css`; a test fails if one appears in `src/components` or `src/app`.
- No `border-radius` other than 0 or 50% (dots, avatars); a lint rule or test checks it.
- No `box-shadow` except the focus ring.
- No Inter or other Latin font loaded; only Montserrat, Noto Sans Devanagari, and the logo SVGs.
- Contrast: every text token checked on every ground it sits on, with the RedRay rules in 4.1.
- Every placeholder "N" replaced: the Drishti logo inside the app, the Netritva logo where the maker signs; favicon and manifest use the Drishti eye.
- Screenshot every main screen in Night and Paper at 1440 and 390 wide into `docs/brand/after/`.
- All existing tests still pass. No features, data or rules change.
