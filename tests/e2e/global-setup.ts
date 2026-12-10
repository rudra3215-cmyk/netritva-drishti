import { execSync } from "node:child_process";

/** Every e2e run starts from the same seeded database. */
export default function globalSetup() {
  execSync("pnpm db:seed", { stdio: "inherit", env: { ...process.env, DEMO_STEP_MS: "0" } });
}
