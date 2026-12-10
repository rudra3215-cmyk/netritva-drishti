import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL ?? "postgres://drishti:drishti@localhost:5432/drishti";

// Reuse one pool across Next.js dev hot reloads.
const g = globalThis as unknown as { __drishtiSql?: ReturnType<typeof postgres> };
export const sqlClient = g.__drishtiSql ?? postgres(url, { max: 10, onnotice: () => {} });
if (process.env.NODE_ENV !== "production") g.__drishtiSql = sqlClient;

export const db = drizzle(sqlClient, { schema });
export type DB = typeof db;
export { schema };
