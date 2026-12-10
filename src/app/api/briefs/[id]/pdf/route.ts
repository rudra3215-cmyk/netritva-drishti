import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { writeAudit } from "@/lib/audit";
import { db } from "@/db";
import { briefs } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Renders the print page in headless Chromium and returns it as a PDF.
 * Chromium shapes Devanagari properly, which PDF libraries mostly do not.
 * The reader's own session cookie is passed through, so the watermark names them.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Sign in" }, { status: 401 });
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [b] = await db.select({ id: briefs.id, campaign_id: briefs.campaign_id, date: briefs.brief_date }).from(briefs).where(eq(briefs.id, id));
  if (!b) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { chromium } = await import("playwright-core");
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
  } catch (e) {
    console.error(JSON.stringify({ msg: "pdf: chromium did not start", error: String(e) }));
    return NextResponse.json(
      { error: "PDF export needs Chromium. Run: pnpm exec playwright install chromium. Or open the print page and use Print, Save as PDF.", print_url: `/print/briefs/${id}` },
      { status: 503 },
    );
  }
  try {
    // Open the print page on this server directly. Behind a host's proxy the
    // request's own origin is the bind address (0.0.0.0:PORT), which the
    // browser cannot reach. Forward the reader's cookies and protocol so the
    // print page sees the same signed-in reader.
    const origin = `http://127.0.0.1:${process.env.PORT || 3000}`;
    const context = await browser.newContext({
      extraHTTPHeaders: {
        cookie: req.headers.get("cookie") ?? "",
        "x-forwarded-proto": req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", ""),
        "x-forwarded-host": req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "",
      },
    });
    const page = await context.newPage();
    await page.goto(`${origin}/print/briefs/${id}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ format: "A4", printBackground: true, margin: { top: "16mm", bottom: "16mm", left: "16mm", right: "16mm" } });
    await writeAudit({ actor: { id: session.user.id, role: session.user.role }, campaignId: b.campaign_id, action: "brief.export_pdf", objectType: "brief", objectId: id });
    return new NextResponse(new Uint8Array(pdf), {
      headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="drishti-brief-${b.date}.pdf"`, "cache-control": "no-store" },
    });
  } catch (e) {
    // Never a bare 500: say what broke and point to the print page, which
    // prints the same watermarked brief from the reader's own browser.
    const detail = String(e).split("\n")[0]?.slice(0, 300);
    console.error(JSON.stringify({ msg: "pdf: render failed", error: String(e) }));
    return NextResponse.json(
      { error: "The PDF could not be made on the server. Open the print page and use Print, Save as PDF.", detail, print_url: `/print/briefs/${id}` },
      { status: 503 },
    );
  } finally {
    await browser.close();
  }
}
