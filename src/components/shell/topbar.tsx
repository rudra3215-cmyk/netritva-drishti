import { LogOut, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { listCampaigns, type CampaignConfig } from "@/lib/campaign";
import { ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { setCampaignAction, signOutAction, toggleThemeAction } from "@/app/actions";

export function Topbar({
  campaign,
  user,
  demo,
  dark,
  nav,
}: {
  campaign: CampaignConfig;
  user: { name?: string | null; role: Role };
  demo: boolean;
  dark: boolean;
  nav?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-panel px-2 md:static md:gap-4 md:px-4">
      {nav}
      <form action={setCampaignAction} className="flex items-center gap-2">
        <label htmlFor="campaign" className="sr-only">
          Campaign
        </label>
        <select
          id="campaign"
          name="campaign"
          defaultValue={campaign.id}
          className="h-9 max-w-[7.5rem] rounded-md border border-line bg-panel-2 px-2 text-sm font-semibold sm:max-w-none"
        >
          {listCampaigns().map((c) => (
            <option key={c.id} value={c.id}>
              {c.state} 2027
            </option>
          ))}
        </select>
        <Button type="submit" size="sm" variant="outline" aria-label="Switch campaign">
          Switch
        </Button>
      </form>
      {demo && (
        <Badge variant="gold" className="whitespace-nowrap" title="Every number on screen is sample data in demo mode">
          <span className="hidden sm:inline">Demo mode · </span>Sample data
        </Badge>
      )}
      <div className="ml-auto flex items-center gap-1 md:gap-3">
        <div className="hidden text-right leading-tight sm:block">
          <div className="text-sm font-semibold">{user.name}</div>
          <div className="text-xs text-muted">Viewing as {ROLE_LABELS[user.role].en}</div>
        </div>
        <form action={toggleThemeAction} className="hidden sm:block">
          <Button size="icon" variant="ghost" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
            {dark ? <Sun /> : <Moon />}
          </Button>
        </form>
        <form action={signOutAction}>
          <Button size="icon" variant="ghost" aria-label="Sign out">
            <LogOut />
          </Button>
        </form>
      </div>
    </header>
  );
}
