import type { Role } from "./auth/roles";

/** Highest milestone whose screens are built. Bump as milestones land. */
export const BUILT_MILESTONE = 2;

export type NavItem = {
  href: string;
  label: string;
  labelHi: string;
  icon: string;
  milestone: number;
  roles?: Role[]; // omitted = everyone except field
};

export const NAV: NavItem[] = [
  { href: "/", label: "War room", labelHi: "वॉर रूम", icon: "LayoutDashboard", milestone: 1 },
  { href: "/seats", label: "Seats", labelHi: "सीटें", icon: "MapPinned", milestone: 2 },
  { href: "/briefs", label: "Brief review", labelHi: "ब्रीफ समीक्षा", icon: "FileCheck2", milestone: 4 },
  { href: "/approvals", label: "Approvals", labelHi: "स्वीकृति", icon: "Stamp", milestone: 4 },
  { href: "/messages", label: "Message lab", labelHi: "संदेश लैब", icon: "Languages", milestone: 5 },
  { href: "/films", label: "Film bank", labelHi: "फिल्म बैंक", icon: "Clapperboard", milestone: 5 },
  { href: "/screens", label: "Screens", labelHi: "स्क्रीन", icon: "MonitorPlay", milestone: 6 },
  { href: "/roll-watch", label: "Roll watch", labelHi: "मतदाता सूची", icon: "ListChecks", milestone: 6 },
  { href: "/polling-day", label: "Polling day", labelHi: "मतदान दिवस", icon: "Vote", milestone: 6 },
  { href: "/scorecard", label: "Scorecard", labelHi: "स्कोरकार्ड", icon: "Gauge", milestone: 6 },
  { href: "/report", label: "Field report", labelHi: "ज़मीनी रिपोर्ट", icon: "Smartphone", milestone: 6, roles: ["field", "seat_lead", "cluster_lead", "admin"] },
  { href: "/admin", label: "Admin", labelHi: "एडमिन", icon: "Settings", milestone: 3, roles: ["admin", "war_room_lead"] },
  { href: "/demo", label: "Demo script", labelHi: "डेमो", icon: "Presentation", milestone: 8, roles: ["admin", "point_person", "war_room_lead", "analyst"] },
];

export function navFor(role: Role): NavItem[] {
  if (role === "field") return NAV.filter((n) => n.href === "/report");
  return NAV.filter((n) => !n.roles || n.roles.includes(role));
}
