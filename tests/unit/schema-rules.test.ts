import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "fs";
import path from "path";
import { getTableConfig, isPgEnum, PgTable } from "drizzle-orm/pg-core";
import { is } from "drizzle-orm";
import * as schema from "@/db/schema";
import { isForbiddenAttribute } from "@/lib/rules/forbidden";
import { CAMPAIGNS, TOPICS } from "@/lib/campaign";

const exported = Object.values(schema) as unknown[];
const tables = exported.filter((v): v is PgTable => is(v, PgTable));
const enums = exported.filter(isPgEnum);

describe("Rule 2: no caste or religion fields anywhere", () => {
  it("finds the schema tables and enums", () => {
    expect(tables.length).toBeGreaterThan(20);
    expect(enums.length).toBeGreaterThan(5);
  });

  it("no table or column name encodes caste or religion", () => {
    const offenders: string[] = [];
    for (const t of tables) {
      const cfg = getTableConfig(t);
      if (isForbiddenAttribute(cfg.name)) offenders.push(cfg.name);
      for (const c of cfg.columns) if (isForbiddenAttribute(c.name)) offenders.push(`${cfg.name}.${c.name}`);
    }
    expect(offenders).toEqual([]);
  });

  it("no enum name or value encodes caste or religion", () => {
    const offenders = enums.flatMap((e) => [e.enumName, ...e.enumValues].filter(isForbiddenAttribute));
    expect(offenders).toEqual([]);
  });

  it("no topic in the taxonomy or any campaign config encodes caste or religion", () => {
    const all = [...TOPICS, ...Object.values(CAMPAIGNS).flatMap((c) => c.topics)];
    expect(all.filter(isForbiddenAttribute)).toEqual([]);
  });

  it("no migration SQL creates such an identifier", () => {
    const dir = path.resolve(__dirname, "../../drizzle");
    const sqlFiles = readdirSync(dir).filter((f) => f.endsWith(".sql"));
    expect(sqlFiles.length).toBeGreaterThan(0);
    for (const f of sqlFiles) {
      const body = readFileSync(path.join(dir, f), "utf8");
      const ids = [...body.matchAll(/"([a-zA-Z0-9_]+)"/g)].map((m) => m[1]!);
      expect(ids.filter(isForbiddenAttribute), f).toEqual([]);
    }
  });

  it("the detector catches obvious violations and passes normal names", () => {
    for (const bad of ["caste", "voter_caste", "religion", "booth_religion_share", "jati", "muslim_share", "dharm"]) {
      expect(isForbiddenAttribute(bad), bad).toBe(true);
    }
    for (const ok of ["seat_id", "reserved_type", "topic", "sentiment_party", "electors", "dharmshala_road"]) {
      expect(isForbiddenAttribute(ok), ok).toBe(false);
    }
  });
});
