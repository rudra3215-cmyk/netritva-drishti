import { notFound } from "next/navigation";
import { z } from "zod";
import { BriefDocument } from "@/components/briefs/brief-document";
import { currentUser } from "@/lib/auth/session";
import { briefPayload, briefWithLines, sourceTitleMap } from "@/lib/briefs/service";
import { watermarkText } from "@/lib/briefs/rules";
import { getCampaignConfig } from "@/lib/campaign";
import { Logo, NetritvaLogo } from "@/components/brand/logo";
import { CREDIT_LINE } from "@/components/brand/credit";

export const dynamic = "force-dynamic";

/** Paper layout, also used to render the PDF. Watermarked for whoever is signed in. */
export default async function PrintBrief({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [b, user] = await Promise.all([briefWithLines(id), currentUser()]);
  if (!b || !user) notFound();
  const c = getCampaignConfig(b.campaign_id);
  const payload = briefPayload(b, await sourceTitleMap([...new Set(b.lines.flatMap((l) => l.source_ids))]));
  const wm = watermarkText(user.name ?? "Reader", new Date(), c.timezone);
  const approved = b.status === "approved" || b.status === "sent";
  return (
    <main className="light min-h-screen bg-bg py-8 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 16mm; } @media print { html, body { background: white !important; } }`}</style>
      <article className="relative mx-auto max-w-[180mm] overflow-hidden bg-surface-1 p-10 text-fg print:p-0">
        {/* Paper cover (BRAND_BRIEF.md 4.7): the ink lockup top left, the state and status on the right. */}
        <header className="mb-6 flex items-start justify-between gap-6">
          <Logo kind="lockup" tone="ink" width={180} />
          <div className="text-right">
            <p className="text-[8pt] font-bold uppercase tracking-[0.08em] text-fg-2">Drishti · 7 am brief</p>
            <p className="mt-1 text-[9pt] font-medium text-fg-2">
              {c.state} · {approved ? "Approved" : "Not approved: draft only"}
            </p>
          </div>
        </header>
        <BriefDocument payload={payload} watermark={wm} variant="print" />
        {/* Footer recipe (BRAND_BRIEF.md 3.4): one rule across the text width, labels under it, title left and date right. */}
        <footer className="relative mt-8 border-t border-fg pt-2">
          <div className="flex items-baseline justify-between gap-6 text-[8pt] font-bold uppercase tracking-[0.08em] text-fg-2">
            <span>{payload.title}</span>
            <span className="tabular-nums">{payload.date}</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-6">
            <p className="text-[8pt] font-medium text-fg-2">{CREDIT_LINE}</p>
            <NetritvaLogo kind="wordmark" tone="ink" width={96} />
          </div>
        </footer>
      </article>
    </main>
  );
}
