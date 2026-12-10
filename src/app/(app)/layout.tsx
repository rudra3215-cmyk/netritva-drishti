import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { currentCampaign } from "@/lib/current-campaign";
import { BUILT_MILESTONE, navFor } from "@/lib/nav";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { MobileNav } from "@/components/shell/mobile-nav";
import { DemoBar } from "@/components/demo/demo-bar";


export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const campaign = await currentCampaign();
  const dark = (await cookies()).get("drishti_theme")?.value !== "light";
  return (
    <div className="grid min-h-screen md:grid-cols-[220px_1fr]">
      <a href="#main" className="sr-only z-50 rounded-md bg-brand px-4 py-2 font-bold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <aside className="hidden border-r border-line bg-panel md:block">
        <div className="flex h-14 items-center gap-2 border-b border-line px-4">
          <span className="grid size-7 place-items-center rounded bg-brand text-sm font-black text-white">N</span>
          <div className="leading-tight">
            <div className="text-sm font-extrabold tracking-tight">Netritva Drishti</div>
            <div className="deva text-[11px] text-muted" lang="hi">
              नेतृत्व दृष्टि
            </div>
          </div>
        </div>
        <Sidebar items={navFor(session.user.role)} built={BUILT_MILESTONE} />
      </aside>
      <div className="flex min-w-0 flex-col">
        <Topbar campaign={campaign} user={session.user} demo={process.env.DEMO_MODE === "true"} dark={dark} nav={<MobileNav items={navFor(session.user.role)} built={BUILT_MILESTONE} />} />
        <main id="main" tabIndex={-1} className="flex-1 p-4 outline-none md:p-6">
          {children}
          <DemoBar />
        </main>
      </div>
    </div>
  );
}
