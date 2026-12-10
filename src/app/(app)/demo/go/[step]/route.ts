import { NextResponse, type NextRequest } from "next/server";
import { currentCampaign } from "@/lib/current-campaign";
import { currentUser } from "@/lib/auth/session";
import { demoHref } from "@/lib/demo/resolve";

export const dynamic = "force-dynamic";

/** Opens step N of the demo story on the real screen, with tonight's data. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ step: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url));
  const n = Number((await params).step);
  const c = await currentCampaign();
  const href = Number.isInteger(n) ? await demoHref(c.id, n) : "/demo";
  return NextResponse.redirect(new URL(href, req.url));
}
