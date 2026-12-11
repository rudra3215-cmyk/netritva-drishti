"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowRightLeft, LogOut, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import { NAV_SECTIONS, type NavItem } from "@/lib/nav";
import { NavIcon } from "@/components/shell/icon";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { Select } from "./input";

export type ShellCampaign = { id: string; state: string };

/** Menu items grouped by section. Used by the sidebar and by the phone drawer. */
export function NavList({
  items,
  collapsed = false,
  onNavigate,
}: {
  items: NavItem[];
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-5 px-3">
      {NAV_SECTIONS.map((section) => {
        const inSection = items.filter((n) => n.section === section);
        if (!inSection.length) return null;
        return (
          <div key={section} className="flex flex-col gap-0.5">
            <div className={cn("px-3 pb-1 text-eyebrow uppercase text-fg-3", collapsed && "sr-only")}>
              {section}
            </div>
            {inSection.map((n) => {
              const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? n.label : undefined}
                  className={cn(
                    "relative flex h-9 items-center gap-3 px-3 text-body-sm font-medium text-fg-2",
                    "transition-colors duration-[var(--dur-1)] ease-[var(--ease-out)] hover:bg-surface-3 hover:text-fg",
                    active &&
                      "bg-surface-3 text-fg before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-red",
                    collapsed && "justify-center px-0",
                  )}
                >
                  <NavIcon
                    name={n.icon}
                    className={cn("size-4 shrink-0 stroke-[1.75]", active ? "text-fg" : "text-fg-2")}
                  />
                  <span className={cn("truncate", collapsed && "sr-only")}>{n.label}</span>
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

/** Campaign switcher, role, theme and sign out: the bottom of the sidebar and of the phone drawer. */
export function ShellControls({
  campaign,
  campaigns,
  roleLabel,
  dark,
  collapsed = false,
  actions,
}: {
  campaign: string;
  campaigns: ShellCampaign[];
  roleLabel: string;
  dark: boolean;
  collapsed?: boolean;
  actions: { setCampaign: (f: FormData) => void; toggleTheme: () => void; signOut: () => void };
}) {
  const iconBtn =
    "grid size-9 place-items-center text-fg-2 transition-colors duration-[var(--dur-1)] hover:bg-surface-3 hover:text-fg [&_svg]:size-4 [&_svg]:stroke-[1.75]";
  return (
    <div className={cn("flex flex-col gap-3 border-t border-line p-3", collapsed && "items-center")}>
      {!collapsed && (
        <form action={actions.setCampaign} className="flex items-center gap-1.5">
          <label htmlFor="campaign" className="sr-only">
            Campaign
          </label>
          <Select id="campaign" name="campaign" defaultValue={campaign} className="pl-2.5 pr-7 text-caption">
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.state} 2027
              </option>
            ))}
          </Select>
          <button
            type="submit"
            aria-label="Switch campaign"
            title="Switch campaign"
            className={cn(iconBtn, "shrink-0 border border-line bg-surface-2")}
          >
            <ArrowRightLeft />
          </button>
        </form>
      )}
      {!collapsed && <div className="px-1 text-label text-fg-3">Viewing as {roleLabel}</div>}
      <div className={cn("flex items-center gap-1", collapsed && "flex-col")}>
        <form action={actions.toggleTheme}>
          <button
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Light mode" : "Dark mode"}
            className={iconBtn}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </form>
        <form action={actions.signOut}>
          <button aria-label="Sign out" title="Sign out" className={iconBtn}>
            <LogOut />
          </button>
        </form>
      </div>
    </div>
  );
}

/** 240px, folds to 64px of icons. The choice is kept in a cookie so the server draws it right first time. */
export function Sidebar(props: {
  items: NavItem[];
  initiallyCollapsed: boolean;
  controls: Omit<React.ComponentProps<typeof ShellControls>, "collapsed">;
}) {
  const [collapsed, setCollapsed] = useState(props.initiallyCollapsed);
  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `drishti_nav=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen flex-col border-r border-line bg-surface-1 md:flex",
        "transition-[width] duration-[var(--dur-3)] ease-[var(--ease-out)]",
        collapsed ? "w-16" : "w-60",
      )}
    >
      {/* The logo leads (BRAND_BRIEF.md 4.4): the wordmark, the monogram when folded. */}
      <Link
        href="/"
        className={cn("flex shrink-0 flex-col gap-2 px-5 pb-4 pt-5", collapsed && "items-center px-0")}
      >
        {collapsed ? (
          <Logo kind="monogram" width={32} decorative />
        ) : (
          <>
            <Logo kind="wordmark" width={128} decorative />
            <span aria-hidden className="text-eyebrow uppercase text-fg-3">
              Drishti{" "}
              <span className="deva normal-case tracking-normal" lang="hi">
                दृष्टि
              </span>
            </span>
          </>
        )}
        <span className="sr-only">Netritva Drishti, war room home</span>
      </Link>
      <div className="flex-1 overflow-y-auto py-3">
        <NavList items={props.items} collapsed={collapsed} />
      </div>
      <ShellControls {...props.controls} collapsed={collapsed} />
      <button
        onClick={toggle}
        aria-label={collapsed ? "Expand the menu" : "Collapse the menu"}
        title={collapsed ? "Expand" : "Collapse"}
        className="mx-3 mb-3 grid h-8 place-items-center text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg [&_svg]:size-4 [&_svg]:stroke-[1.75]"
      >
        {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
      </button>
    </aside>
  );
}
