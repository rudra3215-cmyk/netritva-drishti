import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { gazetteer, sources } from "@/db/schema";
import { compileGazetteer, matchSeat } from "../gazetteer";
import type { Ctx } from "../context";

const BATCH = 25;

/**
 * Map each new item to a seat by place names, then ask the AI for a topic from
 * the fixed taxonomy and tone toward the government. Only touches items not
 * yet classified, so running it twice changes nothing.
 */
export async function classify(ctx: Ctx) {
  const pending = await db
    .select()
    .from(sources)
    .where(and(eq(sources.campaign_id, ctx.campaignId), isNull(sources.classified_at), isNull(sources.duplicate_of)));
  if (!pending.length) {
    ctx.log("Nothing new to classify");
    return { classified: 0, matched_to_seat: 0, district_only: 0 };
  }
  const gaz = compileGazetteer(await db.select().from(gazetteer).where(eq(gazetteer.campaign_id, ctx.campaignId)));
  ctx.log(`Matching ${pending.length} items against ${gaz.length} place names`);

  let matched = 0;
  let districtOnly = 0;
  const placed = pending.map((s) => {
    if (s.seat_id) {
      matched++;
      return { s, seat_id: s.seat_id, district_id: s.district_id, strength: s.seat_match ?? 1 };
    }
    const m = matchSeat(`${s.title} ${s.raw_text}`, gaz);
    if (m.seat_id) matched++;
    else if (m.district_id) districtOnly++;
    return { s, seat_id: m.seat_id, district_id: m.district_id, strength: m.strength };
  });

  let done = 0;
  for (let i = 0; i < placed.length; i += BATCH) {
    const batch = placed.slice(i, i + BATCH);
    const out = await ctx.ai.classifyItems(
      batch.map(({ s }) => ({ id: s.id, title: s.title, text: s.raw_text, language: s.language, type: s.type })),
      null,
    );
    const byId = new Map(out.map((o) => [o.id, o]));
    const now = new Date();
    for (const p of batch) {
      const c = byId.get(p.s.id);
      await db
        .update(sources)
        .set({
          seat_id: p.seat_id,
          district_id: p.district_id,
          seat_match: p.strength,
          topic: c?.topic ?? "other",
          sentiment_party: c?.sentiment_party ?? 0,
          sentiment_govt: c?.sentiment_govt ?? 0,
          classified_at: now,
        })
        .where(eq(sources.id, p.s.id));
    }
    done += batch.length;
  }
  ctx.log(`${matched} items placed in a seat, ${districtOnly} only in a district, ${done - matched - districtOnly} statewide`);
  return { classified: done, matched_to_seat: matched, district_only: districtOnly };
}
