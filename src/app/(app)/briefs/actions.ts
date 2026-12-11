"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ForbiddenError } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/roles";
import { actorFor } from "@/lib/briefs/actor";
import {
  BriefError,
  decide,
  deleteLine,
  editLine,
  sendBrief,
  setLineChecked,
  setLineSource,
  submitForApproval,
  type Actor,
} from "@/lib/briefs/service";
import type { Problem } from "@/lib/briefs/rules";

export type ActionResult =
  { ok: true; message?: string } | { ok: false; error: string; problems?: Problem[] };

const uuid = z.uuid();

async function run(permission: Permission, fn: (a: Actor) => Promise<string | void>): Promise<ActionResult> {
  try {
    const actor = await actorFor(permission);
    const message = await fn(actor);
    revalidatePath("/briefs", "layout");
    revalidatePath("/approvals");
    revalidatePath("/");
    return { ok: true, message: message ?? undefined };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: "Your role cannot do this." };
    if (e instanceof BriefError) return { ok: false, error: e.message, problems: e.problems };
    if (e instanceof z.ZodError) return { ok: false, error: "That input is not valid." };
    console.error(e);
    return { ok: false, error: "Something went wrong. Check the server log." };
  }
}

export async function checkLineAction(lineId: string, checked: boolean) {
  return run("brief.check_line", (a) => setLineChecked(a, uuid.parse(lineId), z.boolean().parse(checked)));
}

export async function editLineAction(lineId: string, text: string) {
  return run("brief.edit", (a) => editLine(a, uuid.parse(lineId), z.string().min(3).max(600).parse(text)));
}

export async function deleteLineAction(lineId: string) {
  return run("brief.edit", (a) => deleteLine(a, uuid.parse(lineId)));
}

export async function linkSourceAction(lineId: string, sourceId: string, linked: boolean) {
  return run("brief.edit", (a) =>
    setLineSource(a, uuid.parse(lineId), uuid.parse(sourceId), z.boolean().parse(linked)),
  );
}

export async function submitBriefAction(briefId: string) {
  return run("brief.submit", (a) => submitForApproval(a, uuid.parse(briefId)));
}

export async function decideAction(briefId: string, action: "approve" | "send_back", note?: string) {
  return run("brief.approve", (a) =>
    decide(
      a,
      uuid.parse(briefId),
      z.enum(["approve", "send_back"]).parse(action),
      z.string().max(500).optional().parse(note),
    ),
  );
}

/** In the prototype, "send" writes one watermarked copy per reader to the outbox. No messaging API is called. */
export async function sendBriefAction(briefId: string) {
  return run("brief.approve", async (a) => {
    const r = await sendBrief(a, uuid.parse(briefId));
    return `Sent to ${r.recipients} reader${r.recipients === 1 ? "" : "s"} (outbox only, no message left the system).`;
  });
}
