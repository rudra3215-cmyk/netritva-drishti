/**
 * Map text to a seat by place names (seat, town and district names in Hindi
 * and English). Pure function: the classify step loads the gazetteer rows.
 */
export type GazEntry = { name: string; seat_id: string | null; district_id: string | null; weight: number };
export type SeatMatch = { seat_id: string | null; district_id: string | null; strength: number; matched: string[] };

const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const DEVA = "\\u0900-\\u097F";

export function compileGazetteer(entries: GazEntry[]) {
  return entries
    .map((e) => {
      const name = e.name.replace(/[.\s]+$/, "").trim();
      if (name.length < 3) return null;
      const latin = /[A-Za-z]/.test(name);
      // Latin names match case-sensitively as whole words, so the seat "Salt" does not match "salt".
      const re = latin
        ? new RegExp(`(?<![A-Za-z])${escape(name)}\\.?(?![A-Za-z])`)
        : new RegExp(`(?<![${DEVA}])${escape(name)}(?![${DEVA}])`);
      return { ...e, name, re };
    })
    .filter((e): e is GazEntry & { re: RegExp } => e !== null)
    .sort((a, b) => b.name.length - a.name.length);
}
export type CompiledGazetteer = ReturnType<typeof compileGazetteer>;

export function matchSeat(text: string, gaz: CompiledGazetteer): SeatMatch {
  const seatScore = new Map<string, { w: number; n: number; district: string | null }>();
  let districtOnly: { id: string; w: number } | null = null;
  const matched: string[] = [];
  for (const e of gaz) {
    if (!e.re.test(text)) continue;
    matched.push(e.name);
    if (e.seat_id) {
      const cur = seatScore.get(e.seat_id) ?? { w: 0, n: 0, district: e.district_id };
      seatScore.set(e.seat_id, { w: Math.max(cur.w, e.weight), n: cur.n + 1, district: e.district_id ?? cur.district });
    } else if (e.district_id && (!districtOnly || e.weight > districtOnly.w)) {
      districtOnly = { id: e.district_id, w: e.weight };
    }
  }
  const best = [...seatScore.entries()].sort((a, b) => b[1].w - a[1].w || b[1].n - a[1].n)[0];
  if (best) return { seat_id: best[0], district_id: best[1].district, strength: best[1].w, matched };
  if (districtOnly) return { seat_id: null, district_id: districtOnly.id, strength: districtOnly.w, matched };
  return { seat_id: null, district_id: null, strength: 0, matched };
}
