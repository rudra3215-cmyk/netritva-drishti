import { describe, expect, it } from "vitest";
import { compileGazetteer, matchSeat } from "@/lib/pipeline/gazetteer";
import { findDuplicates, jaccard, trigrams } from "@/lib/pipeline/dedupe";

const gaz = compileGazetteer([
  { name: "Gorakhpur Urban", seat_id: "s322", district_id: "dG", weight: 1 },
  { name: "गोरखपुर शहर", seat_id: "s322", district_id: "dG", weight: 1 },
  { name: "Golghar", seat_id: "s322", district_id: "dG", weight: 0.8 },
  { name: "गोलघर", seat_id: "s322", district_id: "dG", weight: 0.8 },
  { name: "Gorakhpur", seat_id: null, district_id: "dG", weight: 0.4 },
  { name: "Varanasi Cantt.", seat_id: "s390", district_id: "dV", weight: 1 },
  { name: "Salt", seat_id: "s49", district_id: "dA", weight: 1 },
]);

describe("seat matching from text", () => {
  it("matches a seat by its English or Hindi name", () => {
    expect(matchSeat("Water shortage in Gorakhpur Urban colonies", gaz).seat_id).toBe("s322");
    expect(matchSeat("गोरखपुर शहर से सटे केंद्रों पर कतार", gaz).seat_id).toBe("s322");
  });

  it("matches a town inside a seat, with lower strength", () => {
    const m = matchSeat("गोलघर में स्ट्रीटलाइट बंद", gaz);
    expect(m.seat_id).toBe("s322");
    expect(m.strength).toBe(0.8);
  });

  it("falls back to the district when no seat is named", () => {
    const m = matchSeat("Gorakhpur paddy farmers report delays", gaz);
    expect(m.seat_id).toBeNull();
    expect(m.district_id).toBe("dG");
  });

  it("handles a seat name with a trailing dot", () => {
    expect(matchSeat("Varanasi Cantt health centre runs without doctor", gaz).seat_id).toBe("s390");
  });

  it("does not match a seat name that is also a common lowercase word", () => {
    expect(matchSeat("Prices of salt and sugar steady", gaz).seat_id).toBeNull();
    expect(matchSeat("Road repairs in Salt block", gaz).seat_id).toBe("s49");
  });

  it("returns nothing for text with no place", () => {
    expect(matchSeat("अभ्यर्थियों ने नई तारीख मांगी", gaz)).toMatchObject({ seat_id: null, district_id: null, strength: 0 });
  });
});

describe("dedupe", () => {
  it("scores identical text as 1 and different text low", () => {
    expect(jaccard(trigrams("धान केंद्र पर तौल नहीं"), trigrams("धान केंद्र पर तौल नहीं"))).toBe(1);
    expect(jaccard(trigrams("धान केंद्र पर तौल नहीं"), trigrams("सड़क पर जाम"))).toBeLessThan(0.3);
  });

  it("marks reposts and copies as duplicates of the first item", () => {
    const d = findDuplicates([
      { id: "a", text: "गोरखपुर: धान क्रय केंद्र पर तीन दिन से ट्रॉली खड़ी, तौल नहीं। किसानों का कहना है।", url: "u1" },
      { id: "b", text: "गोरखपुर : धान क्रय केंद्र पर तीन दिन से ट्रॉली खड़ी, तौल नहीं! किसानों का कहना है", url: "u2" },
      { id: "c", text: "Something else entirely about roads", url: "u3" },
      { id: "d", text: "different text", url: "u1" },
    ]);
    expect(d.get("b")).toBe("a");
    expect(d.get("d")).toBe("a");
    expect(d.has("c")).toBe(false);
    expect(d.has("a")).toBe(false);
  });

  it("keeps same-headline stories with different bodies from different outlets", () => {
    const head = "सिगरा: स्वास्थ्य केंद्र पर डॉक्टर नहीं, मरीज़ लौटाए जा रहे। ";
    const d = findDuplicates([
      { id: "x", text: `${head}सिगरा। ओपीडी में फार्मासिस्ट ही दवा दे रहे हैं। स्थानीय लोगों ने शिकायत दर्ज कराई है।` },
      { id: "y", text: `${head}नदेसर। ओपीडी में फार्मासिस्ट ही दवा दे रहे हैं। मामले पर प्रशासन की प्रतिक्रिया का इंतज़ार है।` },
    ]);
    expect(d.size).toBe(0);
  });
});
