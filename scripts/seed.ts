import "dotenv/config";
import { sql } from "drizzle-orm";
import { db, sqlClient } from "../src/db";
import { campaigns, users } from "../src/db/schema";
import { listCampaigns } from "../src/lib/campaign";
import { ROLES, ROLE_LABELS } from "../src/lib/auth/roles";
import { istDate } from "../src/lib/dates";
import { seedCampaign } from "./seed/generate";

async function seedCampaigns() {
  for (const c of listCampaigns()) {
    await db
      .insert(campaigns)
      .values({ id: c.id, state: c.state, config: c })
      .onConflictDoUpdate({ target: campaigns.id, set: { state: c.state, config: c } });
  }
  console.log(`campaigns: ${listCampaigns().length}`);
}

/** One demo user per role. Generic names, no real people. */
async function seedDemoUsers() {
  const langs: Partial<Record<(typeof ROLES)[number], string[]>> = {
    analyst: ["hi", "awa", "bho", "gbm"],
    content: ["hi", "bns", "bra", "kfy", "jns"],
  };
  for (const role of ROLES) {
    await db
      .insert(users)
      .values({
        email: `${role.replace(/_/g, "-")}@demo.drishti.local`,
        name: `Demo ${ROLE_LABELS[role].en}`,
        role,
        languages: langs[role] ?? ["hi"],
        is_demo: true,
      })
      .onConflictDoUpdate({
        target: users.email,
        set: { role: sql`excluded.role`, languages: sql`excluded.languages`, seat_ids: sql`'{}'::uuid[]`, is_demo: true },
      });
  }
  console.log(`demo users: ${ROLES.length}`);
}

/** Wipe everything except users, so the demo always starts from the same state. */
async function wipe() {
  await db.execute(sql`
    truncate table outbox, approvals_log, audit_log, screen_plays, screens, films, expenses, turnout_reports,
      tasks, messages, brief_lines, briefs, forecasts, calendar_events, issue_sources, issues, field_reports,
      roll_changes, gazetteer, news_feeds, sources, results, booths, seats, districts, regions, pipeline_runs, campaigns
    restart identity cascade`);
}

const today = process.env.SEED_DATE ?? istDate();
const t0 = Date.now();
await wipe();
await seedCampaigns();
await seedDemoUsers();
for (const c of listCampaigns()) {
  const stats = await seedCampaign(c.id, today);
  console.log(c.id, stats);
}
console.log(`seeded for ${today} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
await sqlClient.end();
console.log("seed done");
