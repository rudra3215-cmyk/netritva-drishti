import { NextResponse } from "next/server";
import { z } from "zod";
import { ForbiddenError } from "@/lib/auth/session";
import { actorFor } from "@/lib/briefs/actor";
import { BriefError, decide } from "@/lib/briefs/service";

const body = z.object({ action: z.enum(["approve", "send_back"]), note: z.string().max(500).optional() });

/**
 * Approve or send back a brief. The approval view uses the same service, and
 * this route exists so the rule is enforced for any client, not just our screen
 * (BRIEF.md rule 3: a line without a source cannot be approved).
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const actor = await actorFor("brief.approve");
    const input = body.parse(await req.json());
    await decide(actor, z.uuid().parse(id), input.action, input.note);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ForbiddenError) return NextResponse.json({ ok: false, error: "Your role cannot approve briefs." }, { status: 403 });
    if (e instanceof BriefError) return NextResponse.json({ ok: false, error: e.message, problems: e.problems }, { status: e.status });
    if (e instanceof z.ZodError) return NextResponse.json({ ok: false, error: "Invalid request", issues: e.issues }, { status: 400 });
    console.error(e);
    return NextResponse.json({ ok: false, error: "Server error" }, { status: 500 });
  }
}
