"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Presentation, X } from "lucide-react";
import { DEMO_STEPS, DEMO_STORAGE_KEY } from "@/lib/demo/steps";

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
      <div aria-hidden className={small ? "h-14" : "h-44"} />
      <aside
        aria-label="Demo script"
        data-testid="demo-bar"
        data-step={step}
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-brand bg-panel/95 shadow-2xl backdrop-blur md:left-[220px]"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <Presentation className="mt-1 size-5 shrink-0 text-accent" aria-hidden />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-muted">
                Step {step} of {DEMO_STEPS.length} · {s.screen}
              </p>
              <p className="text-lg font-extrabold leading-tight" aria-live="polite">
                {s.title}
              </p>
              {!small && (
                <>
                  <p className="mt-1 text-sm">{s.say}</p>
                  <p className="mt-1 text-sm font-medium">
                    <span className="font-bold">Do: </span>
                    {s.doThis}
                    {s.extra && (
                      <>
                        {" "}
                        <a className="font-bold underline underline-offset-2" href={s.extra.href}>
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
            <button
              type="button"
              onClick={() => setSmall((v) => !v)}
              className="grid size-10 place-items-center rounded-md border border-line hover:bg-line/40"
              aria-label={small ? "Show the script" : "Make the bar smaller"}
            >
              {small ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
            </button>
            {step > 1 && (
              <a
                href={`/demo/go/${step - 1}`}
                onClick={go(step - 1)}
                className="flex h-10 items-center gap-1 rounded-md border border-line px-3 text-sm font-semibold hover:bg-line/40"
              >
                <ChevronLeft className="size-4" aria-hidden /> Back
              </a>
            )}
            {last ? (
              <Link
                href="/demo"
                onClick={() => {
                  window.localStorage.removeItem(DEMO_STORAGE_KEY);
                  setStep(null);
                }}
                className="flex h-10 items-center gap-1 rounded-md bg-brand px-4 text-sm font-bold text-white hover:brightness-110"
              >
                Finish
              </Link>
            ) : (
              <a
                href={`/demo/go/${step + 1}`}
                onClick={go(step + 1)}
                data-testid="demo-next"
                className="flex h-10 items-center gap-1 rounded-md bg-brand px-4 text-sm font-bold text-white hover:brightness-110"
              >
                Next <ChevronRight className="size-4" aria-hidden />
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                window.localStorage.removeItem(DEMO_STORAGE_KEY);
                setStep(null);
              }}
              className="grid size-10 place-items-center rounded-md border border-line hover:bg-line/40"
              aria-label="Leave the demo"
            >
              <X className="size-4" aria-hidden />
            </button>
          </nav>
        </div>
      </aside>
    </>
  );
}
