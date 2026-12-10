import "server-only";
import { requirePermission } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/roles";
import type { Actor } from "./service";

/** The signed-in person, if their role allows the action. Throws ForbiddenError otherwise. */
export async function actorFor(p: Permission): Promise<Actor> {
  const u = await requirePermission(p);
  return { id: u.id, role: u.role, name: u.name ?? u.email ?? "Unknown" };
}
