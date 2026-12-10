/**
 * Builds the demo database for one campaign. Deterministic: the same date
 * gives the same demo. Real data: seat list, districts, electors. Everything
 * else is SAMPLE and stored with is_sample = true.
 */
import { readFileSync } from "fs";
import path from "path";
import type { PgTable } from "drizzle-orm/pg-core";
import { db } from "../../src/db";
import * as t from "../../src/db/schema";
import { getCampaignConfig, TOPIC_LABELS, type CampaignConfig, type Topic } from "../../src/lib/campaign";
import { rng, hashString } from "../../src/lib/random";
import { addDays, istAt } from "../../src/lib/dates";
import { scoreIssue, trendOf } from "../../src/lib/scoring";
import { OUTLETS_EN, OUTLETS_HI, STORYLINES, curveValue, type Storyline } from "./storylines";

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

  // ---------- sources (SAMPLE) ----------
  const stories = STORYLINES.filter((s) => s.campaign === c.id);
  type SrcRow = typeof t.sources.$inferInsert & { _story: string; _night: number };
  const srcRows: SrcRow[] = [];
  const fieldTexts: { seat: number; text: string; night: number; story: string }[] = [];
  for (const st of stories) {
    const seat = st.seat ? seatByNumber.get(st.seat) : undefined;
    for (let n = 0; n < NIGHTS; n++) {
      const date = addDays(today, n - NIGHTS); // night 29 = yesterday
      const count = Math.max(0, Math.round(curveValue(st.curve, n, st.peak) + r.normal() * 0.6));
      for (let i = 0; i < count; i++) {
        const asPost = st.posts && r.chance(0.18);
        const h = r.pick(st.headlines);
        const outlet = asPost ? "Public post" : h.lang === "hi" ? r.pick(OUTLETS_HI) : r.pick(OUTLETS_EN);
        const title = asPost ? r.pick(st.posts!) : h.title;
        srcRows.push({
          _story: st.key,
          _night: n,
          campaign_id: c.id,
          type: asPost ? "public_post" : "news",
          url: `https://sample.drishti.local/${outlet.toLowerCase().replace(/[^a-z]+/g, "-")}/${st.key}/${date}-${i}`,
          outlet,
          title,
          language: asPost ? "hi" : h.lang,
          published_at: istAt(date, r.int(7, 22), r.int(0, 59)),
          seat_id: seat?.id ?? null,
          district_id: seat?.district_id ?? null,
          raw_text: asPost ? title : `${h.title}. ${h.body}`,
          topic: st.topic,
          sentiment_govt: -0.2 - r.next() * 0.5,
          sentiment_party: 0,
          is_sample: true,
        });
      }
      // field reports: a few on the last 7 nights for storylines that have them
      if (st.field && st.seat && n >= NIGHTS - 7 && r.chance(0.5)) fieldTexts.push({ seat: st.seat, text: r.pick(st.field), night: n, story: st.key });
    }
  }
  for (const f of fieldTexts) {
    const seat = seatByNumber.get(f.seat)!;
    const date = addDays(today, f.night - NIGHTS);
    srcRows.push({
      _story: f.story,
      _night: f.night,
      campaign_id: c.id,
      type: "field_report",
      url: `https://sample.drishti.local/field/${f.story}/${date}-${srcRows.length}`,
      outlet: "Field team",
      title: f.text,
      language: "hi",
      published_at: istAt(date, r.int(9, 19)),
      seat_id: seat.id,
      district_id: seat.district_id,
      raw_text: f.text,
      topic: STORYLINES.find((s) => s.key === f.story)!.topic,
      is_sample: true,
    });
  }
  const insertedSources: (typeof t.sources.$inferSelect & { _story: string; _night: number })[] = [];
  for (const ch of chunk(srcRows)) {
    const res = await db.insert(t.sources).values(ch.map(({ _story, _night, ...row }) => row)).returning();
    res.forEach((row, i) => insertedSources.push({ ...row, _story: ch[i]!._story, _night: ch[i]!._night }));
  }
  const fieldUser = (await db.query.users.findFirst({ where: (u, { eq }) => eq(u.role, "field") }))!;
  await insertMany(
    t.fieldReports,
    insertedSources
      .filter((s) => s.type === "field_report")
      .map((s) => {
        const bs = boothsBySeat.get(s.seat_id!) ?? [];
        return {
          campaign_id: c.id,
          seat_id: s.seat_id!,
          booth_id: bs.length ? r.pick(bs).id : null,
          reporter_id: fieldUser.id,
          text: s.raw_text,
          tags: [s.topic!],
          source_id: s.id,
          is_sample: true,
          created_at: s.published_at,
        };
      }),
  );

  // ---------- issues for last night ----------
  const runDate = today;
  type Cluster = { seatId: string | null; topic: Topic; items: typeof insertedSources; story?: Storyline };
  const clusters = new Map<string, Cluster>();
  const add = (key: string, seatId: string | null, topic: Topic, s: (typeof insertedSources)[number]) => {
    const cl = clusters.get(key) ?? { seatId, topic, items: [] };
    cl.items.push(s);
    clusters.set(key, cl);
  };
  for (const s of insertedSources) {
    if (s.seat_id) add(`${s.seat_id}:${s.topic}`, s.seat_id, s.topic as Topic, s);
    add(`state:${s.topic}`, null, s.topic as Topic, s); // statewide view aggregates everything
  }
  const issueRows: (typeof t.issues.$inferInsert & { _items: typeof insertedSources })[] = [];
  const seatMax = new Map<string, number>();
  const nightly = (cl: Cluster) => Array.from({ length: NIGHTS }, (_, n) => cl.items.filter((i) => i._night === n).length);
  for (const cl of clusters.values()) {
    const k = cl.seatId ?? "state";
    seatMax.set(k, Math.max(seatMax.get(k) ?? 0, nightly(cl).at(-1)!));
  }
  for (const cl of clusters.values()) {
    const counts = nightly(cl);
    const recent = cl.items.filter((i) => i._night >= NIGHTS - 3);
    if (!recent.length) continue;
    const storyCounts = new Map<string, number>();
    for (const i of cl.items) storyCounts.set(i._story, (storyCounts.get(i._story) ?? 0) + (i._night >= NIGHTS - 3 ? 1 : 0.01));
    const topStory = STORYLINES.find((s) => s.key === [...storyCounts.entries()].sort((a, b) => b[1] - a[1])[0]![0])!;
    const breakdown = scoreIssue({
      nightly: counts,
      maxVolumeInSeat: seatMax.get(cl.seatId ?? "state") ?? 1,
      distinctSources: new Set(recent.map((i) => i.outlet)).size + new Set(recent.map((i) => i.type)).size - 1,
      fieldConfirmed: cl.items.some((i) => i.type === "field_report" && i._night >= NIGHTS - 7),
      seatRelevance: cl.seatId ? topStory.relevance : 0.5,
    });
    const nSeats = new Set(cl.items.filter((i) => i._night >= NIGHTS - 3 && i.seat_id).map((i) => i.seat_id)).size;
    const statewide = !cl.seatId;
    issueRows.push({
      _items: recent.sort((a, b) => +b.published_at - +a.published_at).slice(0, 12),
      campaign_id: c.id,
      seat_id: cl.seatId,
      topic: cl.topic,
      title: statewide && topStory.seat ? `${TOPIC_LABELS[cl.topic].en} · ${topStory.title}` : topStory.title,
      summary: statewide && nSeats > 1 ? `${topStory.summary} Reported in ${nSeats} live seats.` : topStory.summary,
      score: breakdown.total,
      score_breakdown: breakdown,
      trend: trendOf(counts),
      history: counts.slice(-14),
      first_seen: cl.items.reduce((m, i) => (i.published_at < m ? i.published_at : m), cl.items[0]!.published_at),
      last_seen: cl.items.reduce((m, i) => (i.published_at > m ? i.published_at : m), cl.items[0]!.published_at),
      run_date: runDate,
      ai_meta: { model: "seed", prompt_version: "seed-v1", note: "Title and summary are sample text written for the demo" },
    });
  }
  for (const row of issueRows) {
    const { _items, ...ins } = row;
    const [issue] = await db.insert(t.issues).values(ins).returning();
    await db.insert(t.issueSources).values(_items.map((s) => ({ issue_id: issue!.id, source_id: s.id })));
  }

  // ---------- calendar events and forecasts (SAMPLE) ----------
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
  const evRows = await db.insert(t.calendarEvents).values(events).returning();
  const fc: (typeof t.forecasts.$inferInsert)[] = [];
  for (const e of evRows) {
    const h = Math.round((Date.parse(e.starts_on) - Date.parse(today)) / 86_400_000);
    if (h < 3 || h > 5) continue;
    const related = insertedSources.filter((s) => s.topic === e.topic && (!e.seat_id || s.seat_id === e.seat_id)).slice(-3);
    fc.push({
      campaign_id: c.id,
      seat_id: e.seat_id,
      topic: e.topic,
      title: e.title,
      horizon_days: h,
      likelihood: Math.round((0.65 + r.next() * 0.25) * 100) / 100,
      reason: `Scheduled event in ${h} days. ${e.note}.`,
      source_ids: related.map((s) => s.id),
      event_id: e.id,
      run_date: runDate,
      ai_meta: { model: "seed", prompt_version: "seed-v1" },
    });
  }
  // Rising seat issues are expected to keep growing.
  const insertedIssues = await db.query.issues.findMany({ where: (i, { eq }) => eq(i.campaign_id, c.id) });
  for (const i of insertedIssues.filter((x) => x.trend === "rising" && x.seat_id)) {
    const links = await db.query.issueSources.findMany({ where: (l, { eq }) => eq(l.issue_id, i.id), limit: 3 });
    fc.push({
      campaign_id: c.id,
      seat_id: i.seat_id,
      topic: i.topic,
      title: `${i.title} (likely to keep growing)`,
      horizon_days: 3,
      likelihood: Math.round(Math.min(0.9, 0.5 + i.score / 2) * 100) / 100,
      reason: "Coverage is above its 3 night average and still climbing.",
      source_ids: links.map((l) => l.source_id),
      run_date: runDate,
      ai_meta: { model: "seed", prompt_version: "seed-v1" },
    });
  }
  if (fc.length) await db.insert(t.forecasts).values(fc);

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

  return {
    seats: seatRows.length,
    live: seatRows.filter((s) => s.status === "live").length,
    booths: [...boothsBySeat.values()].reduce((a, b) => a + b.length, 0),
    sources: insertedSources.length,
    issues: issueRows.length,
    forecasts: fc.length,
    tasks: tasks.length,
  };
}

export type { CampaignConfig };
