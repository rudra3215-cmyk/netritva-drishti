import { notFound } from "next/navigation";
import { z } from "zod";
import { BriefDocument } from "@/components/briefs/brief-document";
import { currentUser } from "@/lib/auth/session";
import { briefPayload, briefWithLines, sourceTitleMap } from "@/lib/briefs/service";
import { watermarkText } from "@/lib/briefs/rules";
import { getCampaignConfig } from "@/lib/campaign";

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
  return (
    <main className="min-h-screen bg-[#f0eee2] py-8 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 16mm; } @media print { html, body { background: #fff !important; } }`}</style>
      <article className="relative mx-auto max-w-[180mm] overflow-hidden bg-white p-10 text-[#1e1e1e] shadow print:p-0 print:shadow-none">
        <header className="mb-4 flex items-center justify-between border-b-2 border-[#cb2525] pb-2">
          <span className="text-[10pt] font-extrabold tracking-wide">
            Netritva Drishti <span className="deva font-semibold text-[#555]">नेतृत्व दृष्टि</span>
          </span>
          <span className="text-[9pt] text-[#555]">
            {c.state} · {b.status === "approved" || b.status === "sent" ? "Approved" : "Not approved: draft only"}
          </span>
        </header>
        <BriefDocument payload={payload} watermark={wm} variant="print" />
      </article>
    </main>
  );
}
