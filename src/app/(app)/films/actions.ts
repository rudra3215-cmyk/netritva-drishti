"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ForbiddenError } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/roles";
import { actorFor } from "@/lib/briefs/actor";
import type { Actor } from "@/lib/briefs/service";
import {
  ContentError,
  decideFilm,
  editMessage,
  expireFilm,
  filmFromScript,
  markEdited,
  recordClearance,
  rejectFilm,
  scheduleFilm,
  setMessageChecked,
  submitToMcmc,
} from "@/lib/content/service";

export type ContentResult = { ok: true; message?: string; id?: string } | { ok: false; error: string };

const uuid = z.uuid();
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

async function run(
  permission: Permission,
  fn: (a: Actor) => Promise<string | void | { id: string; message: string }>,
): Promise<ContentResult> {
  try {
    const actor = await actorFor(permission);
    const r = await fn(actor);
    revalidatePath("/messages");
    revalidatePath("/films");
    revalidatePath("/approvals");
    if (r && typeof r === "object") return { ok: true, ...r };
    return { ok: true, message: r ?? undefined };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: "Your role cannot do this." };
    if (e instanceof ContentError) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: "That input is not valid." };
    console.error(e);
    return { ok: false, error: "Something went wrong. Check the server log." };
  }
}

// messages
export async function editMessageAction(id: string, text: string) {
  return run("message.edit", (a) => editMessage(a, uuid.parse(id), z.string().min(3).max(4000).parse(text)));
}
export async function checkMessageAction(id: string, checked: boolean) {
  return run("message.native_check", (a) => setMessageChecked(a, uuid.parse(id), z.boolean().parse(checked)));
}
export async function filmFromScriptAction(messageId: string) {
  return run("film.edit", async (a) => ({
    id: await filmFromScript(a, uuid.parse(messageId)),
    message: "Film card made in Scripting.",
  }));
}

// films
export async function markEditedAction(id: string) {
  return run("film.edit", (a) =>
    markEdited(a, uuid.parse(id)).then(() => "Moved to Edited. The point person can approve it now."),
  );
}
export async function decideFilmAction(id: string, decision: "approve" | "send_back", note?: string) {
  return run("film.approve", (a) =>
    decideFilm(
      a,
      uuid.parse(id),
      z.enum(["approve", "send_back"]).parse(decision),
      note ? z.string().max(500).parse(note) : undefined,
    ).then(() => (decision === "approve" ? "Approved for MCMC submission." : "Sent back to scripting.")),
  );
}
export async function submitMcmcAction(id: string) {
  return run("film.mcmc", (a) => submitToMcmc(a, uuid.parse(id)).then(() => "Submitted to the MCMC."));
}
export async function clearFilmAction(id: string, clearedOn: string, ref: string) {
  return run(
    "film.mcmc",
    async (a) =>
      `Cleared. Earliest play date ${await recordClearance(a, uuid.parse(id), ymd.parse(clearedOn), z.string().max(80).parse(ref))}.`,
  );
}
export async function rejectFilmAction(id: string, note: string) {
  return run("film.mcmc", (a) =>
    rejectFilm(a, uuid.parse(id), z.string().max(500).parse(note)).then(() => "Marked rejected."),
  );
}
export async function expireFilmAction(id: string) {
  return run("film.mcmc", (a) => expireFilm(a, uuid.parse(id)).then(() => "Marked expired."));
}
export async function scheduleFilmAction(filmId: string, screenId: string, playDate: string, slot: string) {
  return run("screen.schedule", (a) =>
    scheduleFilm(
      a,
      uuid.parse(filmId),
      uuid.parse(screenId),
      ymd.parse(playDate),
      z.string().parse(slot),
    ).then(() => `Scheduled for ${playDate}, ${slot}.`),
  );
}
