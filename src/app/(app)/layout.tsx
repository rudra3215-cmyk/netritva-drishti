import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { currentCampaign } from "@/lib/current-campaign";
import { listCampaigns } from "@/lib/campaign";
import { ROLE_LABELS, can } from "@/lib/auth/roles";
import { navFor } from "@/lib/nav";
import { setCampaignAction, signOutAction, toggleThemeAction } from "@/app/actions";
import { Sidebar } from "@/components/ui-premium/sidebar";
import { Topbar } from "@/components/ui-premium/topbar";
import { Toaster } from "@/components/ui-premium/toaster";
import { DemoBar } from "@/components/demo/demo-bar";
import { Splash } from "@/components/brand/splash";

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?"
  );
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const campaign = await currentCampaign();
  const jar = await cookies();
  const dark = jar.get("drishti_theme")?.value !== "light";
  const navCollapsed = jar.get("drishti_nav")?.value === "collapsed";
  const items = navFor(session.user.role);
  const name = session.user.name ?? "Signed in";
  const controls = {
    campaign: campaign.id,
    campaigns: listCampaigns().map((c) => ({ id: c.id, state: c.state })),
    roleLabel: ROLE_LABELS[session.user.role].en,
    dark,
    actions: { setCampaign: setCampaignAction, toggleTheme: toggleThemeAction, signOut: signOutAction },
  };
  return (
    <div className="flex min-h-screen">
      <Splash />
      <a
        href="#main"
        className="sr-only z-50 bg-red px-4 py-2 font-bold text-cream focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <Sidebar items={items} initiallyCollapsed={navCollapsed} controls={controls} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          user={{ name, initials: initials(name) }}
          demo={process.env.DEMO_MODE === "true"}
          briefAt={campaign.brief_send_time}
          items={items}
          controls={controls}
          canRun={can(session.user.role, "pipeline.run")}
        />
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col p-4 outline-none md:p-8">
          {children}
          <DemoBar />
        </main>
      </div>
      <Toaster />
    </div>
  );
}
