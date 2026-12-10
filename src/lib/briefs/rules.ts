/**
 * Brief workflow rules. Pure functions, so the UI, the API and the tests
 * all use the same checks (BRIEF.md hard rules 3 and 4).
 */

export type BriefStatus = "draft" | "in_review" | "checked" | "approved" | "sent" | "sent_back";

export type LineForRules = {
  id: string;
  text: string;
  source_ids: string[];
  checked_at: Date | string | null;
};

/** Lines can be edited and checked only before the brief goes for approval. */
export const EDITABLE_STATUSES: BriefStatus[] = ["draft", "in_review", "sent_back"];
export const isEditable = (s: BriefStatus) => EDITABLE_STATUSES.includes(s);

export type Problem = { code: "no_lines" | "no_source" | "unchecked" | "status"; message: string; line_ids?: string[] };

const linesWithoutSource = (lines: LineForRules[]) => lines.filter((l) => l.source_ids.length === 0);
const uncheckedLines = (lines: LineForRules[]) => lines.filter((l) => !l.checked_at);

function lineProblems(lines: LineForRules[]): Problem[] {
  const out: Problem[] = [];
  if (!lines.length) out.push({ code: "no_lines", message: "The brief has no lines." });
  const noSource = linesWithoutSource(lines);
  if (noSource.length)
    out.push({
      code: "no_source",
      message: `${noSource.length} line${noSource.length === 1 ? " has" : "s have"} no source. Link a source or delete the line.`,
      line_ids: noSource.map((l) => l.id),
    });
  const unchecked = uncheckedLines(lines);
  if (unchecked.length)
    out.push({
      code: "unchecked",
      message: `${unchecked.length} line${unchecked.length === 1 ? " is" : "s are"} not checked yet.`,
      line_ids: unchecked.map((l) => l.id),
    });
  return out;
}

/** What stops an analyst sending the brief for approval. Empty means ready. */
export function submitProblems(status: BriefStatus, lines: LineForRules[]): Problem[] {
  const out = lineProblems(lines);
  if (!isEditable(status)) out.unshift({ code: "status", message: `The brief is ${statusLabel(status).toLowerCase()}, not in review.` });
  return out;
}

/** What stops the point person approving. Checked again here, whatever the UI showed. */
export function approvalProblems(status: BriefStatus, lines: LineForRules[]): Problem[] {
  const out = lineProblems(lines);
  if (status !== "checked") out.unshift({ code: "status", message: `Only a brief sent for approval can be approved. This one is ${statusLabel(status).toLowerCase()}.` });
  return out;
}

/** A line can be marked checked only when something stands behind it. */
export function checkLineProblem(line: LineForRules): string | null {
  return line.source_ids.length ? null : "This line has no source. Link a source before checking it, or delete the line.";
}

export function statusLabel(s: BriefStatus): string {
  return {
    draft: "AI draft",
    in_review: "In review",
    checked: "Waiting for approval",
    approved: "Approved",
    sent: "Sent",
    sent_back: "Sent back",
  }[s];
}

/** Rule 9: every rendered copy names its reader and the time it was made. */
export function watermarkText(readerName: string, at: Date, timeZone = "Asia/Kolkata"): string {
  const t = new Intl.DateTimeFormat("en-IN", { timeZone, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(at);
  return `Confidential · ${readerName} · ${t} IST`;
}
