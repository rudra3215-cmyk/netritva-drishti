/**
 * Builds the demo database for one campaign. Deterministic: the same date
 * gives the same demo. Real data: seat list, districts, electors. Everything
 * else is SAMPLE and stored with is_sample = true.
 */
import { readFileSync, writeFileSync } from "fs";
import { and, eq, sql } from "drizzle-orm";
import path from "path";
import type { PgTable } from "drizzle-orm/pg-core";
import { db } from "../../src/db";
import * as t from "../../src/db/schema";
import { getCampaignConfig, type CampaignConfig, type Topic } from "../../src/lib/campaign";
import { rng, hashString } from "../../src/lib/random";
import { addDays, istAt } from "../../src/lib/dates";
import { DETAILS_EN, DETAILS_HI, OUTLETS_EN, OUTLETS_HI, STORYLINES, curveValue } from "../../src/lib/ai/mock/storylines";
import { lexiconTopic } from "../../src/lib/ai/mock/lexicon";
import { feedFilePath, ingestFieldReports, ingestItems, type FeedFileItem, type RawItem } from "../../src/lib/pipeline/steps/ingest";
import { runInline } from "../../src/lib/pipeline/run";
import { sendBrief } from "../../src/lib/briefs/service";
import { earliestPlayDate, playProblem } from "../../src/lib/rules/mcmc";
import { SLOT_SHARE } from "../../src/lib/rules/turnout";
import { TOPIC_LABELS, type Topic as TopicKey } from "../../src/lib/campaign";
import type { Rng } from "../../src/lib/random";

const ROOT = path.resolve(import.meta.dirname, "../../seed");
const readJson = <T,>(p: string): T => JSON.parse(readFileSync(path.join(ROOT, p), "utf8")) as T;

type SeatRow = { number: number; name: string; reserved_type: "GEN" | "SC" | "ST"; district: string; electors: number };
type DemoSeat = {
  number: number;
  name_hi: string;
  town: string;
  lat: number;
  lng: number;
  booths: number;
  places: string[];
};

const NIGHTS = 30;
const OPPONENTS = ["Party A", "Party B", "Party C"];
const chunk = <T,>(arr: T[], n = 500) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

async function insertMany<T extends PgTable>(table: T, rows: T["$inferInsert"][]) {
  for (const c of chunk(rows)) if (c.length) await db.insert(table).values(c as never);
}

export async function seedCampaign(campaignId: string, today: string) {
  const c = getCampaignConfig(campaignId);
  const r = rng(hashString(`${campaignId}:${today}`));
  const seatsJson = readJson<SeatRow[]>(`seats/${campaignId}.json`);
  const regionsJson = readJson<Record<string, { kind: string; groups: Record<string, string[]> }>>("geo/regions.json")[campaignId]!;
  const demoSeats = readJson<Record<string, DemoSeat[]>>("demo-seats.json")[campaignId] ?? [];
  const demoByNumber = new Map(demoSeats.map((d) => [d.number, d]));

  // ---------- regions and districts ----------
  const regionRows = await db
    .insert(t.regions)
    .values(Object.keys(regionsJson.groups).map((name) => ({ campaign_id: c.id, name, kind: regionsJson.kind })))
    .returning();
  const regionOf = new Map<string, string>();
  for (const [rname, ds] of Object.entries(regionsJson.groups)) for (const d of ds) regionOf.set(d, regionRows.find((x) => x.name === rname)!.id);
  const districtNames = [...new Set(seatsJson.map((s) => s.district))];
  const missing = districtNames.filter((d) => !regionOf.has(d));
  if (missing.length) throw new Error(`No region for districts: ${missing.join(", ")}`);
  const districtRows = await db
    .insert(t.districts)
    .values(districtNames.map((name) => ({ campaign_id: c.id, name, region_id: regionOf.get(name)! })))
    .returning();
  const districtId = new Map(districtRows.map((d) => [d.name, d.id]));

  // ---------- 2022 margins (SAMPLE) and waves ----------
  const seedNums = new Set(c.seed_seat_numbers);
  const pool = seatsJson.map((s) => s.number).filter((n) => !seedNums.has(n));
  const shuffled = [...pool].sort(() => r.next() - 0.5);
  const isUp = c.id.startsWith("up");
  const nCloseLosses = isUp ? 25 : 12;
  const nNarrowWins = isUp ? 10 : 6;
  const nOther = isUp ? 12 : 4;
  const margin = new Map<number, number>();
  shuffled.slice(0, nCloseLosses).forEach((n) => margin.set(n, -r.int(300, 4950)));
  shuffled.slice(nCloseLosses, nCloseLosses + nNarrowWins).forEach((n) => margin.set(n, r.int(200, 2450)));
  shuffled.slice(nCloseLosses + nNarrowWins, nCloseLosses + nNarrowWins + nOther).forEach((n) => margin.set(n, (r.chance(0.5) ? 1 : -1) * r.int(6000, 25000)));
  for (const n of seedNums) margin.set(n, -r.int(1200, 4800)); // seed seats are close fights

  const waveCfg = (id: number) => c.waves.find((w) => w.id === id)!;
  const swingCount = waveCfg(2).count ?? 0;
  const wave = new Map<number, number>();
  for (const n of seedNums) wave.set(n, 0);
  for (const [n, m] of margin) if (!wave.has(n) && m < 0 && m > -5000) wave.set(n, 1);
  const swingCandidates = [...margin.entries()].filter(([n]) => !wave.has(n)).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1])).map(([n]) => n);
  for (const n of [...swingCandidates, ...shuffled.filter((n) => !margin.has(n))]) {
    if ([...wave.values()].filter((w) => w === 2).length >= swingCount) break;
    if (!wave.has(n)) wave.set(n, 2);
  }
  for (const s of seatsJson) if (!wave.has(s.number)) wave.set(s.number, 3);

  // Waves 0 and 1 are live in the demo (sample timeline).
  const seatRows = await db
    .insert(t.seats)
    .values(
      seatsJson.map((s) => {
        const d = demoByNumber.get(s.number);
        const w = wave.get(s.number)!;
        return {
          campaign_id: c.id,
          district_id: districtId.get(s.district)!,
          number: s.number,
          name: s.name,
          name_hi: d?.name_hi ?? null,
          reserved_type: s.reserved_type,
          wave: w,
          status: w <= 1 ? ("live" as const) : ("planned" as const),
          live_date: w <= 1 ? addDays(today, w === 0 ? -18 : -2) : null,
          electors: s.electors,
          centroid_lat: d?.lat ?? null,
          centroid_lng: d?.lng ?? null,
          is_sample: false,
        };
      }),
    )
    .returning();
  const seatByNumber = new Map(seatRows.map((s) => [s.number, s]));

  await insertMany(
    t.results,
    [...margin.entries()].map(([n, m]) => {
      const s = seatByNumber.get(n)!;
      const turnout = Math.round((55 + r.next() * 12) * 10) / 10;
      const polled = Math.round((s.electors ?? 300000) * (turnout / 100));
      const top = Math.round(polled * (0.38 + r.next() * 0.08));
      const opp = r.pick(OPPONENTS);
      return {
        seat_id: s.id,
        year: 2022,
        winner_label: m > 0 ? c.party_label : opp,
        runner_up_label: m > 0 ? opp : c.party_label,
        client_votes: m > 0 ? top : top - Math.abs(m),
        winner_votes: top,
        margin: m,
        turnout_pct: turnout,
        source_note: "Sample figure for the demo, not the official result",
        is_sample: true,
      };
    }),
  );

  // ---------- booths for demo seats (SAMPLE names, approximate points) ----------
  const boothsBySeat = new Map<string, (typeof t.booths.$inferSelect)[]>();
  for (const d of demoSeats) {
    const s = seatByNumber.get(d.number);
    if (!s) continue;
    const per = Math.round((s.electors ?? 300000) / d.booths);
    const rows = Array.from({ length: d.booths }, (_, i) => ({
      seat_id: s.id,
      number: i + 1,
      name: `${r.pick(["Primary School", "Junior High School", "Inter College", "Panchayat Bhawan", "Community Hall", "Anganwadi Kendra"])}, ${r.pick(d.places.filter((p) => /^[A-Za-z]/.test(p)))} ward ${r.int(1, 40)} (room ${r.int(1, 4)})`,
      lat: d.lat + r.normal() * 0.018,
      lng: d.lng + r.normal() * 0.022,
      electors: Math.max(400, Math.round(per * (0.7 + r.next() * 0.6))),
      is_sample: true,
    }));
    const inserted = await db.insert(t.booths).values(rows).returning();
    boothsBySeat.set(s.id, inserted);
    const seatMargin = margin.get(d.number) ?? 0;
    await insertMany(
      t.results,
      inserted.map((b) => {
        const m = Math.round(seatMargin / d.booths + r.normal() * 90);
        const votes = Math.round((b.electors ?? 900) * 0.6);
        return {
          seat_id: s.id,
          booth_id: b.id,
          year: 2022,
          winner_label: m > 0 ? c.party_label : "Party A",
          runner_up_label: m > 0 ? "Party A" : c.party_label,
          client_votes: Math.round(votes * 0.4) + Math.min(0, m),
          winner_votes: Math.round(votes * 0.4) + Math.abs(m),
          margin: m,
          turnout_pct: Math.round((52 + r.next() * 18) * 10) / 10,
          source_note: "Sample booth figure",
          is_sample: true,
        };
      }),
    );
  }

  // ---------- gazetteer ----------
  await insertMany(t.gazetteer, [
    ...seatRows.map((s) => ({ campaign_id: c.id, seat_id: s.id, district_id: s.district_id, name: s.name, kind: "seat", weight: 1 })),
    ...districtRows.map((d) => ({ campaign_id: c.id, district_id: d.id, name: d.name, kind: "district", weight: 0.4 })),
    ...demoSeats.flatMap((d) => {
      const s = seatByNumber.get(d.number)!;
      return d.places.map((p) => ({ campaign_id: c.id, seat_id: s.id, district_id: s.district_id, name: p, kind: "town", weight: 0.8 }));
    }),
  ]);

  // ---------- sources (SAMPLE): 30 nights of raw items ----------
  // The story text is the same every day (random seed is the campaign only);
  // only the dates move with the seed day.
  const tr = rng(hashString(`${campaignId}:stories`));
  const stories = STORYLINES.filter((s) => s.campaign === c.id);
  type Gen = { night: number; time: string; key: string; type: "news" | "public_post"; outlet: string; title: string; text: string; language: string };
  const generated: Gen[] = [];
  const fieldGen: { night: number; time: string; seat: number; text: string }[] = [];
  for (const st of stories) {
    const demo = st.seat ? demoByNumber.get(st.seat) : undefined;
    const placesHi = demo?.places.filter((p) => !/[A-Za-z]/.test(p)) ?? [];
    const placesEn = demo?.places.filter((p) => /[A-Za-z]/.test(p)) ?? [];
    for (let n = 0; n < NIGHTS; n++) {
      const count = Math.max(0, Math.round(curveValue(st.curve, n, st.peak) + tr.normal() * 0.6));
      for (let i = 0; i < count; i++) {
        const asPost = !!st.posts && tr.chance(0.18);
        const h = tr.pick(st.headlines);
        const lang = asPost ? "hi" : h.lang;
        const outlet = asPost ? "Public post" : lang === "hi" ? tr.pick(OUTLETS_HI) : tr.pick(OUTLETS_EN);
        // Newspaper-style dateline with a place in the seat, so seat matching works on real text.
        const place = lang === "hi" ? (placesHi.length ? tr.pick(placesHi) : "") : placesEn.length ? tr.pick(placesEn) : "";
        const title = asPost ? tr.pick(st.posts!) : h.title;
        const text = asPost
          ? `${title}${place ? ` #${place.replace(/\s+/g, "")}` : ""}`
          : `${place ? `${place}${lang === "hi" ? "।" : ":"} ` : ""}${h.body} ${tr.pick(lang === "hi" ? DETAILS_HI : DETAILS_EN)}`;
        const time = `${String(tr.int(7, 22)).padStart(2, "0")}:${String(tr.int(0, 59)).padStart(2, "0")}`;
        generated.push({ night: n, time, key: `${st.key}-${n}-${i}`, type: asPost ? "public_post" : "news", outlet, title, text, language: lang });
        // About 1 in 25 stories is picked up word for word by a second outlet: dedupe should catch it.
        if (!asPost && tr.chance(0.04)) {
          generated.push({ night: n, time, key: `${st.key}-${n}-${i}-copy`, type: "news", outlet: tr.pick(lang === "hi" ? OUTLETS_HI : OUTLETS_EN), title, text, language: lang });
        }
      }
      if (st.field && st.seat && n >= NIGHTS - 7 && tr.chance(0.5)) {
        fieldGen.push({ night: n, time: `${String(tr.int(9, 19)).padStart(2, "0")}:00`, seat: st.seat, text: tr.pick(st.field) });
      }
    }
  }
  const toRaw = (g: Gen): RawItem => {
    const date = addDays(today, g.night - NIGHTS);
    const [hh, mm] = g.time.split(":").map(Number) as [number, number];
    return { type: g.type, url: `https://sample.drishti.local/feed/${c.id}/${date}/${g.key}`, outlet: g.outlet, title: g.title, text: g.text, language: g.language, published_at: istAt(date, hh, mm), is_sample: true };
  };
  const history = generated.filter((g) => g.night < NIGHTS - 1);
  const tonight = generated.filter((g) => g.night === NIGHTS - 1);
  const ingested = await ingestItems(c.id, history.map(toRaw));

  // Field reports, filed against a booth. History now; last night's wait for tonight's run.
  const fieldUser = (await db.query.users.findFirst({ where: (u, { eq }) => eq(u.role, "field") }))!;
  const fieldRow = (f: (typeof fieldGen)[number]) => {
    const seat = seatByNumber.get(f.seat)!;
    const bs = boothsBySeat.get(seat.id) ?? [];
    const [hh, mm] = f.time.split(":").map(Number) as [number, number];
    return {
      campaign_id: c.id,
      seat_id: seat.id,
      booth_id: bs.length ? bs[Math.floor(tr.next() * bs.length)]!.id : null,
      reporter_id: fieldUser.id,
      text: f.text,
      tags: [lexiconTopic(f.text).topic],
      is_sample: true,
      created_at: istAt(addDays(today, f.night - NIGHTS), hh, mm),
    };
  };
  const fieldHistory = fieldGen.filter((f) => f.night < NIGHTS - 1);
  if (fieldHistory.length) await db.insert(t.fieldReports).values(fieldHistory.map(fieldRow));
  await ingestFieldReports(c.id);

  // ---------- calendar events (SAMPLE) ----------
  const ev = (seat: number | null, topic: Topic, days: number, title: string, note: string) => ({
    campaign_id: c.id,
    seat_id: seat ? seatByNumber.get(seat)!.id : null,
    title,
    topic,
    starts_on: addDays(today, days),
    note,
    is_sample: true,
  });
  const events = isUp
    ? [
        ev(174, "voter_roll", 3, "Voter roll correction camp at all booths", "Form 6, 7 and 8 at polling stations, Saturday and Sunday"),
        ev(322, "farmers_crops", 4, "Paddy procurement window narrows", "Centres expected to reduce hours after the main arrival period"),
        ev(null, "jobs_exams", 5, "Expected notice on recruitment re-exam", "Aspirant groups have announced a signature drive on this day"),
        ev(null, "schools", 5, "Board exam date sheet expected", "Students and parents will look for exam centre news"),
        ev(390, "health", 12, "Pulse polio round", "Outside the 3 to 5 day window"),
      ]
    : [
        ev(20, "water", 3, "Planned water main maintenance shutdown", "Supply to Rajpur Road colonies to be cut for one day"),
        ev(59, "tourism_pilgrimage", 4, "School winter holidays begin", "Tourist traffic to the hills expected to peak"),
        ev(31, "farmers_crops", 5, "Cane growers' meeting on dues", "Farmers' groups meeting near Roorkee"),
        ev(null, "jobs_exams", 4, "Aspirants' signature drive on exam calendar", "Coaching hubs in Dehradun and Haldwani"),
      ];
  await db.insert(t.calendarEvents).values(events);

  // ---------- readers: who gets which seat brief (demo users) ----------
  const demoIds = demoSeats.map((d) => seatByNumber.get(d.number)!.id);
  await db.update(t.users).set({ seat_ids: sql`${t.users.seat_ids} || ${sql.raw(`ARRAY[${demoIds.slice(0, 1).map((x) => `'${x}'`).join(",")}]::uuid[]`)}` }).where(eq(t.users.role, "seat_lead"));
  await db.update(t.users).set({ seat_ids: sql`${t.users.seat_ids} || ${sql.raw(`ARRAY[${demoIds.map((x) => `'${x}'`).join(",")}]::uuid[]`)}` }).where(eq(t.users.role, "cluster_lead"));
  await db.update(t.users).set({ seat_ids: sql`${t.users.seat_ids} || ${sql.raw(`ARRAY[${demoIds.map((x) => `'${x}'`).join(",")}]::uuid[]`)}` }).where(eq(t.users.role, "field"));

  // ---------- yesterday's cycle, through the real pipeline steps ----------
  const yesterday = addDays(today, -1);
  const backfill = await runInline(c.id, yesterday, ["classify", "cluster_rank", "forecast", "draft"]);
  // Yesterday's briefs went out (sample history for the scorecard), through the same
  // approve-and-send code as the app. Lines with no source were deleted by the analyst
  // first, so even sample history keeps rule 3.
  const pointPerson = (await db.query.users.findFirst({ where: (u, { eq }) => eq(u.role, "point_person") }))!;
  const analyst = (await db.query.users.findFirst({ where: (u, { eq }) => eq(u.role, "analyst") }))!;
  const yBriefs = await db.select().from(t.briefs).where(and(eq(t.briefs.campaign_id, c.id), eq(t.briefs.brief_date, yesterday)));
  for (const b of yBriefs) {
    await db.delete(t.briefLines).where(and(eq(t.briefLines.brief_id, b.id), sql`cardinality(${t.briefLines.source_ids}) = 0`));
    const left = await db.select({ id: t.briefLines.id }).from(t.briefLines).where(eq(t.briefLines.brief_id, b.id));
    if (!left.length) {
      await db.delete(t.briefs).where(eq(t.briefs.id, b.id));
      continue;
    }
    await db.update(t.briefLines).set({ checked_by: analyst.id, checked_at: istAt(yesterday, 3, 40) }).where(eq(t.briefLines.brief_id, b.id));
    await db.update(t.briefs).set({ status: "approved", approved_by: pointPerson.id, approved_at: istAt(yesterday, 6, 20) }).where(eq(t.briefs.id, b.id));
    await db.insert(t.approvalsLog).values([
      { campaign_id: c.id, object_type: "brief", object_id: b.id, action: "submit", user_id: analyst.id, note: "Sample history", at: istAt(yesterday, 4, 10) },
      { campaign_id: c.id, object_type: "brief", object_id: b.id, action: "approve", user_id: pointPerson.id, note: "Sample history", at: istAt(yesterday, 6, 20) },
    ]);
    await sendBrief(null, b.id, istAt(yesterday, 7, 0));
  }

  // ---------- tonight's feed file and field reports, for the live run ----------
  const feed: FeedFileItem[] = tonight.map((g) => ({ key: g.key, time: g.time, type: g.type, outlet: g.outlet, title: g.title, text: g.text, language: g.language, is_sample: true }));
  writeFileSync(feedFilePath(c.id), `${JSON.stringify(feed, null, 1)}\n`);
  // The only feed in demo mode. Real RSS feeds are added here by an admin; demo mode never fetches them.
  await db.insert(t.newsFeeds).values({ campaign_id: c.id, name: "Sample feed file (demo mode)", url: `file://seed/sources/${c.id}-tonight.json`, language: "hi", enabled: true });
  const fieldTonight = fieldGen.filter((f) => f.night === NIGHTS - 1);
  if (fieldTonight.length) await db.insert(t.fieldReports).values(fieldTonight.map(fieldRow));

  // ---------- roll changes (aggregates only, SAMPLE) ----------
  const roll: (typeof t.rollChanges.$inferInsert)[] = [];
  for (const [seatId, bs] of boothsBySeat) {
    for (const b of bs) {
      for (const [ps, pe] of [
        [addDays(today, -60), addDays(today, -31)],
        [addDays(today, -30), addDays(today, -1)],
      ] as const) {
        const hot = r.chance(0.06);
        roll.push({ seat_id: seatId, booth_id: b.id, form_type: "6", additions: r.int(0, hot ? 60 : 12), deletions: 0, period_start: ps, period_end: pe, is_sample: true });
        roll.push({ seat_id: seatId, booth_id: b.id, form_type: "7", additions: 0, deletions: r.int(0, hot ? 45 : 8), period_start: ps, period_end: pe, is_sample: true });
        // Form 8 corrections (address or details): counted as one change, shown as additions.
        roll.push({ seat_id: seatId, booth_id: b.id, form_type: "8", additions: r.int(0, hot ? 20 : 5), deletions: 0, period_start: ps, period_end: pe, is_sample: true });
      }
    }
  }
  await insertMany(t.rollChanges, roll);

  // ---------- tasks for live seats (SAMPLE) ----------
  const now = new Date();
  const taskTitles = [
    "Booth committee meeting",
    "Door to door in ward",
    "Collect field reports from booth presidents",
    "Check LED screen schedule with vendor",
    "Update booth level contact list (party workers only)",
    "Arrange help desk for roll camp",
    "Share yesterday's brief with booth presidents",
  ];
  const tasks: (typeof t.tasks.$inferInsert)[] = [];
  for (const s of seatRows.filter((x) => x.status === "live")) {
    const isDemo = demoByNumber.has(s.number);
    const n = isDemo ? 6 : r.int(1, 3);
    const behind = !isDemo && r.chance(0.3);
    for (let i = 0; i < n; i++) {
      const overdue = behind && i === 0;
      tasks.push({
        campaign_id: c.id,
        seat_id: s.id,
        title: r.pick(taskTitles),
        owner_label: r.pick(["Seat lead", "Booth president", "Ward coordinator", "Youth wing lead"]),
        // Open work is due tomorrow so the demo does not go stale during the day; only chosen seats are behind.
        ...(() => {
          if (overdue) return { due: new Date(now.getTime() - r.int(20, 60) * 3600_000), status: "open" as const };
          const status = r.pick(["open", "in_progress", "done"] as const);
          return { status, due: status === "done" ? istAt(today, r.int(8, 12)) : istAt(addDays(today, 1), r.int(9, 20)) };
        })(),
        is_sample: true,
      });
    }
  }
  await insertMany(t.tasks, tasks);

  // ---------- film bank and screens (SAMPLE) ----------
  const filmStats = await seedFilmsAndScreens(c, today, r, seatRows, demoSeats.map((d) => ({ ...d, id: seatByNumber.get(d.number)!.id })), pointPerson.id);
  const opsStats = await seedOperations(c, today, r, seatRows, demoIds, boothsBySeat);

  return {
    seats: seatRows.length,
    live: seatRows.filter((s) => s.status === "live").length,
    booths: [...boothsBySeat.values()].reduce((a, b) => a + b.length, 0),
    history_items: ingested.inserted,
    duplicates: ingested.duplicates,
    tonight_items: feed.length,
    tonight_field_reports: fieldTonight.length,
    yesterday: backfill,
    tasks: tasks.length,
    ...filmStats,
    ...opsStats,
  };
}

/**
 * Films across every stage, and screens around the demo seats. UP gets 60 films and
 * 50 screens; UK, a smaller state, 36 and 20. Some live seats are left short of the
 * cleared-film target on purpose, so the shortage warning has something to show.
 * One film in the third demo seat was cleared yesterday: its earliest play date is
 * tomorrow, which the scheduling test relies on.
 */
async function seedFilmsAndScreens(
  c: CampaignConfig,
  today: string,
  r: Rng,
  seatRows: { id: string; number: number; status: string; name: string }[],
  demo: (DemoSeat & { id: string })[],
  pointPersonId: string,
) {
  const isUp = c.id === "up-2027";
  const lead = c.mcmc_lead_days;
  const compliance = (await db.query.users.findFirst({ where: (u, { eq }) => eq(u.role, "compliance") }))!;
  const live = seatRows.filter((s) => s.status === "live");
  const demoIds = new Set(demo.map((d) => d.id));
  const others = live.filter((s) => !demoIds.has(s.id));
  const topics = c.topics;
  const SPOTS = ["at the market", "at the bus stand", "on the main road", "near the college", "at the night market", "on the bypass"];
  const sizesFor = () => r.pick([["large", "mid", "small"], ["large", "mid"], ["mid", "small"], ["large", "mid", "small"]] as const) as unknown as ("large" | "mid" | "small")[];

  type F = typeof t.films.$inferInsert & { _log: { action: string; at: Date; user: string; note?: string }[] };
  const out: F[] = [];
  let n = 0;
  const make = (seat: { id: string } | null, status: F["status"], extra: Partial<F> = {}): F => {
    const topic = topics[n++ % topics.length] as TopicKey;
    const label = TOPIC_LABELS[topic];
    return {
      campaign_id: c.id,
      seat_id: seat?.id ?? null,
      issue_topic: topic,
      title: `${label.en}: 30 sec ${r.pick(SPOTS)}`,
      script: `दृश्य 1: ${label.hi} पर आम लोगों की बात।\nदृश्य 2: पिछले वादों और आज की हालत का फर्क, स्रोत के साथ।\nदृश्य 3: ${c.party_label} का भरोसा, कोई असली चेहरा या नाम नहीं।\n(सैंपल स्क्रिप्ट)`,
      duration_sec: 30,
      sizes: sizesFor(),
      status,
      ai_drafted: r.chance(0.6),
      is_sample: true,
      _log: [],
      ...extra,
    };
  };
  const cleared = (seat: { id: string } | null, daysAgo: number, status: "cleared" | "expired" = "cleared", title?: string) => {
    const clearedOn = addDays(today, -daysAgo);
    const submittedOn = addDays(clearedOn, -r.int(2, 5));
    const approvedOn = addDays(submittedOn, -1);
    const f = make(seat, status, {
      approved_by: pointPersonId,
      approved_at: istAt(approvedOn, 18),
      submitted_at: istAt(submittedOn, 11),
      cleared_at: istAt(clearedOn, 12),
      earliest_play_date: earliestPlayDate(clearedOn, lead),
      clearance_ref: `MCMC/${c.id.slice(0, 2).toUpperCase()}/${r.int(1000, 9999)} (sample)`,
    });
    if (title) f.title = title;
    f._log.push(
      { action: "approve", at: istAt(approvedOn, 18), user: pointPersonId },
      { action: "submit", at: istAt(submittedOn, 11), user: compliance.id },
      { action: "clear", at: istAt(clearedOn, 12), user: compliance.id, note: f.clearance_ref! },
    );
    return f;
  };

  // Cleared stock. Party-wide films count for every seat.
  const plan = isUp
    ? { party: 6, demo: [5, 4, 2], othersWithOne: 8, scripting: 9, edited: 7, submitted: 7, expired: 6, rejected: 6 }
    : { party: 3, demo: [3, 2, 1], othersWithOne: 4, scripting: 6, edited: 5, submitted: 4, expired: 4, rejected: 4 };
  for (let i = 0; i < plan.party; i++) out.push(cleared(null, r.int(3, 25)));
  demo.forEach((d, i) => {
    const k = plan.demo[i] ?? 0;
    for (let j = 0; j < k; j++) {
      if (i === 2 && j === 0) out.push(cleared(d, 1, "cleared", "Roll camp reminder: 30 sec (cleared yesterday)"));
      else if (i === 2 && j === 1) out.push(cleared(d, 0, "cleared", "Water tanker timings: 30 sec (cleared today)"));
      else out.push(cleared(d, r.int(3, 20)));
    }
  });
  for (const s of others.slice(0, plan.othersWithOne)) out.push(cleared(s, r.int(3, 20)));

  const pool: { id: string }[] = others.length ? others : demo;
  const anySeat = (): { id: string } | null => (r.chance(0.35) ? null : r.chance(0.6) ? r.pick(demo) : r.pick(pool));
  for (let i = 0; i < plan.scripting; i++) {
    const f = make(anySeat(), "scripting");
    if (i === 0) f.note = "Sample: point person asked for a shorter last scene.";
    out.push(f);
  }
  for (let i = 0; i < plan.edited; i++) {
    const approved = i >= Math.ceil(plan.edited / 2);
    const f = make(anySeat(), "edited", approved ? { approved_by: pointPersonId, approved_at: istAt(addDays(today, -1), 19) } : {});
    if (approved) f._log.push({ action: "approve", at: istAt(addDays(today, -1), 19), user: pointPersonId });
    out.push(f);
  }
  for (let i = 0; i < plan.submitted; i++) {
    const sub = addDays(today, -r.int(0, 3));
    const f = make(anySeat(), "submitted", { approved_by: pointPersonId, approved_at: istAt(addDays(sub, -1), 18), submitted_at: istAt(sub, 11) });
    f._log.push({ action: "approve", at: istAt(addDays(sub, -1), 18), user: pointPersonId }, { action: "submit", at: istAt(sub, 11), user: compliance.id });
    out.push(f);
  }
  for (let i = 0; i < plan.expired; i++) out.push(cleared(anySeat(), r.int(40, 70), "expired"));
  for (let i = 0; i < plan.rejected; i++) {
    const sub = addDays(today, -r.int(5, 20));
    const f = make(anySeat(), "rejected", {
      approved_by: pointPersonId,
      approved_at: istAt(addDays(sub, -1), 18),
      submitted_at: istAt(sub, 11),
      note: r.pick(["Sample: MCMC asked for the source of a figure on screen.", "Sample: MCMC asked to remove a public building from the frame.", "Sample: MCMC asked for the printer and publisher line."]),
    });
    f._log.push({ action: "approve", at: istAt(addDays(sub, -1), 18), user: pointPersonId }, { action: "submit", at: istAt(sub, 11), user: compliance.id }, { action: "reject", at: istAt(addDays(sub, 3), 12), user: compliance.id, note: f.note! });
    out.push(f);
  }

  for (const f of out) {
    const { _log, ...row } = f;
    const [ins] = await db.insert(t.films).values(row).returning({ id: t.films.id });
    if (_log.length) await db.insert(t.approvalsLog).values(_log.map((l) => ({ campaign_id: c.id, object_type: "film", object_id: ins!.id, action: l.action, user_id: l.user, note: l.note ?? "Sample history", at: l.at })));
  }

  // Screens: most around the demo seats, a few in other live seats.
  const screenCount = isUp ? 50 : 20;
  const perDemo = isUp ? 10 : 5;
  const SPOT_LABELS = ["Chauraha", "Bus stand", "Market gate", "Railway road", "College crossing", "Main bazaar", "Bypass turn"];
  const screens: (typeof t.screens.$inferInsert)[] = [];
  for (const d of demo) {
    const places = d.places.filter((p) => /^[A-Za-z]/.test(p));
    for (let i = 0; i < perDemo; i++)
      screens.push({
        campaign_id: c.id,
        seat_id: d.id,
        size: r.pick(["large", "mid", "mid", "small"] as const),
        vendor: r.pick(["Sample vendor A", "Sample vendor B", "Sample vendor C"]),
        location_label: `${r.pick(places)} ${r.pick(SPOT_LABELS)} ${i + 1}`,
        lat: d.lat + r.normal() * 0.015,
        lng: d.lng + r.normal() * 0.018,
        status: i === perDemo - 1 ? "dark" : i === perDemo - 2 && r.chance(0.5) ? "maintenance" : "active",
        is_sample: true,
      });
  }
  for (let i = 0; screens.length < screenCount; i++) {
    const s = others[i % Math.max(1, others.length)] ?? live[0]!;
    screens.push({
      campaign_id: c.id,
      seat_id: s.id,
      size: r.pick(["large", "mid", "small"] as const),
      vendor: r.pick(["Sample vendor A", "Sample vendor B", "Sample vendor C"]),
      location_label: `${s.name} ${r.pick(SPOT_LABELS)}`,
      status: r.chance(0.9) ? "active" : "dark",
      is_sample: true,
    });
  }
  await insertMany(t.screens, screens);
  return { films: out.length, screens: screens.length };
}

/**
 * Screen plays with placeholder proof photos, a polling day rehearsal, and expenses.
 * Every seeded play passes the same MCMC check the scheduler runs (rule 6), and
 * every expense is booked to one seat (rule 7). All SAMPLE.
 */
async function seedOperations(
  c: CampaignConfig,
  today: string,
  r: Rng,
  seatRows: { id: string; number: number; status: string }[],
  demoIds: string[],
  boothsBySeat: Map<string, (typeof t.booths.$inferSelect)[]>,
) {
  const compliance = (await db.query.users.findFirst({ where: (u, { eq }) => eq(u.role, "compliance") }))!;
  const field = (await db.query.users.findFirst({ where: (u, { eq }) => eq(u.role, "field") }))!;

  // ----- plays: three days back to tomorrow -----
  const filmRows = await db.select().from(t.films).where(eq(t.films.campaign_id, c.id));
  const screenRows = await db.select().from(t.screens).where(eq(t.screens.campaign_id, c.id));
  const SLOT_HOUR: Record<string, number> = { morning: 9, afternoon: 14, evening: 19 };
  const plays: (typeof t.screenPlays.$inferInsert)[] = [];
  for (const sc of screenRows) {
    for (let d = -3; d <= 1; d++) {
      const date = addDays(today, d);
      if (sc.status !== "active" && d >= 0) continue; // nothing booked on a screen once it is dark
      for (const slot of ["morning", "afternoon", "evening"]) {
        if (!r.chance(0.7)) continue;
        const ok = filmRows.filter(
          (f) => (!f.seat_id || f.seat_id === sc.seat_id) && !playProblem({ status: f.status as never, earliest_play_date: f.earliest_play_date, sizes: f.sizes }, date, sc.size, true),
        );
        if (!ok.length) continue;
        const film = r.pick(ok);
        const past = d < 0 || (d === 0 && slot === "morning");
        // A dark screen's last day has no proof: that is how the war room spots it.
        const proof = past && !(sc.status !== "active" && d === -1) && r.chance(0.88);
        plays.push({
          screen_id: sc.id,
          film_id: film.id,
          play_date: date,
          slot,
          scheduled_by: compliance.id,
          proof_at: proof ? istAt(date, SLOT_HOUR[slot]!, r.int(5, 50)) : null,
          is_sample: true,
        });
      }
    }
  }
  const insertedPlays: { id: string; proof_at: Date | null }[] = [];
  for (const part of chunk(plays)) if (part.length) insertedPlays.push(...(await db.insert(t.screenPlays).values(part).returning({ id: t.screenPlays.id, proof_at: t.screenPlays.proof_at })));
  for (const p of insertedPlays.filter((x) => x.proof_at)) await db.update(t.screenPlays).set({ proof_photo_url: `/api/proof/${p.id}` }).where(eq(t.screenPlays.id, p.id));

  // ----- polling day rehearsal: 9, 11 and 1 o'clock reports from the demo seats -----
  const booth2022 = new Map(
    (await db.select({ booth_id: t.results.booth_id, turnout: t.results.turnout_pct }).from(t.results).where(sql`${t.results.booth_id} is not null`)).map((x) => [x.booth_id!, x.turnout]),
  );
  const turnout: (typeof t.turnoutReports.$inferInsert)[] = [];
  for (const seatId of demoIds) {
    const lagging = r.chance(0.5); // some seats run slow all morning
    for (const b of boothsBySeat.get(seatId) ?? []) {
      const final = (booth2022.get(b.id) ?? 58) / 100;
      const pace = (lagging ? 0.93 : 1.02) + r.normal() * 0.06;
      let last = 0;
      for (const [slot, hh] of [["09:00", 9], ["11:00", 11], ["13:00", 13]] as const) {
        if (!r.chance(slot === "13:00" ? 0.8 : 0.95)) break; // late reporters
        const polled = Math.max(last, Math.min(b.electors ?? 0, Math.round((b.electors ?? 0) * final * SLOT_SHARE[slot] * pace)));
        last = polled;
        turnout.push({ booth_id: b.id, slot, votes_polled: polled, reporter_id: field.id, is_sample: true, created_at: istAt(today, hh, r.int(5, 40)) });
      }
    }
  }
  await insertMany(t.turnoutReports, turnout);

  // ----- expenses: three demo seats near 60%, 80% and 95% of the limit -----
  const ITEMS: [string, string][] = [
    ["Stage, tent and sound for a public meeting", "Sample tent house"],
    ["LED screen hire", "Sample vendor A"],
    ["Printing: pamphlets and posters", "Sample press"],
    ["Vehicle hire for campaign team", "Sample travels"],
    ["Election office rent", "Sample landlord"],
    ["Banners and flags", "Sample press"],
    ["Newspaper advertisement (MCMC cleared)", "Sample daily"],
  ];
  const limit = c.spend_limit_inr;
  const expenses: (typeof t.expenses.$inferInsert)[] = [];
  const book = (seatId: string, total: number) => {
    let left = total;
    let k = 0;
    while (left > 0) {
      const amt = Math.min(left, Math.round((r.int(40, 260) * 1000) / 500) * 500);
      const [item, vendor] = ITEMS[k++ % ITEMS.length]!;
      expenses.push({
        campaign_id: c.id,
        seat_id: seatId,
        item,
        vendor,
        amount_inr: amt,
        invoice_ref: `INV-${r.int(1000, 9999)} (sample)`,
        spent_on: addDays(today, -r.int(0, 40)),
        entered_by: compliance.id,
        is_sample: true,
      });
      left -= amt;
    }
  };
  [0.6, 0.8, 0.95].forEach((share, i) => demoIds[i] && book(demoIds[i]!, Math.round(limit * share + r.int(-30, 30) * 1000)));
  for (const s of seatRows.filter((x) => x.status === "live" && !demoIds.includes(x.id))) book(s.id, Math.round(limit * (0.1 + r.next() * 0.35)));
  await insertMany(t.expenses, expenses);

  return { plays: plays.length, proofs: insertedPlays.filter((p) => p.proof_at).length, turnout_reports: turnout.length, expenses: expenses.length };
}

export type { CampaignConfig };
