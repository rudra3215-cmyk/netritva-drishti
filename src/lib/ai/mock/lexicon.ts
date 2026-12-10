import type { Topic } from "@/lib/campaign";

/**
 * Keyword lexicon used by the MockProvider to pick a topic. Deterministic and
 * works on any text, not only the sample stories. No entry encodes caste or
 * religion (checked by tests/unit/mock-classify.test.ts).
 */
export const LEXICON: Record<Exclude<Topic, "other">, string[]> = {
  jobs_exams: ["परीक्षा", "भर्ती", "अभ्यर्थी", "पेपर लीक", "एग्जाम", "कोचिंग", "तैयारी", "exam", "recruitment", "aspirant", "coaching", "paper leak", "re-exam"],
  prices: ["के दाम", "दाम में", "दामों", "महंगाई", "महंगी", "रसोई", "थोक भाव", "price", "prices", "kitchen budget", "inflation"],
  farmers_crops: ["धान", "किसान", "गन्ना", "फसल", "क्रय केंद्र", "तौल", "paddy", "farmer", "cane", "crop", "procurement"],
  water: ["पानी", "जल संस्थान", "टैंकर", "पाइप", "water", "tanker", "pipe burst"],
  roads: ["सड़क", "मरम्मत", "गड्ढे", "खुदी सड़क", "टूटी सड़क", "road", "pothole", "resurfac"],
  electricity: ["बिजली", "ट्रांसफार्मर", "कटौती", "power cut", "outage", "transformer", "load-shedding", "power office"],
  health: ["डॉक्टर", "स्वास्थ्य", "अस्पताल", "मरीज़", "ओपीडी", "doctor", "health", "hospital", "patient", "opd"],
  schools: ["स्कूलों", "शिक्षक", "विद्यालय में पढ़ाई", "school fees", "teacher", "board exam", "date sheet"],
  law_order: ["अपराध", "चोरी", "पुलिस", "crime", "theft", "police"],
  womens_safety: ["महिलाओं", "छात्राओं", "स्ट्रीटलाइट", "खंभों की लाइट", "लाइट बंद", "women", "streetlight", "dark stretch"],
  migration: ["पलायन", "गांव खाली", "migration", "ghost village", "lose their young"],
  voter_roll: ["मतदाता", "सूची", "फॉर्म 6", "फॉर्म 8", "नाम में गलती", "शिविर", "voter", "electoral roll", "booth level officer"],
  local_works: ["पार्किंग", "नाली", "parking", "drainage", "ward office"],
  govt_schemes: ["योजना", "पेंशन", "राशन", "scheme", "pension", "ration"],
  environment_land: ["पेड़", "कटान", "जंगल", "save trees", "tree", "forest", "felling"],
  tourism_pilgrimage: ["पर्यटक", "पर्यटन", "यात्री", "tourist", "tourism", "holiday rush", "pilgrim", "hill station"],
};

const NEGATIVE = ["परेशान", "नाराज़", "शिकायत", "बदहाली", "मजबूर", "ठप", "निराशा", "complain", "worr", "delay", "stuck", "shortage", "without", "squeezed", "not repaired"];

const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/**
 * Keywords match at the start of a word: "tree" is not found in "street", and
 * "दाम" is not found in "काठगोदाम". (\\b does not work for Devanagari, so the
 * Hindi check looks for a space or punctuation before the word.)
 */
const cache = new Map<string, RegExp>();
function has(text: string, _lower: string, w: string): boolean {
  let re = cache.get(w);
  if (!re) {
    re = /[a-z]/i.test(w) ? new RegExp(`\\b${escape(w)}`, "i") : new RegExp(`(^|[\\s\u0964,.:;!?"'()\\-])${escape(w)}`);
    cache.set(w, re);
  }
  return re.test(text);
}

export function lexiconTopic(text: string): { topic: Topic; hits: number } {
  const lower = text.toLowerCase();
  let best: Topic = "other";
  let bestHits = 0;
  for (const [topic, words] of Object.entries(LEXICON) as [Topic, string[]][]) {
    const hits = words.reduce((n, w) => n + (has(text, lower, w) ? 1 : 0), 0);
    if (hits > bestHits) {
      best = topic;
      bestHits = hits;
    }
  }
  return { topic: best, hits: bestHits };
}

/** Rough tone toward the government, -1..1. The mock never guesses tone toward the party. */
export function lexiconSentiment(text: string): number {
  const lower = text.toLowerCase();
  const neg = NEGATIVE.filter((w) => has(text, lower, w)).length;
  return Math.max(-1, -0.15 * neg);
}
