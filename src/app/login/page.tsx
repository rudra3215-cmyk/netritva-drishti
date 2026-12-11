import { redirect } from "next/navigation";
import {
  BarChart3,
  Crown,
  Footprints,
  MapPin,
  MonitorDot,
  PenLine,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { auth } from "@/auth";
import { ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { currentCampaign } from "@/lib/current-campaign";
import { campaignShape } from "@/lib/queries/geo";
import { demoLoginAction } from "@/app/actions";
import { Logo, NetritvaLogo } from "@/components/brand/logo";
import { CREDIT_LINE } from "@/components/brand/credit";
import { Splash } from "@/components/brand/splash";

const PICKER: Role[] = [
  "point_person",
  "war_room_lead",
  "analyst",
  "content",
  "compliance",
  "seat_lead",
  "field",
  "admin",
];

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

/** The state's outline, from the seat tile layout, drawn faintly in the poster half, away from the logo. */
async function StateOutline() {
  try {
    const c = await currentCampaign();
    const { layout, outline } = await campaignShape(c.id);
    if (!outline) return null;
    return (
      <svg
        aria-hidden
        viewBox={`-2 -2 ${layout.cols + 4} ${layout.rows + 4}`}
        preserveAspectRatio="xMaxYMax meet"
        className="pointer-events-none absolute -bottom-6 -right-10 h-[46%] w-[60%] opacity-[0.12]"
      >
        <path
          d={outline}
          pathLength={1}
          fill="none"
          stroke="var(--text)"
          strokeWidth={0.08}
          strokeLinejoin="miter"
          strokeDasharray="1"
          className="animate-draw"
        />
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
    <main className="grid min-h-screen bg-bg text-fg lg:grid-cols-2">
      <Splash />
      {/* The poster half, in the Red theme (BRAND_BRIEF.md 4.3 and the cover recipe in 3.4). */}
      <section className="theme-red relative isolate flex flex-col justify-between gap-12 overflow-hidden px-6 py-8 sm:px-10 lg:min-h-screen lg:px-12 lg:py-12">
        <StateOutline />
        <Logo kind="lockup" tone="on-red" width={260} />
        <div className="flex max-w-xl flex-col">
          <h1 className="title-voice text-[2.5rem] leading-[2.5rem] font-extrabold tracking-[-0.04em] text-display-fg sm:text-hero sm:leading-[3.25rem]">
            every seat, read every night
          </h1>
          <p className="deva mt-4 text-title font-normal text-fg-2" lang="hi">
            नेतृत्व दृष्टि · चुनाव वॉर रूम
          </p>
          <p className="mt-4 max-w-md text-lede text-fg">
            Tonight&apos;s issues ranked from public sources, a morning brief a human checks line by line, and
            nothing sent without approval.
          </p>
        </div>
        {/* Netritva, the maker, signs the poster small (BRAND_BRIEF.md 5.3). */}
        <div className="flex flex-col gap-3">
          <NetritvaLogo kind="wordmark" tone="cream" width={112} />
          <p className="text-caption text-fg-2">{CREDIT_LINE}</p>
        </div>
      </section>

      {/* The Night half: who are you? */}
      <section
        aria-labelledby="view-as"
        className="dark flex flex-col justify-center gap-6 bg-bg px-6 py-10 text-fg sm:px-10 lg:px-12"
      >
        {demo ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-2">
                <h2 id="view-as" className="text-eyebrow uppercase text-fg-2">
                  View as
                </h2>
                <p className="text-body text-fg-2">
                  Demo mode. Pick a role to see the war room through that person&apos;s eyes.
                </p>
              </div>
              <span className="inline-flex h-[22px] items-center gap-1.5 bg-surface-2 px-2 text-caption text-fg-2">
                <span className="size-1.5 rounded-full bg-gold" aria-hidden />
                Sample data
              </span>
            </div>
            {error && (
              <p role="alert" className="bg-red-soft p-3 text-body-sm text-fg">
                Could not sign in. Has the database been seeded? Run <code>pnpm db:seed</code>.
              </p>
            )}
            {/* Square fields with hairlines between them; hover raises a 2px red bar on the top edge. */}
            <form action={demoLoginAction} className="grid grid-cols-2 gap-px bg-line">
              {PICKER.map((r) => {
                const Icon = ROLE_ICON[r] ?? Settings;
                return (
                  <button
                    key={r}
                    name="role"
                    value={r}
                    className={[
                      "group relative flex flex-col items-start gap-3 bg-surface-1 p-4 text-left sm:p-5",
                      "transition-colors duration-[var(--dur-2)] ease-[var(--ease-out)] hover:bg-surface-2",
                      "before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-red before:opacity-0 before:transition-opacity before:duration-[var(--dur-2)] hover:before:opacity-100 focus-visible:before:opacity-100",
                    ].join(" ")}
                  >
                    <Icon
                      aria-hidden
                      className="size-4 stroke-[1.75] text-fg-2 transition-colors group-hover:text-fg"
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-body font-bold">{ROLE_LABELS[r].en}</span>
                      <span className="deva text-caption font-normal text-fg-3" lang="hi">
                        {ROLE_LABELS[r].hi}
                      </span>
                      <span className="mt-1.5 text-caption font-normal text-fg-2">
                        {ROLE_LABELS[r].blurb}
                      </span>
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
        <p className="text-caption text-fg-3">
          Confidential. Public data and the party&apos;s own reports only. No individual voter data.
        </p>
      </section>
    </main>
  );
}
