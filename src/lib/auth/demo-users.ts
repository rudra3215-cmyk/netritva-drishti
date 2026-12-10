import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { Role } from "./roles";

export async function findDemoUser(role: Role) {
  const rows = await db
    .select()
    .from(users)
    .where(and(eq(users.role, role), eq(users.is_demo, true)))
    .limit(1);
  return rows[0] ?? null;
}
