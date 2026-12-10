import "dotenv/config";
import { sql } from "drizzle-orm";
import { db, sqlClient } from "../src/db";
import { campaigns, users } from "../src/db/schema";
import { listCampaigns } from "../src/lib/campaign";
import { ROLES, ROLE_LABELS } from "../src/lib/auth/roles";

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
        set: { role: sql`excluded.role`, languages: sql`excluded.languages`, is_demo: true },
      });
  }
  console.log(`demo users: ${ROLES.length}`);
}

await seedCampaigns();
await seedDemoUsers();
await sqlClient.end();
console.log("seed done");
