/**
 * Netritva Drishti data model.
 *
 * HARD RULE (docs/rules.md, rule 2): no table may hold a field, filter, feature
 * or score for caste or religion. tests/unit/schema-rules.test.ts fails the
 * build if a column or enum value that looks like one appears here.
 *
 * HARD RULE (rule 1): no individual voter data. Roll changes are aggregates.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ---------- shared column helpers ----------
const id = () => uuid("id").primaryKey().defaultRandom();
const timestamps = {
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};
const campaignRef = () =>
  text("campaign_id")
    .notNull()
    .references(() => campaigns.id);
const isSample = () => boolean("is_sample").notNull().default(false);

// ---------- enums ----------
export const roleEnum = pgEnum("role", [
  "admin",
  "point_person",
  "war_room_lead",
  "analyst",
  "content",
  "compliance",
  "seat_lead",
  "cluster_lead",
  "field",
]);
export const reservedTypeEnum = pgEnum("reserved_type", ["GEN", "SC", "ST"]);
export const seatStatusEnum = pgEnum("seat_status", ["planned", "live"]);
export const sourceTypeEnum = pgEnum("source_type", [
  "news",
  "public_post",
  "field_report",
  "roll_change",
  "result",
]);
export const trendEnum = pgEnum("trend", ["rising", "steady", "falling"]);
export const briefStatusEnum = pgEnum("brief_status", [
  "draft",
  "in_review",
  "checked",
  "approved",
  "sent",
  "sent_back",
]);
export const briefSectionEnum = pgEnum("brief_section", [
  "top_issue",
  "answer_today",
  "booths_to_visit",
  "screens",
  "watch",
]);
export const messageChannelEnum = pgEnum("message_channel", ["speech_points", "whatsapp_text", "script"]);
export const messageStatusEnum = pgEnum("message_status", ["draft", "checked", "approved", "rejected"]);
export const filmStatusEnum = pgEnum("film_status", [
  "scripting",
  "edited",
  "submitted",
  "cleared",
  "rejected",
  "expired",
]);
export const screenSizeEnum = pgEnum("screen_size", ["large", "mid", "small"]);
export const screenStatusEnum = pgEnum("screen_status", ["active", "dark", "maintenance"]);
export const taskStatusEnum = pgEnum("task_status", ["open", "in_progress", "done", "blocked"]);
export const rollFormEnum = pgEnum("roll_form", ["6", "7", "8"]);
export const runStatusEnum = pgEnum("run_status", ["queued", "running", "succeeded", "failed"]);

// ---------- campaign and geography ----------
export const campaigns = pgTable("campaigns", {
  id: text("id").primaryKey(), // e.g. up-2027, matches config file
  state: text("state").notNull(),
  config: jsonb("config").notNull(),
  ...timestamps,
});

export const regions = pgTable(
  "regions",
  {
    id: id(),
    campaign_id: campaignRef(),
    name: text("name").notNull(),
    name_hi: text("name_hi"),
    kind: text("kind").notNull(), // "cluster" (UP) or "region" (UK: Garhwal, Kumaon)
    ...timestamps,
  },
  (t) => [uniqueIndex("regions_campaign_name").on(t.campaign_id, t.name)],
);

export const districts = pgTable(
  "districts",
  {
    id: id(),
    campaign_id: campaignRef(),
    region_id: uuid("region_id").references(() => regions.id),
    name: text("name").notNull(),
    name_hi: text("name_hi"),
    ...timestamps,
  },
  (t) => [uniqueIndex("districts_campaign_name").on(t.campaign_id, t.name)],
);

export const seats = pgTable(
  "seats",
  {
    id: id(),
    campaign_id: campaignRef(),
    district_id: uuid("district_id").references(() => districts.id),
    number: integer("number").notNull(),
    name: text("name").notNull(),
    name_hi: text("name_hi"),
    reserved_type: reservedTypeEnum("reserved_type").notNull().default("GEN"),
    wave: integer("wave"),
    status: seatStatusEnum("status").notNull().default("planned"),
    live_date: date("live_date"),
    electors: integer("electors"),
    centroid_lat: doublePrecision("centroid_lat"),
    centroid_lng: doublePrecision("centroid_lng"),
    is_sample: isSample(),
    ...timestamps,
  },
  (t) => [uniqueIndex("seats_campaign_number").on(t.campaign_id, t.number)],
);

export const booths = pgTable(
  "booths",
  {
    id: id(),
    seat_id: uuid("seat_id")
      .notNull()
      .references(() => seats.id),
    number: integer("number").notNull(),
    name: text("name").notNull(),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    electors: integer("electors"),
    is_sample: isSample(),
    ...timestamps,
  },
  (t) => [uniqueIndex("booths_seat_number").on(t.seat_id, t.number)],
);

/** Past results, seat or booth level. Party names are plain labels only. */
export const results = pgTable(
  "results",
  {
    id: id(),
    seat_id: uuid("seat_id")
      .notNull()
      .references(() => seats.id),
    booth_id: uuid("booth_id").references(() => booths.id),
    year: integer("year").notNull(),
    winner_label: text("winner_label").notNull(),
    runner_up_label: text("runner_up_label"),
    client_votes: integer("client_votes"),
    winner_votes: integer("winner_votes"),
    margin: integer("margin").notNull(), // + client won by, - client lost by
    turnout_pct: real("turnout_pct"),
    source_note: text("source_note"),
    is_sample: isSample(),
    ...timestamps,
  },
  (t) => [index("results_seat_year").on(t.seat_id, t.year)],
);

// ---------- people ----------
export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: roleEnum("role").notNull(),
  /** Languages this person can check natively (for needs_native_review). */
  languages: text("languages")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  /** Seats a seat_lead / cluster_lead / field user owns. Empty means all (by role). */
  seat_ids: uuid("seat_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
  is_demo: boolean("is_demo").notNull().default(false),
  ...timestamps,
});

// ---------- signals ----------
export const sources = pgTable(
  "sources",
  {
    id: id(),
    campaign_id: campaignRef(),
    type: sourceTypeEnum("type").notNull(),
    url: text("url"),
    outlet: text("outlet"),
    title: text("title").notNull(),
    language: text("language").notNull().default("hi"),
    published_at: timestamp("published_at", { withTimezone: true }).notNull(),
    seat_id: uuid("seat_id").references(() => seats.id),
    district_id: uuid("district_id").references(() => districts.id),
    raw_text: text("raw_text").notNull(),
    fetched_at: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
    // classify output
    topic: text("topic"),
    sentiment_party: real("sentiment_party"), // -1..1 toward client party
    sentiment_govt: real("sentiment_govt"), // -1..1 toward government
    /** 0..1 strength of the place-name match that set seat_id (1 = seat name). */
    seat_match: real("seat_match"),
    classified_at: timestamp("classified_at", { withTimezone: true }),
    dedupe_key: text("dedupe_key"),
    duplicate_of: uuid("duplicate_of"),
    is_sample: isSample(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("sources_campaign_url").on(t.campaign_id, t.url),
    index("sources_campaign_published").on(t.campaign_id, t.published_at),
    index("sources_seat").on(t.seat_id),
  ],
);

export const fieldReports = pgTable("field_reports", {
  id: id(),
  campaign_id: campaignRef(),
  seat_id: uuid("seat_id")
    .notNull()
    .references(() => seats.id),
  booth_id: uuid("booth_id").references(() => booths.id),
  reporter_id: uuid("reporter_id").references(() => users.id),
  text: text("text").notNull(),
  voice_note_url: text("voice_note_url"),
  photo_url: text("photo_url"),
  tags: text("tags")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  client_ref: text("client_ref").unique(), // offline queue idempotency key
  source_id: uuid("source_id").references(() => sources.id),
  is_sample: isSample(),
  ...timestamps,
});

/** Aggregates only. Never names, never individual electors. */
export const rollChanges = pgTable("roll_changes", {
  id: id(),
  seat_id: uuid("seat_id")
    .notNull()
    .references(() => seats.id),
  booth_id: uuid("booth_id").references(() => booths.id),
  form_type: rollFormEnum("form_type").notNull(),
  additions: integer("additions").notNull().default(0),
  deletions: integer("deletions").notNull().default(0),
  period_start: date("period_start").notNull(),
  period_end: date("period_end").notNull(),
  is_sample: isSample(),
  ...timestamps,
});

/** Place names used to map text to seats (Hindi and English). */
export const gazetteer = pgTable(
  "gazetteer",
  {
    id: id(),
    campaign_id: campaignRef(),
    seat_id: uuid("seat_id").references(() => seats.id),
    district_id: uuid("district_id").references(() => districts.id),
    name: text("name").notNull(),
    kind: text("kind").notNull(), // seat | district | tehsil | town | village
    weight: real("weight").notNull().default(1),
    ...timestamps,
  },
  (t) => [index("gazetteer_campaign_name").on(t.campaign_id, t.name)],
);

/** Scheduled events used by the forecast job (melas, exam dates, roll deadlines). */
export const calendarEvents = pgTable("calendar_events", {
  id: id(),
  campaign_id: campaignRef(),
  seat_id: uuid("seat_id").references(() => seats.id),
  district_id: uuid("district_id").references(() => districts.id),
  title: text("title").notNull(),
  topic: text("topic").notNull(),
  starts_on: date("starts_on").notNull(),
  ends_on: date("ends_on"),
  note: text("note"),
  is_sample: isSample(),
  ...timestamps,
});

export const newsFeeds = pgTable("news_feeds", {
  id: id(),
  campaign_id: campaignRef(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  language: text("language").notNull().default("hi"),
  enabled: boolean("enabled").notNull().default(true),
  ...timestamps,
});

// ---------- analysis ----------
export const issues = pgTable(
  "issues",
  {
    id: id(),
    campaign_id: campaignRef(),
    seat_id: uuid("seat_id").references(() => seats.id), // null = statewide
    topic: text("topic").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    score: real("score").notNull(),
    score_breakdown: jsonb("score_breakdown").notNull(),
    trend: trendEnum("trend").notNull().default("steady"),
    history: jsonb("history")
      .notNull()
      .default(sql`'[]'::jsonb`), // nightly scores for sparkline
    first_seen: timestamp("first_seen", { withTimezone: true }).notNull(),
    last_seen: timestamp("last_seen", { withTimezone: true }).notNull(),
    run_date: date("run_date").notNull(),
    pinned: boolean("pinned").notNull().default(false),
    hidden: boolean("hidden").notNull().default(false),
    action_reason: text("action_reason"),
    ai_meta: jsonb("ai_meta"),
    ...timestamps,
  },
  (t) => [index("issues_campaign_seat_date").on(t.campaign_id, t.seat_id, t.run_date)],
);

export const issueSources = pgTable(
  "issue_sources",
  {
    issue_id: uuid("issue_id")
      .notNull()
      .references(() => issues.id, { onDelete: "cascade" }),
    source_id: uuid("source_id")
      .notNull()
      .references(() => sources.id),
  },
  (t) => [primaryKey({ columns: [t.issue_id, t.source_id] })],
);

export const forecasts = pgTable("forecasts", {
  id: id(),
  campaign_id: campaignRef(),
  seat_id: uuid("seat_id").references(() => seats.id),
  topic: text("topic").notNull(),
  title: text("title").notNull(),
  horizon_days: integer("horizon_days").notNull(), // 3..5
  likelihood: real("likelihood").notNull(), // 0..1
  reason: text("reason").notNull(),
  source_ids: uuid("source_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
  event_id: uuid("event_id").references(() => calendarEvents.id),
  run_date: date("run_date").notNull(),
  ai_meta: jsonb("ai_meta"),
  ...timestamps,
});

// ---------- briefs and messages ----------
export const briefs = pgTable(
  "briefs",
  {
    id: id(),
    campaign_id: campaignRef(),
    seat_id: uuid("seat_id").references(() => seats.id), // null = statewide
    brief_date: date("brief_date").notNull(),
    status: briefStatusEnum("status").notNull().default("draft"),
    approved_by: uuid("approved_by").references(() => users.id),
    approved_at: timestamp("approved_at", { withTimezone: true }),
    sent_at: timestamp("sent_at", { withTimezone: true }),
    sent_back_note: text("sent_back_note"),
    ...timestamps,
  },
  (t) => [uniqueIndex("briefs_campaign_seat_date").on(t.campaign_id, t.seat_id, t.brief_date)],
);

export const briefLines = pgTable("brief_lines", {
  id: id(),
  brief_id: uuid("brief_id")
    .notNull()
    .references(() => briefs.id, { onDelete: "cascade" }),
  section: briefSectionEnum("section").notNull(),
  position: integer("position").notNull(),
  text: text("text").notNull(),
  language: text("language").notNull().default("hi"),
  /** Rule 3: every line needs at least one source. Enforced in the API at approval. */
  source_ids: uuid("source_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
  ai_drafted: boolean("ai_drafted").notNull().default(true),
  needs_native_review: boolean("needs_native_review").notNull().default(false),
  checked_by: uuid("checked_by").references(() => users.id),
  checked_at: timestamp("checked_at", { withTimezone: true }),
  edit_history: jsonb("edit_history")
    .notNull()
    .default(sql`'[]'::jsonb`),
  ai_meta: jsonb("ai_meta"),
  ...timestamps,
});

export const messages = pgTable("messages", {
  id: id(),
  campaign_id: campaignRef(),
  seat_id: uuid("seat_id").references(() => seats.id),
  issue_id: uuid("issue_id").references(() => issues.id),
  language: text("language").notNull(),
  channel: messageChannelEnum("channel").notNull(),
  text: text("text").notNull(),
  source_ids: uuid("source_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
  ai_drafted: boolean("ai_drafted").notNull().default(true),
  needs_native_review: boolean("needs_native_review").notNull().default(false),
  native_checked_by: uuid("native_checked_by").references(() => users.id),
  native_checked_at: timestamp("native_checked_at", { withTimezone: true }),
  edit_history: jsonb("edit_history")
    .notNull()
    .default(sql`'[]'::jsonb`),
  status: messageStatusEnum("status").notNull().default("draft"),
  ai_meta: jsonb("ai_meta"),
  ...timestamps,
});

/** Prototype "send": writes here, never to a real messaging API. */
export const outbox = pgTable("outbox", {
  id: id(),
  campaign_id: campaignRef(),
  brief_id: uuid("brief_id").references(() => briefs.id),
  recipient_id: uuid("recipient_id").references(() => users.id),
  channel: text("channel").notNull().default("whatsapp_preview"),
  payload: jsonb("payload").notNull(),
  watermark: text("watermark").notNull(),
  ...timestamps,
});

// ---------- films and screens ----------
export const films = pgTable("films", {
  id: id(),
  campaign_id: campaignRef(),
  seat_id: uuid("seat_id").references(() => seats.id), // null = party-wide
  issue_topic: text("issue_topic"),
  title: text("title").notNull(),
  script: text("script"),
  duration_sec: integer("duration_sec").notNull().default(30),
  sizes: screenSizeEnum("sizes").array().notNull(),
  status: filmStatusEnum("status").notNull().default("scripting"),
  submitted_at: timestamp("submitted_at", { withTimezone: true }),
  cleared_at: timestamp("cleared_at", { withTimezone: true }),
  /** cleared_at date + mcmc_lead_days. Computed in src/lib/rules/mcmc.ts. */
  earliest_play_date: date("earliest_play_date"),
  clearance_ref: text("clearance_ref"),
  /** Point person sign-off, needed before the film goes to the MCMC (rule 4). */
  approved_by: uuid("approved_by").references(() => users.id),
  approved_at: timestamp("approved_at", { withTimezone: true }),
  /** Last note from the point person or the MCMC (send back, rejection). */
  note: text("note"),
  issue_id: uuid("issue_id").references(() => issues.id),
  source_ids: uuid("source_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
  ai_drafted: boolean("ai_drafted").notNull().default(false),
  is_sample: isSample(),
  ...timestamps,
});

export const screens = pgTable("screens", {
  id: id(),
  campaign_id: campaignRef(),
  seat_id: uuid("seat_id").references(() => seats.id),
  size: screenSizeEnum("size").notNull(),
  vendor: text("vendor").notNull(),
  location_label: text("location_label").notNull(),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  status: screenStatusEnum("status").notNull().default("active"),
  is_sample: isSample(),
  ...timestamps,
});

export const screenPlays = pgTable(
  "screen_plays",
  {
    id: id(),
    screen_id: uuid("screen_id")
      .notNull()
      .references(() => screens.id),
    film_id: uuid("film_id")
      .notNull()
      .references(() => films.id),
    play_date: date("play_date").notNull(),
    slot: text("slot").notNull(),
    proof_photo_url: text("proof_photo_url"),
    proof_at: timestamp("proof_at", { withTimezone: true }),
    scheduled_by: uuid("scheduled_by").references(() => users.id),
    is_sample: isSample(),
    ...timestamps,
  },
  (t) => [uniqueIndex("screen_plays_slot").on(t.screen_id, t.play_date, t.slot)],
);

// ---------- operations ----------
export const tasks = pgTable("tasks", {
  id: id(),
  campaign_id: campaignRef(),
  seat_id: uuid("seat_id").references(() => seats.id),
  booth_id: uuid("booth_id").references(() => booths.id),
  brief_line_id: uuid("brief_line_id").references(() => briefLines.id),
  owner_id: uuid("owner_id").references(() => users.id),
  owner_label: text("owner_label"),
  title: text("title").notNull(),
  due: timestamp("due", { withTimezone: true }),
  status: taskStatusEnum("status").notNull().default("open"),
  is_sample: isSample(),
  ...timestamps,
});

/** Rule 7: every cost is booked to exactly one candidate seat. */
export const expenses = pgTable("expenses", {
  id: id(),
  campaign_id: campaignRef(),
  seat_id: uuid("seat_id")
    .notNull()
    .references(() => seats.id),
  item: text("item").notNull(),
  vendor: text("vendor").notNull(),
  amount_inr: integer("amount_inr").notNull(),
  invoice_ref: text("invoice_ref"),
  spent_on: date("spent_on").notNull(),
  entered_by: uuid("entered_by").references(() => users.id),
  is_sample: isSample(),
  ...timestamps,
});

export const turnoutReports = pgTable("turnout_reports", {
  id: id(),
  booth_id: uuid("booth_id")
    .notNull()
    .references(() => booths.id),
  slot: text("slot").notNull(), // "09:00", "11:00", ...
  votes_polled: integer("votes_polled").notNull(),
  reporter_id: uuid("reporter_id").references(() => users.id),
  is_sample: isSample(),
  ...timestamps,
});

export const approvalsLog = pgTable("approvals_log", {
  id: id(),
  campaign_id: campaignRef(),
  object_type: text("object_type").notNull(), // brief | film | message | expense
  object_id: uuid("object_id").notNull(),
  action: text("action").notNull(), // approve | send_back | clear | reject | submit
  user_id: uuid("user_id").references(() => users.id),
  note: text("note"),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLog = pgTable(
  "audit_log",
  {
    id: id(),
    campaign_id: text("campaign_id"),
    user_id: uuid("user_id").references(() => users.id),
    role: roleEnum("role"),
    action: text("action").notNull(),
    object_type: text("object_type"),
    object_id: text("object_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_at").on(t.at)],
);

// ---------- pipeline runs (structured job history) ----------
export const pipelineRuns = pgTable("pipeline_runs", {
  id: id(),
  campaign_id: campaignRef(),
  run_date: date("run_date").notNull(),
  status: runStatusEnum("status").notNull().default("queued"),
  provider: text("provider").notNull(),
  trigger: text("trigger").notNull().default("admin"), // admin | cli | seed
  steps: jsonb("steps")
    .notNull()
    .default(sql`'[]'::jsonb`),
  tokens_used: integer("tokens_used").notNull().default(0),
  cost_estimate_usd: real("cost_estimate_usd").notNull().default(0),
  started_by: uuid("started_by").references(() => users.id),
  started_at: timestamp("started_at", { withTimezone: true }),
  finished_at: timestamp("finished_at", { withTimezone: true }),
  error: text("error"),
  ...timestamps,
});
