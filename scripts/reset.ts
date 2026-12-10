import "dotenv/config";
import postgres from "postgres";

const url = process.env.DATABASE_URL ?? "postgres://drishti:drishti@localhost:5432/drishti";
const client = postgres(url, { max: 1, onnotice: () => {} });
await client.unsafe("drop schema if exists public cascade; drop schema if exists drizzle cascade; drop schema if exists pgboss cascade; create schema public;");
console.log("database reset");
await client.end();
