import { describe, expect, it } from "vitest";
import { scoreIssue, trendOf, SCORE_WEIGHTS, displayScore } from "@/lib/scoring";

describe("issue score", () => {
  it("weights add up to 1", () => {
    expect(Object.values(SCORE_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it("gives the maximum to a doubled, field-confirmed, diverse, well-matched issue", () => {
    const s = scoreIssue({ nightly: [2, 2, 2, 8], maxVolumeInSeat: 8, distinctSources: 5, fieldConfirmed: true, seatRelevance: 1 });
    expect(s.total).toBe(1);
    expect(displayScore(s.total)).toBe(100);
  });

  it("matches the written formula for a middling issue", () => {
    const s = scoreIssue({ nightly: [4, 4, 4, 6], maxVolumeInSeat: 12, distinctSources: 2, fieldConfirmed: false, seatRelevance: 0.5 });
    // 0.35*0.5 + 0.25*0.5 + 0.15*0.5 + 0 + 0.10*0.5
    expect(s.total).toBeCloseTo(0.425, 3);
  });

  it("never lets a falling issue get growth credit", () => {
    const s = scoreIssue({ nightly: [10, 10, 10, 2], maxVolumeInSeat: 10, distinctSources: 1, fieldConfirmed: false, seatRelevance: 1 });
    expect(s.growth_vs_3_night_avg).toBe(0);
  });

  it("handles empty history and zero volume without NaN", () => {
    const s = scoreIssue({ nightly: [], maxVolumeInSeat: 0, distinctSources: 0, fieldConfirmed: false, seatRelevance: 0 });
    expect(s.total).toBe(0);
  });
});

describe("trend", () => {
  it("marks rising, steady and falling against the 3 night average", () => {
    expect(trendOf([3, 3, 3, 5, 6])).toBe("rising");
    expect(trendOf([3, 3, 3, 3, 3])).toBe("steady");
    expect(trendOf([5, 5, 5, 2, 2])).toBe("falling");
    expect(trendOf([0, 0, 0, 2, 2])).toBe("rising");
  });

  it("ignores a single noisy night", () => {
    expect(trendOf([0, 1, 0, 0, 1])).toBe("steady");
    expect(trendOf([3, 3, 3, 4, 3])).toBe("steady");
  });
});
