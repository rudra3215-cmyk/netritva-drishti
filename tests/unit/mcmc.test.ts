import { describe, expect, it } from "vitest";
import { clearedStock, daysUntilPlayable, earliestPlayDate, earliestPlayDateFrom, playProblem, seatsShort } from "@/lib/rules/mcmc";

describe("MCMC earliest play date", () => {
  it("is the clearance date plus the lead days", () => {
    expect(earliestPlayDate("2026-12-10", 2)).toBe("2026-12-12");
    expect(earliestPlayDate("2026-12-31", 2)).toBe("2027-01-02");
    expect(earliestPlayDate("2026-12-10", 0)).toBe("2026-12-10");
  });

  it("uses the IST calendar day of the clearance", () => {
    // 20:00 UTC on 9 Dec is 01:30 IST on 10 Dec.
    expect(earliestPlayDateFrom(new Date("2026-12-09T20:00:00Z"), 2)).toBe("2026-12-12");
  });

  it("rejects bad input", () => {
    expect(() => earliestPlayDate("10/12/2026", 2)).toThrow();
    expect(() => earliestPlayDate("2026-12-10", -1)).toThrow();
  });
});

describe("scheduling a film", () => {
  const film = { status: "cleared" as const, earliest_play_date: "2026-12-12", sizes: ["large", "mid"] };

  it("refuses a play before the earliest play date", () => {
    expect(playProblem(film, "2026-12-11", "large")).toMatch(/Too early/);
    expect(playProblem(film, "2026-12-12", "large")).toBeNull();
    expect(playProblem(film, "2026-12-20", "mid")).toBeNull();
  });

  it("refuses a film that is not cleared, whatever the date", () => {
    for (const status of ["scripting", "edited", "submitted", "rejected", "expired"] as const) {
      expect(playProblem({ ...film, status }, "2027-01-30", "large")).toMatch(/Only a film cleared/);
    }
  });

  it("refuses the wrong screen size or a dark screen", () => {
    expect(playProblem(film, "2026-12-12", "small")).toMatch(/not cut for small/);
    expect(playProblem(film, "2026-12-12", "large", false)).toMatch(/not active/);
  });

  it("counts days until playable", () => {
    expect(daysUntilPlayable("2026-12-12", "2026-12-10")).toBe(2);
    expect(daysUntilPlayable("2026-12-12", "2026-12-15")).toBe(0);
    expect(daysUntilPlayable(null, "2026-12-15")).toBeNull();
  });
});

describe("film stock per seat", () => {
  const films = [
    { seat_id: "a", status: "cleared" as const },
    { seat_id: "a", status: "submitted" as const },
    { seat_id: null, status: "cleared" as const },
    { seat_id: "b", status: "expired" as const },
  ];
  it("counts the seat's own cleared films plus party-wide ones", () => {
    expect(clearedStock(films, "a")).toBe(2);
    expect(clearedStock(films, "b")).toBe(1);
  });
  it("lists live seats below target, worst first", () => {
    const short = seatsShort([{ id: "a" }, { id: "b" }], films, 2);
    expect(short.map((s) => [s.seat.id, s.cleared])).toEqual([["b", 1]]);
  });
});
