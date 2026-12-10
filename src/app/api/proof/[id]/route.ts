import { eq } from "drizzle-orm";
import { db } from "@/db";
import { art } from "@/styles/tokens";
import { films, screenPlays, screens } from "@/db/schema";
import { currentUser } from "@/lib/auth/session";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/**
 * Placeholder proof-of-play photo for sample plays, drawn here as SVG: a screen on a
 * pole showing the film title, with the time stamp a vendor's photo would carry.
 * No stock photos and no people.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const [p] = await db
    .select({ title: films.title, label: screens.location_label, date: screenPlays.play_date, slot: screenPlays.slot })
    .from(screenPlays)
    .innerJoin(films, eq(films.id, screenPlays.film_id))
    .innerJoin(screens, eq(screens.id, screenPlays.screen_id))
    .where(eq(screenPlays.id, id));
  if (!p) return new Response("Not found", { status: 404 });
  const sky = p.slot === "evening" ? art.sky.evening : p.slot === "afternoon" ? art.sky.afternoon : art.sky.morning;
  const title = esc(p.title.length > 34 ? `${p.title.slice(0, 33)}…` : p.title);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
<rect width="320" height="200" fill="url(#g)"/>
<rect y="160" width="320" height="40" fill="${art.road}"/>
<rect x="40" y="168" width="240" height="4" fill="${art.lane}" opacity=".5"/>
<rect x="155" y="120" width="10" height="45" fill="${art.pole}"/>
<rect x="70" y="30" width="180" height="95" rx="4" fill="${art.frame}" stroke="${art.frameEdge}" stroke-width="3"/>
<rect x="78" y="38" width="164" height="79" fill="${art.screen}"/>
<text x="160" y="72" font-family="sans-serif" font-size="11" font-weight="700" fill="${art.white}" text-anchor="middle">${title}</text>
<text x="160" y="92" font-family="sans-serif" font-size="9" fill="${art.cream}" text-anchor="middle">Cleared film · 30 sec</text>
<rect x="6" y="6" width="150" height="16" fill="${art.shade}" opacity=".55"/>
<text x="10" y="18" font-family="monospace" font-size="10" fill="${art.white}">${esc(p.date)} ${esc(p.slot)}</text>
<text x="314" y="194" font-family="monospace" font-size="9" fill="${art.white}" text-anchor="end">${esc(p.label)} · SAMPLE PHOTO</text>
</svg>`;
  return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "private, max-age=86400" } });
}
