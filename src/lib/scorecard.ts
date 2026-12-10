import type { ScorecardRow } from "@/lib/queries/ops";
import { spendLevel, spendShare } from "@/lib/rules/spend";

export function scorecardView(rows: ScorecardRow[], limit: number, filmTarget: number) {
  return rows.map((r) => ({
    ...r,
    tasks_pct: r.tasks_total ? Math.round((r.tasks_done / r.tasks_total) * 100) : null,
    spend_pct: spendShare(r.spend_inr, limit),
    spend_level: spendLevel(r.spend_inr, limit),
    films_short: r.films_cleared < filmTarget,
  }));
}
export type ScorecardView = ReturnType<typeof scorecardView>[number];

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Guard against spreadsheet formulas in text cells.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function scorecardCsv(rows: ScorecardView[], from: string, to: string) {
  const head = ["week_from", "week_to", "seat_number", "seat_name", "wave", "briefs_sent", "lines_checked", "tasks_done", "tasks_total", "tasks_done_pct", "screen_plays_with_proof", "films_cleared", "spend_inr", "spend_pct_of_limit"];
  const lines = rows.map((r) => [from, to, r.number, r.name, r.wave, r.briefs_sent, r.lines_checked, r.tasks_done, r.tasks_total, r.tasks_pct, r.screens_played, r.films_cleared, r.spend_inr, r.spend_pct].map(csvCell).join(","));
  return `${head.join(",")}\n${lines.join("\n")}\n`;
}
