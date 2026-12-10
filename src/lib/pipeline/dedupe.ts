/**
 * Near-duplicate detection by character trigram Jaccard similarity.
 * Cheap and good enough for a few hundred items a night; production can
 * switch to MinHash with the same interface.
 */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[।॥.,:;!?"'()\-–—|/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function trigrams(text: string): Set<string> {
  const t = ` ${normalise(text)} `;
  const out = new Set<string>();
  const chars = [...t];
  for (let i = 0; i + 2 < chars.length; i++) out.add(chars[i]! + chars[i + 1]! + chars[i + 2]!);
  return out;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 1;
  let inter = 0;
  const [small, large] = a.size < b.size ? [a, b] : [b, a];
  for (const g of small) if (large.has(g)) inter++;
  return inter / (a.size + b.size - inter);
}

export const DUPLICATE_THRESHOLD = 0.9;

/**
 * Given items in time order, return a map of duplicate id -> original id.
 * `existing` are items already stored (checked first, never marked).
 */
export function findDuplicates(
  incoming: { id: string; text: string; url?: string | null }[],
  existing: { id: string; text: string; url?: string | null }[] = [],
  threshold = DUPLICATE_THRESHOLD,
): Map<string, string> {
  const pool: { id: string; grams: Set<string>; url?: string | null }[] = existing.map((e) => ({ id: e.id, grams: trigrams(e.text), url: e.url }));
  const dupes = new Map<string, string>();
  for (const item of incoming) {
    const grams = trigrams(item.text);
    const hit = pool.find((p) => (item.url && p.url === item.url) || jaccard(grams, p.grams) >= threshold);
    if (hit) dupes.set(item.id, dupes.get(hit.id) ?? hit.id);
    else pool.push({ id: item.id, grams, url: item.url });
  }
  return dupes;
}
