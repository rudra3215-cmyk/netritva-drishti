import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui-premium/card";
import { Logo } from "@/components/brand/logo";
import { currentCampaign } from "@/lib/current-campaign";
import { currentUser } from "@/lib/auth/session";
import { DEMO_STEPS } from "@/lib/demo/steps";
import { StartDemo } from "./start-button";

export const dynamic = "force-dynamic";

const STATE_NAME: Record<string, string> = { UP: "Uttar Pradesh", UK: "Uttarakhand" };

/** The five minute story (BRIEF.md section 10), for a presenter who is not technical. */
export default async function DemoPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const c = await currentCampaign();
  const demo = process.env.DEMO_MODE === "true";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      {/* The demo title card in the Red theme (BRAND_BRIEF.md 3.1), on the cover recipe. */}
      <section
        className="theme-red flex flex-col gap-6 px-6 py-8 sm:px-10 sm:py-10"
        aria-labelledby="demo-title"
      >
        <Logo kind="lockup" tone="on-red" width={200} />
        <div className="flex flex-col gap-3">
          <p className="text-eyebrow uppercase text-fg-2">Demo script · {STATE_NAME[c.state] ?? c.state}</p>
          <h1
            id="demo-title"
            className="title-voice text-[2.5rem] font-extrabold leading-[2.5rem] tracking-[-0.04em] text-display-fg sm:text-hero sm:leading-[3.25rem]"
          >
            The story in five minutes
          </h1>
          <p className="max-w-2xl text-lede text-fg">
            Eight steps, each on the real screen. A bar at the bottom tells you what to say and what to press,
            with Back and Next. You can click around freely; the bar keeps your place.
          </p>
        </div>
        <dl className="flex flex-wrap gap-x-12 gap-y-4 border-y border-line py-5">
          {[
            [DEMO_STEPS.length, "Steps"],
            [5, "Minutes"],
            [0, "Sent without a person approving"],
          ].map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse gap-1">
              <dt className="text-caption text-fg-2">{label}</dt>
              <dd className="text-stat tabular-nums text-figure">{n}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-caption text-fg-2">
            {STATE_NAME[c.state] ?? c.state} · {demo ? "Demo mode, sample data" : "Live data"} · Production
            partner: RedRay Studios
          </p>
          <StartDemo />
        </div>
      </section>

      <Card>
        <CardHeader label="Before you start" />
        <CardBody>
          <ul className="flex flex-col gap-2 text-body-sm text-fg-2">
            {[
              <>
                Sign in as <strong className="font-semibold text-fg">Admin</strong> so every step works from
                one login: running the cycle, checking lines and approving.
              </>,
              <>
                For a fresh evening, ask whoever set up the laptop to run{" "}
                <code className="bg-surface-3 px-1 py-0.5 text-label text-fg">pnpm db:seed</code> before the
                meeting. It puts back the sample data.
              </>,
              demo
                ? "Demo mode is on: no internet and no AI keys are needed. Everything shown is sample data."
                : "Demo mode is off. The story still works, but it uses the live data and the real AI writer.",
            ].map((t, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-gold-fg"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <ol className="relative flex flex-col gap-3" aria-label="The steps">
        {DEMO_STEPS.map((s) => (
          <li key={s.n}>
            <Card interactive className="flex flex-wrap items-center gap-4 p-5">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-full border border-line-strong bg-surface-2 text-title font-extrabold tabular-nums text-fg"
                aria-hidden
              >
                {s.n}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-caption text-fg-2">{s.screen}</p>
                <p className="text-title text-fg">
                  <span className="sr-only">Step {s.n}: </span>
                  {s.title}
                </p>
                <p className="mt-1 text-table text-fg-2">{s.say}</p>
              </div>
              <StartDemo n={s.n} small label={`Open step ${s.n}`} />
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
