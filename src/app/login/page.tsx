import { redirect } from "next/navigation";
import { BarChart3, Crown, Footprints, MapPin, MonitorDot, PenLine, Settings, ShieldCheck, type LucideIcon } from "lucide-react";
import { auth } from "@/auth";
import { ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { currentCampaign } from "@/lib/current-campaign";
import { campaignShape } from "@/lib/queries/geo";
import { demoLoginAction } from "@/app/actions";

const PICKER: Role[] = ["point_person", "war_room_lead", "analyst", "content", "compliance", "seat_lead", "field", "admin"];

const ROLE_ICON: Partial<Record<Role, LucideIcon>> = {
  point_person: Crown,
  war_room_lead: MonitorDot,
  analyst: BarChart3,
  content: PenLine,
  compliance: ShieldCheck,
  seat_lead: MapPin,
  field: Footprints,
  admin: Settings,
};

/** The state's outline, from the seat tile layout, drawing itself very faintly behind the page. */
async function StateOutline() {
  try {
    const c = await currentCampaign();
    const { layout, outline } = await campaignShape(c.id);
    if (!outline) return null;
    return (
      <svg
        aria-hidden
        viewBox={`-2 -2 ${layout.cols + 4} ${layout.rows + 4}`}
        preserveAspectRatio="xMidYMid meet"
        className="pointer-events-none absolute inset-y-0 left-[-8%] h-full w-[75%] opacity-[0.06] lg:left-[-4%] lg:w-[62%]"
      >
        <path d={outline} pathLength={1} fill="none" stroke="var(--text)" strokeWidth={0.08} strokeLinejoin="round" strokeDasharray="1" className="animate-draw" />
      </svg>
    );
  } catch {
    // No database yet: the page works without the drawing.
    return null;
  }
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const s = await auth();
  if (s?.user) redirect("/");
  const { error } = await searchParams;
  const demo = process.env.DEMO_MODE === "true";
  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-bg text-fg">
      <StateOutline />
      {demo && (
        <span className="absolute right-5 top-5 inline-flex h-[22px] items-center gap-1.5 rounded-input border border-line bg-surface-1 px-2 text-label text-fg-2">
          <span className="size-1.5 rounded-full bg-gold" aria-hidden />
          Sample data
        </span>
      )}

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-16 lg:grid-cols-[1fr_1.15fr] lg:gap-16 lg:px-10">
        <section className="flex flex-col gap-6 animate-enter">
          <span className="grid size-12 place-items-center rounded-card bg-red font-display text-heading text-cream shadow-highlight">N</span>
          <div className="flex flex-col gap-3">
            <h1 className="font-display text-[44px] font-extrabold leading-[1.05] tracking-[-0.02em]">Netritva Drishti</h1>
            <p className="deva text-heading-sm font-normal text-fg-2" lang="hi">
              नेतृत्व दृष्टि · चुनाव वॉर रूम
            </p>
          </div>
          <p className="max-w-md text-body text-fg-2">
            An election war room for every seat: tonight&apos;s issues ranked from public sources, a morning brief a human checks line by line, and nothing sent without approval.
          </p>
        </section>

        <section aria-labelledby="view-as" className="flex flex-col gap-4 animate-enter [animation-delay:80ms]">
          {demo ? (
            <>
              <div className="flex flex-col gap-1">
                <h2 id="view-as" className="text-label text-gold-fg">
                  View as
                </h2>
                <p className="text-body-sm text-fg-2">Demo mode. Pick a role to see the war room through that person&apos;s eyes.</p>
              </div>
              {error && (
                <p role="alert" className="rounded-card border border-red/40 bg-red-soft p-3 text-body-sm text-fg">
                  Could not sign in. Has the database been seeded? Run <code>pnpm db:seed</code>.
                </p>
              )}
              <form action={demoLoginAction} className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {PICKER.map((r) => {
                  const Icon = ROLE_ICON[r] ?? Settings;
                  return (
                    <button
                      key={r}
                      name="role"
                      value={r}
                      className={[
                        "group relative flex flex-col items-start gap-2.5 overflow-hidden rounded-card border border-line bg-surface-1 p-3.5 text-left shadow-highlight sm:flex-row sm:gap-3 sm:p-4",
                        "transition-[border-color,transform,background-color] duration-[var(--dur-2)] ease-[var(--ease-out)]",
                        "hover:border-line-strong hover:bg-surface-2 motion-safe:active:scale-[0.98]",
                        // A soft red glow along the top edge on hover.
                        "before:pointer-events-none before:absolute before:inset-x-6 before:top-0 before:h-px before:bg-red before:opacity-0 before:transition-opacity before:duration-[var(--dur-2)] hover:before:opacity-100",
                        "after:pointer-events-none after:absolute after:inset-x-0 after:top-0 after:h-10 after:bg-[radial-gradient(60%_100%_at_50%_0%,var(--red-soft),transparent)] after:opacity-0 after:transition-opacity after:duration-[var(--dur-2)] hover:after:opacity-100",
                      ].join(" ")}
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-input border border-line bg-surface-2 text-fg-2 transition-colors group-hover:text-fg [&_svg]:size-4 [&_svg]:stroke-[1.75]">
                        <Icon />
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-body font-semibold">{ROLE_LABELS[r].en}</span>
                        <span className="deva text-label font-normal text-fg-3" lang="hi">
                          {ROLE_LABELS[r].hi}
                        </span>
                        <span className="mt-1 text-body-sm text-fg-2">{ROLE_LABELS[r].blurb}</span>
                      </span>
                    </button>
                  );
                })}
              </form>
            </>
          ) : (
            <p id="view-as" className="text-body-sm text-fg-2">
              Production sign in uses an email magic link. It is not wired in the prototype; set DEMO_MODE=true.
            </p>
          )}
        </section>
      </div>

      <p className="px-6 pb-6 text-center text-label font-normal text-fg-3 lg:px-10">
        Confidential. Public data and the party&apos;s own reports only. No individual voter data.
      </p>
    </main>
  );
}
