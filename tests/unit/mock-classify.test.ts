import { describe, expect, it } from "vitest";
import { LEXICON, lexiconTopic } from "@/lib/ai/mock/lexicon";
import { STORYLINES } from "@/lib/ai/mock/storylines";
import { isForbiddenAttribute } from "@/lib/rules/forbidden";

describe("mock topic classifier", () => {
  it("puts every sample headline, post and field report in its storyline's topic", () => {
    const wrong: string[] = [];
    for (const s of STORYLINES) {
      const texts = [...s.headlines.map((h) => `${h.title}. ${h.body}`), ...(s.posts ?? []), ...(s.field ?? [])];
      for (const t of texts) {
        const got = lexiconTopic(t).topic;
        if (got !== s.topic) wrong.push(`${s.key}: expected ${s.topic}, got ${got}: ${t}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("falls back to other", () => {
    expect(lexiconTopic("कल मौसम साफ रहेगा").topic).toBe("other");
  });

  it("has no keyword for caste or religion", () => {
    expect(Object.keys(LEXICON).filter(isForbiddenAttribute)).toEqual([]);
  });
});

describe("keyword matching", () => {
  it("does not match English keywords inside other words", () => {
    expect(lexiconTopic("Streetlight out on the main street").topic).toBe("womens_safety");
    expect(lexiconTopic("काठगोदाम में आज").topic).toBe("other");
  });

  it("still classifies sample stories when filler sentences are added", async () => {
    const { DETAILS_HI, DETAILS_EN } = await import("@/lib/ai/mock/storylines");
    for (const s of STORYLINES)
      for (const h of s.headlines)
        for (const d of h.lang === "hi" ? DETAILS_HI : DETAILS_EN)
          expect(lexiconTopic(`${h.title}. ${h.body} ${d}`).topic, `${s.key} + ${d}`).toBe(s.topic);
  });
});
