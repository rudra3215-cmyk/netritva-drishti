import type { Role } from "./auth/roles";

/** Highest milestone whose screens are built. Bump as milestones land. */
export const BUILT_MILESTONE = 8;

export type NavItem = {
  href: string;
  label: string;
  labelHi: string;
  icon: string;
  milestone: number;
  section: NavSection;
  roles?: Role[]; // omitted = everyone except field
};

export const NAV_SECTIONS = ["Tonight", "Campaign", "Ground and results", "Setup"] as const;
export type NavSection = (typeof NAV_SECTIONS)[number];

export const NAV: NavItem[] = [
  { href: "/", label: "War room", labelHi: "वॉर रूम", icon: "LayoutDashboard", section: "Tonight", milestone: 1 },
  { href: "/seats", label: "Seats", labelHi: "सीटें", icon: "MapPinned", section: "Campaign", milestone: 2 },
  { href: "/briefs", label: "Brief review", labelHi: "ब्रीफ समीक्षा", icon: "FileCheck2", section: "Tonight", milestone: 4 },
  { href: "/approvals", label: "Approvals", labelHi: "स्वीकृति", icon: "Stamp", section: "Tonight", milestone: 4 },
  { href: "/messages", label: "Message lab", labelHi: "संदेश लैब", icon: "Languages", section: "Campaign", milestone: 5 },
  { href: "/films", label: "Film bank", labelHi: "फिल्म बैंक", icon: "Clapperboard", section: "Campaign", milestone: 5 },
  { href: "/screens", label: "Screens", labelHi: "स्क्रीन", icon: "MonitorPlay", section: "Campaign", milestone: 6 },
  { href: "/roll-watch", label: "Roll watch", labelHi: "मतदाता सूची", icon: "ListChecks", section: "Campaign", milestone: 6 },
  { href: "/polling-day", label: "Polling day", labelHi: "मतदान दिवस", icon: "Vote", section: "Ground and results", milestone: 6 },
  { href: "/scorecard", label: "Scorecard", labelHi: "स्कोरकार्ड", icon: "Gauge", section: "Ground and results", milestone: 6 },
  { href: "/report", label: "Field report", labelHi: "ज़मीनी रिपोर्ट", icon: "Smartphone", section: "Ground and results", milestone: 6, roles: ["field", "seat_lead", "cluster_lead", "admin"] },
  { href: "/admin", label: "Admin", labelHi: "एडमिन", icon: "Settings", section: "Setup", milestone: 3, roles: ["admin", "war_room_lead"] },
  { href: "/demo", label: "Demo script", labelHi: "डेमो", icon: "Presentation", section: "Setup", milestone: 8, roles: ["admin", "point_person", "war_room_lead", "analyst"] },
];

export function navFor(role: Role): NavItem[] {
  if (role === "field") return NAV.filter((n) => n.href === "/report");
  return NAV.filter((n) => !n.roles || n.roles.includes(role));
}
