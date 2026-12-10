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
}: {
  campaign: CampaignConfig;
  user: { name?: string | null; role: Role };
  demo: boolean;
  dark: boolean;
}) {
  return (
    <header className="flex h-14 items-center gap-4 border-b border-line bg-panel px-4">
      <form action={setCampaignAction} className="flex items-center gap-2">
        <label htmlFor="campaign" className="sr-only">
          Campaign
        </label>
        <select
          id="campaign"
          name="campaign"
          defaultValue={campaign.id}
          className="h-9 rounded-md border border-line bg-panel-2 px-2 text-sm font-semibold"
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
        <Badge variant="gold" title="Every number on screen is sample data in demo mode">
          Demo mode · Sample data
        </Badge>
      )}
      <div className="ml-auto flex items-center gap-3">
        <div className="text-right leading-tight">
          <div className="text-sm font-semibold">{user.name}</div>
          <div className="text-xs text-muted">Viewing as {ROLE_LABELS[user.role].en}</div>
        </div>
        <form action={toggleThemeAction}>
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
