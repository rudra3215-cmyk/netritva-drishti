import { NextResponse } from "next/server";
import { z } from "zod";
import { ForbiddenError } from "@/lib/auth/session";
import { actorFor } from "@/lib/briefs/actor";
import { ContentError, scheduleFilm } from "@/lib/content/service";

const body = z.object({ screen_id: z.uuid(), play_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), slot: z.string() });

/** Rule 6 on the API too: POST a play, get 422 if the film is not yet playable. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const actor = await actorFor("screen.schedule");
    const b = body.parse(await req.json());
    const playId = await scheduleFilm(actor, z.uuid().parse(id), b.screen_id, b.play_date, b.slot);
    return NextResponse.json({ ok: true, play_id: playId });
  } catch (e) {
    if (e instanceof ForbiddenError) return NextResponse.json({ ok: false, error: "Your role cannot schedule films." }, { status: 403 });
    if (e instanceof ContentError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
    if (e instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Bad input." }, { status: 400 });
    throw e;
  }
}
