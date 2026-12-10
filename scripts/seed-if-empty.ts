/**
 * Used when the app boots on a server (Railway, Docker).
 * Loads the sample data only when the database has no campaign yet,
 * so a restart never wipes what people did in the demo.
 * Set SEED_ON_BOOT=always to reset the demo on every boot.
 */
import "dotenv/config";
import { spawnSync } from "node:child_process";
import postgres from "postgres";

const url = process.env.DATABASE_URL ?? "postgres://drishti:drishti@localhost:5432/drishti";
const client = postgres(url, { max: 1, onnotice: () => {} });
const [row] = await client<{ n: number }[]>`select count(*)::int as n from campaigns`;
await client.end();

const always = process.env.SEED_ON_BOOT === "always";
if (row && row.n > 0 && !always) {
  console.log(`sample data already loaded (${row.n} campaigns), skipping seed`);
} else {
  console.log("loading sample data");
  const r = spawnSync("pnpm", ["-s", "db:seed"], { stdio: "inherit", env: { DEMO_STEP_MS: "0", ...process.env } });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
