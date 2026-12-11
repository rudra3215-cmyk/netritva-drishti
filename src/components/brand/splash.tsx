import { readFileSync } from "node:fs";
import path from "node:path";
import { CREDIT_LINE } from "./credit";

/**
 * The kit's cream Drishti lockup, inline, so the eye can blink once
 * (BRAND_BRIEF.md 2: one slow blink on the loading screen). The file is used
 * as delivered; its first three shapes (the almond, the pupil, the glint)
 * are only wrapped in a group that CSS can close and open.
 */
const LOCKUP = (() => {
  const svg = readFileSync(path.join(process.cwd(), "public/brand/drishti/drishti-lockup-cream.svg"), "utf8");
  const open = svg.indexOf(">") + 1;
  let end = open;
  for (let i = 0; i < 3; i++) end = svg.indexOf("/>", end) + 2;
  return (
    svg.slice(0, open).replace("<svg ", '<svg aria-hidden="true" class="splash-lockup" ') +
    `<g class="splash-eye">${svg.slice(open, end)}</g>` +
    svg.slice(end)
  );
})();

/**
 * The splash (BRAND_BRIEF.md 5.2): a deep black field, the Drishti lockup in
 * the middle with one slow blink, a thin red line that fills along the
 * bottom, and the credit line. It shows once per browser tab, on the first
 * page that loads, then fades. The inline script hides it before paint on
 * later pages, and for automated browsers so tests see the screen at once.
 * It is decorative, so screen readers skip it and it never takes a click.
 */
export function Splash() {
  return (
    <>
      <div id="splash" aria-hidden className="dark splash bg-bg" suppressHydrationWarning>
        <div
          className="flex flex-1 items-center justify-center px-6"
          dangerouslySetInnerHTML={{ __html: LOCKUP }}
        />
        <p className="px-6 pb-6 text-center text-caption text-fg-2">{CREDIT_LINE}</p>
        <div className="splash-line" />
      </div>
      <script
        // Runs while the page is parsed, before the first paint.
        dangerouslySetInnerHTML={{
          __html: `try{var s=document.getElementById("splash");if(navigator.webdriver||sessionStorage.getItem("drishti_splash")){s.dataset.seen="1"}else{sessionStorage.setItem("drishti_splash","1")}}catch(e){}`,
        }}
      />
    </>
  );
}
