import { CREDIT_LINE } from "./credit";
import { Logo } from "./logo";

/**
 * The red splash (BRAND_BRIEF.md 4.2): a full red field, the lockup in the
 * middle, a thin white line that fills along the bottom, and the credit line.
 * It shows once per browser tab, on the first page that loads, then fades.
 * The inline script hides it before paint on later pages, and for automated
 * browsers so tests see the screen at once. It is decorative, so screen
 * readers skip it and it never takes a click.
 */
export function Splash() {
  return (
    <>
      <div id="splash" aria-hidden className="theme-red splash" suppressHydrationWarning>
        <div className="flex flex-1 items-center justify-center px-6">
          <Logo kind="lockup" tone="on-red" width={320} decorative className="h-auto w-[min(320px,72vw)]" />
        </div>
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
