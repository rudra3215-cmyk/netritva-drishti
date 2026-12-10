import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { calendarEvents, forecasts, issueSources, issues, sources } from "@/db/schema";
import type { Topic } from "@/lib/campaign";
import { aiMeta } from "@/lib/ai";
import { addDays, daysBetween } from "@/lib/dates";
import type { Ctx } from "../context";

/** Issues likely to matter in 3 to 5 days: scheduled events plus rising issues. */
export async function forecast(ctx: Ctx) {
  const events = await db
    .select()
    .from(calendarEvents)
    .where(
      and(
        eq(calendarEvents.campaign_id, ctx.campaignId),
        gte(calendarEvents.starts_on, addDays(ctx.runDate, 3)),
        lte(calendarEvents.starts_on, addDays(ctx.runDate, 5)),
      ),
    );
  const eventInputs = [];
  for (const e of events) {
    // Link recent items on the same topic (and seat) as evidence.
    const related = await db
      .select({ id: sources.id })
      .from(sources)
      .where(and(eq(sources.campaign_id, ctx.campaignId), eq(sources.topic, e.topic), e.seat_id ? eq(sources.seat_id, e.seat_id) : undefined))
      .orderBy(desc(sources.published_at))
      .limit(3);
    eventInputs.push({
      id: e.id,
      seat_id: e.seat_id,
      title: e.title,
      topic: e.topic as Topic,
      days_ahead: daysBetween(ctx.runDate, e.starts_on),
      note: e.note,
      source_ids: related.map((r) => r.id),
    });
  }
  const risingIssues = await db
    .select()
    .from(issues)
    .where(and(eq(issues.campaign_id, ctx.campaignId), eq(issues.run_date, ctx.runDate), eq(issues.trend, "rising")));
  const rising = [];
  for (const i of risingIssues.filter((x) => x.seat_id)) {
    const links = await db.select().from(issueSources).where(eq(issueSources.issue_id, i.id)).limit(3);
    rising.push({ issue_id: i.id, seat_id: i.seat_id, title: i.title, topic: i.topic as Topic, score: i.score, source_ids: links.map((l) => l.source_id) });
  }
  const input = { today: ctx.runDate, events: eventInputs, rising };
  const items = await ctx.ai.forecast(input);
  const meta = aiMeta(ctx.ai, input, "forecast");
  await db.transaction(async (tx) => {
    await tx.delete(forecasts).where(and(eq(forecasts.campaign_id, ctx.campaignId), eq(forecasts.run_date, ctx.runDate)));
    if (items.length)
      await tx.insert(forecasts).values(
        items.map((f) => ({ campaign_id: ctx.campaignId, ...f, run_date: ctx.runDate, ai_meta: meta })),
      );
  });
  ctx.log(`${events.length} scheduled events in the 3 to 5 day window, ${rising.length} rising seat issues; ${items.length} forecasts`);
  return { events: events.length, forecasts: items.length };
}
