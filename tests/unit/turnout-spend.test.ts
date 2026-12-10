import { describe, expect, it } from "vitest";
import { boothTarget, gap, isBehind, turnoutProblem } from "@/lib/rules/turnout";
import { formatInr, spendLevel, spendShare, spendTotals } from "@/lib/rules/spend";

describe("polling day turnout", () => {
  it("targets follow the 2022 turnout and the slot share", () => {
    expect(boothTarget(1000, 60, "17:00")).toBe(600);
    expect(boothTarget(1000, 60, "09:00")).toBe(102);
    expect(boothTarget(1000, 60, "13:00")).toBe(372);
  });
  it("flags booths under 90% of target", () => {
    expect(isBehind({ electors: 1000, turnout2022: 60, slot: "13:00", polled: 330 })).toBe(true);
    expect(isBehind({ electors: 1000, turnout2022: 60, slot: "13:00", polled: 340 })).toBe(false);
    expect(gap({ electors: 1000, turnout2022: null, slot: "13:00", polled: 10 })).toBeNull();
  });
  it("refuses counts that go down or exceed electors", () => {
    expect(turnoutProblem(200, 1000, 250)).toMatch(/cannot go down/);
    expect(turnoutProblem(1200, 1000, null)).toMatch(/more than/);
    expect(turnoutProblem(300, 1000, 250)).toBeNull();
  });
});

describe("spend against the limit (rule 7)", () => {
  it("totals by candidate seat", () => {
    const t = spendTotals([
      { seat_id: "a", amount_inr: 100 },
      { seat_id: "b", amount_inr: 50 },
      { seat_id: "a", amount_inr: 25 },
    ]);
    expect(t.get("a")).toBe(125);
    expect(t.get("b")).toBe(50);
  });
  it("refuses an expense with no seat", () => {
    expect(() => spendTotals([{ seat_id: "", amount_inr: 5 }])).toThrow(/one candidate/);
  });
  it("levels at 60, 80 and over 100 percent", () => {
    const limit = 40_00_000;
    expect(spendShare(24_00_000, limit)).toBe(60);
    expect(spendLevel(23_00_000, limit)).toBe("ok");
    expect(spendLevel(24_00_000, limit)).toBe("watch");
    expect(spendLevel(38_00_000, limit)).toBe("near");
    expect(spendLevel(40_00_001, limit)).toBe("over");
  });
  it("formats rupees in lakh", () => {
    expect(formatInr(38_00_000)).toBe("₹38.00 lakh");
    expect(formatInr(5000)).toBe("₹5,000");
  });
});
