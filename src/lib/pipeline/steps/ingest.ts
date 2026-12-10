import { readFileSync, existsSync } from "fs";
import path from "path";
import { and, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { fieldReports, newsFeeds, sources } from "@/db/schema";
import { addDays, istAt } from "@/lib/dates";
import { findDuplicates } from "../dedupe";
import type { Ctx } from "../context";

/** One raw item as it arrives, before classification. */
export type RawItem = {
  type: "news" | "public_post" | "field_report";
  url: string;
  outlet: string;
  title: string;
  text: string;
  language: string;
  published_at: Date;
  seat_id?: string | null; // only field reports know their seat
  is_sample: boolean;
};

/** Sample feed file item: dates are relative, so the file works on any day. */
export type FeedFileItem = Omit<RawItem, "published_at" | "url" | "seat_id"> & {
  key: string; // stable id within the file
  time: string; // HH:MM IST on the night before the run date
  seat_number?: number;
};

export function feedFilePath(campaignId: string) {
  return path.resolve(process.cwd(), "seed/sources", `${campaignId}-tonight.json`);
}

/**
 * Store items, skip ones we already have (same URL), and mark near-copies of
 * anything seen in the last 48 hours as duplicates. Used by the nightly ingest
 * and by the seed when it backfills history.
 */
export async function ingestItems(campaignId: string, items: RawItem[]) {
  if (!items.length) return { received: 0, inserted: 0, duplicates: 0 };
  const inserted: { id: string; text: string; url: string | null; published_at: Date }[] = [];
  for (let i = 0; i < items.length; i += 500) {
    const rows = await db
      .insert(sources)
      .values(
        items.slice(i, i + 500).map((it) => ({
          campaign_id: campaignId,
          type: it.type,
          url: it.url,
          outlet: it.outlet,
          title: it.title,
          language: it.language,
          published_at: it.published_at,
          seat_id: it.seat_id ?? null,
          seat_match: it.seat_id ? 1 : null,
          raw_text: it.text,
          is_sample: it.is_sample,
        })),
      )
      .onConflictDoNothing({ target: [sources.campaign_id, sources.url] })
      .returning({ id: sources.id, text: sources.raw_text, url: sources.url, published_at: sources.published_at });
    inserted.push(...rows);
  }
  if (!inserted.length) return { received: items.length, inserted: 0, duplicates: 0 };
  inserted.sort((a, b) => +a.published_at - +b.published_at);
  const earliest = inserted[0]!.published_at;
  const existing = await db
    .select({ id: sources.id, text: sources.raw_text, url: sources.url })
    .from(sources)
    .where(
      and(
        eq(sources.campaign_id, campaignId),
        isNull(sources.duplicate_of),
        gte(sources.published_at, new Date(earliest.getTime() - 48 * 3600_000)),
        sql`${sources.id} not in (${sql.join(inserted.map((r) => sql`${r.id}`), sql`, `)})`,
      ),
    );
  const dupes = findDuplicates(inserted, existing);
  for (const [dup, orig] of dupes) await db.update(sources).set({ duplicate_of: orig }).where(eq(sources.id, dup));
  return { received: items.length, inserted: inserted.length, duplicates: dupes.size };
}

/** Field reports filed through the app (or seeded) that are not yet sources. */
export async function ingestFieldReports(campaignId: string) {
  const pending = await db.select().from(fieldReports).where(and(eq(fieldReports.campaign_id, campaignId), isNull(fieldReports.source_id)));
  if (!pending.length) return { linked: 0 };
  await ingestItems(
    campaignId,
    pending.map((r) => ({
      type: "field_report" as const,
      url: `drishti://field-report/${r.id}`,
      outlet: "Field team",
      title: r.text.slice(0, 140),
      text: r.text,
      language: "hi",
      published_at: r.created_at,
      seat_id: r.seat_id,
      is_sample: r.is_sample,
    })),
  );
  const linked = await db
    .select({ id: sources.id, url: sources.url })
    .from(sources)
    .where(inArray(sources.url, pending.map((r) => `drishti://field-report/${r.id}`)));
  for (const l of linked) await db.update(fieldReports).set({ source_id: l.id }).where(eq(fieldReports.id, l.url!.split("/").pop()!));
  return { linked: linked.length };
}

/** Very small RSS reader for production feeds. Demo mode never calls it. */
async function fetchRss(url: string): Promise<{ title: string; link: string; description: string; pubDate: string }[]> {
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { "user-agent": "drishti-ingest/0.1" } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const xml = await res.text();
  const tag = (s: string, t: string) =>
    (s.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "").trim();
  return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].map((m) => ({
    title: tag(m[0], "title"),
    link: tag(m[0], "link"),
    description: tag(m[0], "description"),
    pubDate: tag(m[0], "pubDate"),
  }));
}

export async function ingest(ctx: Ctx) {
  const night = addDays(ctx.runDate, -1);
  const items: RawItem[] = [];

  if (process.env.DEMO_MODE === "true") {
    const file = feedFilePath(ctx.campaignId);
    if (!existsSync(file)) throw new Error(`Sample feed not found: ${file}. Run pnpm db:seed.`);
    const feed = JSON.parse(readFileSync(file, "utf8")) as FeedFileItem[];
    const seatNumbers = [...new Set(feed.map((f) => f.seat_number).filter((n): n is number => !!n))];
    const seatRows = seatNumbers.length
      ? await db.query.seats.findMany({ where: (s, { and, eq, inArray }) => and(eq(s.campaign_id, ctx.campaignId), inArray(s.number, seatNumbers)) })
      : [];
    for (const f of feed) {
      const [hh, mm] = f.time.split(":").map(Number) as [number, number];
      items.push({
        type: f.type,
        url: `https://sample.drishti.local/feed/${ctx.campaignId}/${night}/${f.key}`,
        outlet: f.outlet,
        title: f.title,
        text: f.text,
        language: f.language,
        published_at: istAt(night, hh, mm),
        seat_id: f.seat_number ? seatRows.find((s) => s.number === f.seat_number)?.id ?? null : null,
        is_sample: true,
      });
    }
    ctx.log(`Loaded ${feed.length} sample items for the night of ${night} (demo mode, no internet used)`);
  } else {
    const feeds = await db.select().from(newsFeeds).where(and(eq(newsFeeds.campaign_id, ctx.campaignId), eq(newsFeeds.enabled, true)));
    for (const f of feeds) {
      try {
        const list = await fetchRss(f.url);
        for (const it of list) {
          const when = it.pubDate ? new Date(it.pubDate) : new Date();
          if (Number.isNaN(+when) || when < new Date(Date.now() - 36 * 3600_000)) continue;
          items.push({ type: "news", url: it.link, outlet: f.name, title: it.title, text: `${it.title}. ${it.description}`, language: f.language, published_at: when, is_sample: false });
        }
        ctx.log(`${f.name}: ${list.length} items`);
      } catch (e) {
        ctx.log(`${f.name}: skipped (${e instanceof Error ? e.message : e})`);
      }
    }
  }

  const res = await ingestItems(ctx.campaignId, items);
  const fr = await ingestFieldReports(ctx.campaignId);
  ctx.log(`Stored ${res.inserted} new items, ${res.duplicates} marked as duplicates, ${res.received - res.inserted} already seen`);
  return { ...res, field_reports: fr.linked };
}
