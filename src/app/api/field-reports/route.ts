import { NextResponse } from "next/server";
import { z } from "zod";
import { ForbiddenError } from "@/lib/auth/session";
import { actorFor } from "@/lib/briefs/actor";
import { FieldError, submitFieldReport } from "@/lib/field/service";
import { saveDataUrl, UploadError } from "@/lib/uploads";

const body = z.object({
  client_ref: z.uuid(),
  booth_id: z.uuid(),
  text: z.string().min(3).max(2000),
  tags: z.array(z.string().max(40)).max(6).default([]),
  photo: z.string().max(3_500_000).nullish(),
  written_at: z.iso.datetime().optional(),
});

/** The field form posts here, straight away when online or later from its offline queue. */
export async function POST(req: Request) {
  try {
    const actor = await actorFor("field.report");
    const b = body.parse(await req.json());
    const photo_url = b.photo ? await saveDataUrl(b.photo, "field") : null;
    const r = await submitFieldReport(actor, { ...b, photo_url, written_at: b.written_at ? new Date(b.written_at) : undefined });
    return NextResponse.json({ ok: true, ...r }, { status: r.duplicate ? 200 : 201 });
  } catch (e) {
    if (e instanceof ForbiddenError) return NextResponse.json({ ok: false, error: "Your role cannot file field reports." }, { status: 403 });
    if (e instanceof FieldError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
    if (e instanceof UploadError) return NextResponse.json({ ok: false, error: e.message }, { status: 422 });
    if (e instanceof z.ZodError) return NextResponse.json({ ok: false, error: "The report is missing something." }, { status: 400 });
    throw e;
  }
}
