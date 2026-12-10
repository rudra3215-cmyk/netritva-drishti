import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { currentCampaign } from "@/lib/current-campaign";
import { currentUser } from "@/lib/auth/session";
import { DEMO_STEPS } from "@/lib/demo/steps";
import { StartDemo } from "./start-button";

export const dynamic = "force-dynamic";

/** The five minute story (BRIEF.md section 10), for a presenter who is not technical. */
export default async function DemoPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const c = await currentCampaign();
  const demo = process.env.DEMO_MODE === "true";

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Demo script · {c.state}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">The story in five minutes</h1>
          <p className="max-w-2xl text-sm text-muted">
            Eight steps, each on the real screen. A bar at the bottom tells you what to say and what to press, with Back and Next. You can click
            around freely; the bar keeps your place.
          </p>
        </div>
        <StartDemo />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Before you start</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
            <li>
              Sign in as <strong>Admin</strong> so every step works from one login: running the cycle, checking lines and approving.
            </li>
            <li>
              For a fresh evening, ask whoever set up the laptop to run <code>pnpm db:seed</code> before the meeting. It puts back the sample data.
            </li>
            <li>{demo ? "Demo mode is on: no internet and no AI keys are needed. Everything shown is sample data." : "Demo mode is off. The story still works, but it uses the live data and the real AI writer."}</li>
          </ul>
        </CardContent>
      </Card>

      <ol className="flex flex-col gap-3" aria-label="The steps">
        {DEMO_STEPS.map((s) => (
          <li key={s.n}>
            <Card className="flex flex-wrap items-center gap-4 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-lg font-black text-white" aria-hidden>
                {s.n}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-extrabold leading-tight">
                  <span className="sr-only">Step {s.n}: </span>
                  {s.title}
                </p>
                <p className="text-xs font-bold uppercase tracking-widest text-muted">{s.screen}</p>
                <p className="mt-1 text-sm">{s.say}</p>
              </div>
              <StartDemo n={s.n} small label={`Open step ${s.n}`} />
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
