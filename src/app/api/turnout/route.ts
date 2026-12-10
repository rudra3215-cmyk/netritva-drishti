import { NextResponse } from "next/server";
import { z } from "zod";
import { ForbiddenError } from "@/lib/auth/session";
import { actorFor } from "@/lib/briefs/actor";
import { FieldError, submitTurnout } from "@/lib/field/service";

const body = z.object({ booth_id: z.uuid(), slot: z.string(), votes_polled: z.number().int().min(0) });

export async function POST(req: Request) {
  try {
    const actor = await actorFor("turnout.report");
    const r = await submitTurnout(actor, body.parse(await req.json()));
    return NextResponse.json({ ok: true, ...r }, { status: 201 });
  } catch (e) {
    if (e instanceof ForbiddenError) return NextResponse.json({ ok: false, error: "Your role cannot report turnout." }, { status: 403 });
    if (e instanceof FieldError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
    if (e instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Check the booth, time and number." }, { status: 400 });
    throw e;
  }
}
