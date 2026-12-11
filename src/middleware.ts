import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { auth } from "@/auth";

const STATIC_PREFIX = "/_next/static/";

/**
 * Some hosts' edge proxies percent encode the brackets and parentheses in
 * chunk paths such as `/_next/static/chunks/app/(app)/seats/[number]/page.js`.
 * Next does not serve the encoded form, so every dynamic route lost its
 * script. Decode once and hand the plain path back to the static handler.
 */
function staticPath(req: NextRequest): URL | null {
  const raw = req.nextUrl.pathname;
  if (!raw.startsWith(STATIC_PREFIX) || !raw.includes("%")) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const url = new URL(decoded, req.url);
  if (!url.pathname.startsWith(STATIC_PREFIX) || decoded.includes("..")) return null;
  return url;
}

const authMiddleware = auth as unknown as (req: NextRequest, ev: NextFetchEvent) => Promise<Response | undefined>;

export default async function middleware(req: NextRequest, ev: NextFetchEvent) {
  const url = staticPath(req);
  if (url) return NextResponse.rewrite(url);
  if (req.nextUrl.pathname.startsWith(STATIC_PREFIX)) return NextResponse.next();
  return authMiddleware(req, ev);
}

export const config = {
  runtime: "nodejs",
  matcher: ["/((?!_next/image|favicon.ico|icons/|brand/|manifest.webmanifest|opengraph-image|robots.txt|fonts|placeholders|sw.js).*)"],
};
