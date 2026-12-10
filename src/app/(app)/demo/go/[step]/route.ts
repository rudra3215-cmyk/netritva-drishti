import { NextResponse, type NextRequest } from "next/server";
import { currentCampaign } from "@/lib/current-campaign";
import { currentUser } from "@/lib/auth/session";
import { demoHref } from "@/lib/demo/resolve";

export const dynamic = "force-dynamic";

/**
 * A relative Location header. Behind a host's proxy (Render, Railway) req.url
 * carries the server's bind address (0.0.0.0:PORT), not the public one.
 */
function go(href: string) {
  return new NextResponse(null, { status: 307, headers: { Location: href } });
}

/** Opens step N of the demo story on the real screen, with tonight's data. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ step: string }> }) {
  const user = await currentUser();
  if (!user) return go("/login");
  const n = Number((await params).step);
  const c = await currentCampaign();
  const href = Number.isInteger(n) ? await demoHref(c.id, n) : "/demo";
  return go(href);
}
