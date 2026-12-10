import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { demoLoginAction } from "@/app/actions";

const PICKER: Role[] = ["point_person", "war_room_lead", "analyst", "content", "compliance", "seat_lead", "field", "admin"];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const s = await auth();
  if (s?.user) redirect("/");
  const { error } = await searchParams;
  const demo = process.env.DEMO_MODE === "true";
  return (
    <main className="grid min-h-screen place-items-center bg-abyss p-6 text-cream">
      <div className="w-full max-w-2xl">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded bg-brand text-lg font-black text-white">N</span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Netritva Drishti</h1>
            <p className="deva text-sm text-cream/70" lang="hi">
              नेतृत्व दृष्टि · चुनाव वॉर रूम
            </p>
          </div>
        </div>
        {demo ? (
          <>
            <h2 className="mb-1 text-sm font-bold uppercase tracking-widest text-gold-fg">View as</h2>
            <p className="mb-4 text-sm text-cream/70">Demo mode. Pick a role to see the war room through that person&apos;s eyes.</p>
            {error && (
              <p role="alert" className="mb-4 rounded border border-brand bg-brand/20 p-3 text-sm">
                Could not sign in. Has the database been seeded? Run <code>pnpm db:seed</code>.
              </p>
            )}
            <form action={demoLoginAction} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PICKER.map((r) => (
                <button
                  key={r}
                  name="role"
                  value={r}
                  className="rounded-lg border border-white/15 bg-white/5 p-4 text-left transition hover:border-brand hover:bg-brand/15"
                >
                  <div className="font-bold">{ROLE_LABELS[r].en}</div>
                  <div className="deva text-xs text-cream/60" lang="hi">
                    {ROLE_LABELS[r].hi}
                  </div>
                  <div className="mt-2 text-xs text-cream/60">{ROLE_LABELS[r].blurb}</div>
                </button>
              ))}
            </form>
          </>
        ) : (
          <p className="text-sm text-cream/70">
            Production sign in uses an email magic link. It is not wired in the prototype; set DEMO_MODE=true.
          </p>
        )}
        <p className="mt-8 text-xs text-cream/70">
          Confidential. Public data and the party&apos;s own reports only. No individual voter data.
        </p>
      </div>
    </main>
  );
}
