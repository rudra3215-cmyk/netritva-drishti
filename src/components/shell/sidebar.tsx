"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/lib/nav";
import { NavIcon } from "./icon";

export function Sidebar({ items, built }: { items: NavItem[]; built: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5 p-2">
      {items.map((n) => {
        const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
        const soon = n.milestone > built;
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted hover:bg-panel-2 hover:text-fg",
              active && "bg-brand/10 text-fg shadow-[inset_3px_0_0_var(--color-brand)]",
            )}
          >
            <NavIcon name={n.icon} className="size-4" />
            <span className="flex-1">{n.label}</span>
            {soon && <span className="text-[10px] uppercase tracking-wider text-muted/70">M{n.milestone}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
