"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRight, Menu, X } from "lucide-react";
import { NAV, type NavItem } from "@/lib/nav";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { BriefCountdown } from "./countdown";
import { NavList, ShellControls } from "./sidebar";
import { CommandPalette } from "./command-palette";

/** "War room / Seats / Seat 390", from the address. */
function crumbs(path: string): { label: string; href?: string }[] {
  if (path === "/") return [{ label: "War room" }];
  const parts = path.split("/").filter(Boolean);
  const top = NAV.find((n) => n.href === `/${parts[0]}`);
  const out: { label: string; href?: string }[] = [{ label: "War room", href: "/" }];
  if (top) out.push({ label: top.label, href: parts.length > 1 ? top.href : undefined });
  if (parts[0] === "seats" && parts[1]) out.push({ label: `Seat ${parts[1]}` });
  if (parts[0] === "briefs" && parts[1])
    out.push({
      label: parts[2] === "preview" ? "Reader preview" : "Brief",
      href: parts[2] ? `/briefs/${parts[1]}` : undefined,
    });
  if (parts[0] === "briefs" && parts[2] === "preview") out.push({ label: "Preview" });
  if (parts[0] === "dev") out.push({ label: "UI kit" });
  return out
    .slice(0, 1)
    .concat(out.slice(1))
    .filter((c, i, a) => i === 0 || c.label !== a[i - 1]!.label);
}

/**
 * 56px. Breadcrumb on the left, the countdown to the morning brief in the
 * centre, the user on the right. A hairline appears under it once the page scrolls.
 */
export function Topbar({
  user,
  demo,
  briefAt,
  items,
  controls,
  canRun,
}: {
  user: { name: string; initials: string };
  demo: boolean;
  briefAt: string;
  items: NavItem[];
  controls: React.ComponentProps<typeof ShellControls>;
  canRun: boolean;
}) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  const trail = crumbs(path);

  return (
    <header
      className={cn(
        "sticky top-0 z-30 grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b px-3 md:px-6",
        "transition-[background-color,border-color] duration-[var(--dur-2)] ease-[var(--ease-out)]",
        scrolled ? "border-line bg-bg" : "border-transparent bg-bg",
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          className="grid size-11 place-items-center text-fg-2 hover:bg-surface-3 md:hidden [&_svg]:size-5 [&_svg]:stroke-[1.75]"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <Link href="/" className="md:hidden" aria-label="Netritva Drishti, war room home">
          <Logo kind="monogram" width={28} decorative />
        </Link>
        <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
          <ol className="flex items-center gap-1.5 text-body-sm">
            {trail.map((c, i) => (
              <li key={i} className="flex min-w-0 items-center gap-1.5">
                {i > 0 && <ChevronRight aria-hidden className="size-3.5 shrink-0 stroke-[1.75] text-fg-3" />}
                {c.href ? (
                  <Link href={c.href} className="truncate text-fg-2 transition-colors hover:text-fg">
                    {c.label}
                  </Link>
                ) : (
                  <span
                    aria-current="page"
                    className="title-voice truncate text-title font-extrabold tracking-[-0.02em] text-display-fg"
                  >
                    {c.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <BriefCountdown at={briefAt} />

      <div className="flex items-center justify-end gap-3">
        <CommandPalette
          items={items}
          canRun={canRun}
          campaign={controls.campaign}
          campaigns={controls.campaigns}
          actions={controls.actions}
          dark={controls.dark}
        />
        {demo && (
          <span
            title="Every number on screen is sample data in demo mode"
            className="inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap border border-line px-2 text-label text-fg-2"
          >
            <span className="size-1.5 rounded-full bg-gold" aria-hidden />
            <span className="hidden lg:inline">Demo mode · </span>Sample data
          </span>
        )}
        <span className="hidden items-center gap-2 sm:flex" title={user.name}>
          <span className="hidden whitespace-nowrap text-body-sm text-fg-2 2xl:inline">{user.name}</span>
          <span
            className="grid size-8 place-items-center rounded-full border border-line bg-surface-2 text-label text-fg"
            aria-hidden
          >
            {user.initials}
          </span>
        </span>
      </div>

      {open && (
        <div className="fixed inset-x-0 bottom-0 top-14 z-40 flex flex-col overflow-y-auto border-t border-line bg-surface-1 md:hidden">
          <div className="flex-1 py-4">
            <NavList items={items} onNavigate={() => setOpen(false)} />
          </div>
          <ShellControls {...controls} />
        </div>
      )}
    </header>
  );
}
