import "server-only";
import { auth } from "@/auth";
import { can, type Permission } from "./roles";

export class ForbiddenError extends Error {
  constructor(public permission: Permission) {
    super(`Not allowed: ${permission}`);
  }
}

export async function currentUser() {
  const s = await auth();
  return s?.user ?? null;
}

/** Server-side role check. Call at the top of every mutation. */
export async function requirePermission(p: Permission) {
  const u = await currentUser();
  if (!u) throw new ForbiddenError(p);
  if (!can(u.role, p)) throw new ForbiddenError(p);
  return u;
}
