import "server-only";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import type { Role } from "./auth/roles";

type Actor = { id: string; role: Role } | null;

/** Every mutation writes one row: who, which role, when, before and after. */
export async function writeAudit(opts: {
  actor: Actor;
  campaignId?: string | null;
  action: string;
  objectType?: string;
  objectId?: string;
  before?: unknown;
  after?: unknown;
}) {
  await db.insert(auditLog).values({
    campaign_id: opts.campaignId ?? null,
    user_id: opts.actor?.id ?? null,
    role: opts.actor?.role ?? null,
    action: opts.action,
    object_type: opts.objectType ?? null,
    object_id: opts.objectId ?? null,
    before: (opts.before ?? null) as never,
    after: (opts.after ?? null) as never,
  });
}
