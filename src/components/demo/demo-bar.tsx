"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Presentation, X } from "lucide-react";
import { DEMO_STEPS, DEMO_STORAGE_KEY } from "@/lib/demo/steps";
import { Button } from "@/components/ui-premium/button";

/**
 * Follows the presenter across the real screens while the demo story runs:
 * what to say, what to do, and Back / Next. The step lives in localStorage,
 * so a page reload or a click elsewhere does not lose the place.
 */
export function DemoBar() {
  const [step, setStep] = useState<number | null>(null);
  const [small, setSmall] = useState(false);

  useEffect(() => {
    const read = () => {
      const n = Number(window.localStorage.getItem(DEMO_STORAGE_KEY));
      setStep(n >= 1 && n <= DEMO_STEPS.length ? n : null);
    };
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);

  if (step === null) return null;
  const s = DEMO_STEPS[step - 1]!;
  const go = (n: number) => () => window.localStorage.setItem(DEMO_STORAGE_KEY, String(n));
  const last = step === DEMO_STEPS.length;

  return (
    <>
      <div aria-hidden className="h-8 shrink-0" />
      <aside
        aria-label="Demo script"
        data-testid="demo-bar"
        data-step={step}
        // Sticky inside the main column, so it always starts where the sidebar ends,
        // collapsed or not, and never covers the page's last lines.
        className="sticky bottom-0 z-30 -mx-4 -mb-4 mt-auto border-t border-line-strong bg-surface-1/95 shadow-float backdrop-blur-[12px] md:-mx-8 md:-mb-8"
      >
        <div aria-hidden className="h-0.5 bg-red" style={{ width: `${(step / DEMO_STEPS.length) * 100}%` }} />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 md:px-8">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <Presentation className="mt-0.5 size-5 shrink-0 text-accent" strokeWidth={1.75} aria-hidden />
            <div className="min-w-0">
              <p className="text-label text-accent">
                Step {step} of {DEMO_STEPS.length} · {s.screen}
              </p>
              <p className="font-display text-heading leading-tight text-fg" aria-live="polite">
                {s.title}
              </p>
              {!small && (
                <>
                  <p className="mt-1 max-w-3xl text-body-sm text-fg-2">{s.say}</p>
                  <p className="mt-1 max-w-3xl text-body-sm text-fg">
                    <span className="font-semibold">Do: </span>
                    {s.doThis}
                    {s.extra && (
                      <>
                        {" "}
                        <a
                          className="font-semibold text-accent underline underline-offset-2 hover:text-fg"
                          href={s.extra.href}
                        >
                          {s.extra.label}
                        </a>
                      </>
                    )}
                  </p>
                </>
              )}
            </div>
          </div>
          <nav aria-label="Demo steps" className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSmall((v) => !v)}
              aria-label={small ? "Show the script" : "Make the bar smaller"}
            >
              {small ? <ChevronUp /> : <ChevronDown />}
            </Button>
            {step > 1 && (
              <Button variant="secondary" asChild>
                <a href={`/demo/go/${step - 1}`} onClick={go(step - 1)}>
                  <ChevronLeft /> Back
                </a>
              </Button>
            )}
            {last ? (
              <Button variant="primary" asChild>
                <Link
                  href="/demo"
                  onClick={() => {
                    window.localStorage.removeItem(DEMO_STORAGE_KEY);
                    setStep(null);
                  }}
                >
                  Finish
                </Link>
              </Button>
            ) : (
              <Button variant="primary" asChild>
                <a href={`/demo/go/${step + 1}`} onClick={go(step + 1)} data-testid="demo-next">
                  Next <ChevronRight />
                </a>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                window.localStorage.removeItem(DEMO_STORAGE_KEY);
                setStep(null);
              }}
              aria-label="Leave the demo"
            >
              <X />
            </Button>
          </nav>
        </div>
      </aside>
    </>
  );
}
