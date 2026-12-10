export const ROLES = [
  "admin",
  "point_person",
  "war_room_lead",
  "analyst",
  "content",
  "compliance",
  "seat_lead",
  "cluster_lead",
  "field",
] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, { en: string; hi: string; blurb: string }> = {
  admin: { en: "Admin", hi: "एडमिन", blurb: "Everything, users, config" },
  point_person: { en: "Point person", hi: "पॉइंट पर्सन", blurb: "Approves briefs and films" },
  war_room_lead: { en: "War room lead", hi: "वॉर रूम लीड", blurb: "Assigns tasks, edits briefs" },
  analyst: { en: "Analyst", hi: "विश्लेषक", blurb: "Checks AI drafts line by line" },
  content: { en: "Content", hi: "कंटेंट", blurb: "Scripts, films, message lab" },
  compliance: { en: "Compliance", hi: "अनुपालन", blurb: "MCMC, permits, expenses" },
  seat_lead: { en: "Seat lead", hi: "सीट लीड", blurb: "Reads brief, updates tasks" },
  cluster_lead: { en: "Cluster lead", hi: "क्लस्टर लीड", blurb: "Several seats, reads briefs" },
  field: { en: "Field worker", hi: "फील्ड कार्यकर्ता", blurb: "Files ground reports" },
};

/** Actions checked on the server for every mutation. */
export type Permission =
  | "config.manage"
  | "users.manage"
  | "pipeline.run"
  | "brief.edit"
  | "brief.check_line"
  | "brief.submit"
  | "brief.approve"
  | "film.edit"
  | "film.approve"
  | "film.mcmc"
  | "screen.schedule"
  | "message.edit"
  | "message.native_check"
  | "issue.pin_hide"
  | "task.assign"
  | "task.update"
  | "expense.enter"
  | "field.report"
  | "turnout.report"
  | "seat.view_all"
  | "audit.view";

const ALL: Permission[] = [
  "config.manage",
  "users.manage",
  "pipeline.run",
  "brief.edit",
  "brief.check_line",
  "brief.submit",
  "brief.approve",
  "film.edit",
  "film.approve",
  "film.mcmc",
  "screen.schedule",
  "message.edit",
  "message.native_check",
  "issue.pin_hide",
  "task.assign",
  "task.update",
  "expense.enter",
  "field.report",
  "turnout.report",
  "seat.view_all",
  "audit.view",
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: ALL,
  point_person: ["brief.approve", "film.approve", "seat.view_all", "audit.view"],
  war_room_lead: [
    "brief.edit",
    "brief.check_line",
    "brief.submit",
    "task.assign",
    "task.update",
    "issue.pin_hide",
    "pipeline.run",
    "screen.schedule",
    "seat.view_all",
  ],
  analyst: ["brief.edit", "brief.check_line", "brief.submit", "issue.pin_hide", "message.native_check", "seat.view_all"],
  content: ["film.edit", "message.edit", "message.native_check", "seat.view_all"],
  compliance: ["film.mcmc", "screen.schedule", "expense.enter", "seat.view_all", "audit.view"],
  seat_lead: ["task.update", "field.report", "turnout.report"],
  cluster_lead: ["task.update", "field.report", "turnout.report"],
  field: ["field.report", "turnout.report"],
};

export function can(role: Role | undefined | null, p: Permission): boolean {
  return !!role && ROLE_PERMISSIONS[role].includes(p);
}
