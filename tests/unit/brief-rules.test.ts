import { describe, expect, it } from "vitest";
import { approvalProblems, checkLineProblem, submitProblems, watermarkText } from "@/lib/briefs/rules";

const line = (id: string, sources: string[], checked: boolean) => ({ id, text: `line ${id}`, source_ids: sources, checked_at: checked ? new Date() : null });

describe("brief rules", () => {
  it("a line without a source blocks approval, even when every line is checked", () => {
    const p = approvalProblems("checked", [line("a", ["s1"], true), line("b", [], true)]);
    expect(p.map((x) => x.code)).toEqual(["no_source"]);
    expect(p[0]!.line_ids).toEqual(["b"]);
  });

  it("unchecked lines block approval and submission", () => {
    expect(approvalProblems("checked", [line("a", ["s1"], false)]).map((x) => x.code)).toEqual(["unchecked"]);
    expect(submitProblems("in_review", [line("a", ["s1"], false)]).map((x) => x.code)).toEqual(["unchecked"]);
  });

  it("only a brief sent for approval can be approved", () => {
    expect(approvalProblems("in_review", [line("a", ["s1"], true)]).map((x) => x.code)).toEqual(["status"]);
    expect(approvalProblems("checked", [line("a", ["s1"], true)])).toEqual([]);
  });

  it("an approved or sent brief cannot be resubmitted", () => {
    expect(submitProblems("approved", [line("a", ["s1"], true)])[0]!.code).toBe("status");
    expect(submitProblems("sent_back", [line("a", ["s1"], true)])).toEqual([]);
  });

  it("an empty brief cannot go out", () => {
    expect(approvalProblems("checked", []).map((x) => x.code)).toEqual(["no_lines"]);
  });

  it("a line cannot be checked without a source", () => {
    expect(checkLineProblem(line("a", [], false))).toMatch(/no source/);
    expect(checkLineProblem(line("a", ["s1"], false))).toBeNull();
  });

  it("watermark names the reader and the time in IST", () => {
    expect(watermarkText("Demo Seat lead", new Date("2026-12-10T01:30:00Z"))).toBe("Confidential · Demo Seat lead · 10 Dec 2026, 07:00 IST");
  });
});
