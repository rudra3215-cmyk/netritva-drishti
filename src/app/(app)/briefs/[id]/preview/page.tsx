import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { FileDown, Inbox, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { BriefStatusBadge } from "@/components/briefs/status-badge";
import { BriefDocument, type BriefPayload } from "@/components/briefs/brief-document";
import { currentUser } from "@/lib/auth/session";
import { ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { briefPayload, briefWithLines, outboxFor, recipientsFor, sourceTitleMap } from "@/lib/briefs/service";
import { watermarkText } from "@/lib/briefs/rules";
import { getCampaignConfig } from "@/lib/campaign";
import { ReaderPicker } from "./reader-picker";

export const dynamic = "force-dynamic";

export default async function PreviewPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ reader?: string }> }) {
  const { id } = await params;
  const { reader: readerId } = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();
  const [b, user] = await Promise.all([briefWithLines(id), currentUser()]);
  if (!b || !user) notFound();
  const c = getCampaignConfig(b.campaign_id);
  const [readers, sent] = await Promise.all([recipientsFor(b), outboxFor(b.id)]);
  const reader = readers.find((r) => r.id === readerId) ?? readers[0] ?? { id: user.id, name: user.name ?? "You", role: user.role as Role };
  const sentCopy = sent.find((o) => o.reader === reader.name);
  const watermark = sentCopy?.watermark ?? watermarkText(reader.name, new Date(), c.timezone);
  const payload: BriefPayload = briefPayload(b, await sourceTitleMap([...new Set(b.lines.flatMap((l) => l.source_ids))]));
  const fmt = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: c.timezone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Preview · as the reader sees it</p>
          <h1 className="text-3xl font-extrabold tracking-tight">{payload.title}</h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-muted">
            <BriefStatusBadge status={b.status} /> 7 am brief for {b.brief_date}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={`/briefs/${b.id}`}>
              <Pencil /> Open in editor
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <a href={`/api/briefs/${b.id}/pdf`} download>
              <FileDown /> Export PDF
            </a>
          </Button>
        </div>
      </section>

      {!["approved", "sent"].includes(b.status) && (
        <p role="note" className="rounded-md border border-warn/50 bg-warn/10 p-3 text-sm">
          Not approved yet. This is how it will look; it cannot be sent until the point person approves it.
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-3">
          <ReaderPicker readers={readers.map((r) => ({ id: r.id, label: `${r.name} (${ROLE_LABELS[r.role].en})` }))} value={reader.id} />
          {/* Phone mock: a generic chat look, not any app's branding. */}
          <div className="w-[340px] rounded-[2.5rem] border-[10px] border-abyss bg-abyss shadow-2xl" data-testid="phone-preview">
            <div className="overflow-hidden rounded-[1.8rem]">
              <div className="flex items-center gap-2 bg-[var(--chat-header)] px-4 py-3 text-white">
                <div className="grid size-8 place-items-center rounded-full bg-brand text-xs font-bold">ND</div>
                <div>
                  <p className="text-sm font-semibold leading-tight">Netritva Drishti</p>
                  <p className="text-[10px] opacity-70">Brief for {reader.name}</p>
                </div>
              </div>
              <div className="light h-[560px] overflow-y-auto bg-[var(--chat-bg)] p-3 text-fg" tabIndex={0} role="region" aria-label="Chat with the brief">
                <div className="relative ml-auto max-w-[95%] overflow-hidden rounded-lg rounded-tr-none bg-[var(--chat-bubble)] p-3 shadow">
                  <BriefDocument payload={payload} watermark={watermark} variant="phone" />
                  <p className="mt-1 text-right text-[10px] text-fg-2">{sentCopy ? fmt(sentCopy.at) : "07:00"} ✓✓</p>
                </div>
              </div>
            </div>
          </div>
          <p className="max-w-[340px] text-center text-xs text-muted" data-testid="watermark-text">
            {watermark}
          </p>
        </div>

        <Card className="self-start">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Inbox className="size-4" aria-hidden /> Outbox
            </CardTitle>
            <span className="text-xs text-muted">Prototype: nothing leaves the system</span>
          </CardHeader>
          {sent.length === 0 ? (
            <div className="p-4 text-sm text-muted">
              <p>Not sent yet. Once approved, the 7 am send writes one watermarked copy per reader here:</p>
              <ul className="mt-2 list-disc pl-5">
                {readers.map((r) => (
                  <li key={r.id}>
                    {r.name} <span className="text-xs">({ROLE_LABELS[r.role].en})</span>
                  </li>
                ))}
                {readers.length === 0 && <li>No readers are assigned to this seat.</li>}
              </ul>
            </div>
          ) : (
            <table className="w-full text-sm" aria-label="Outbox">
              <thead className="text-left text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-2">Reader</th>
                  <th className="px-4 py-2">Watermark</th>
                  <th className="px-4 py-2">Queued</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sent.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-2 font-semibold">
                      {o.reader} <span className="text-xs font-normal text-muted">{o.role ? ROLE_LABELS[o.role].en : ""}</span>
                    </td>
                    <td className="px-4 py-2 text-xs text-muted">{o.watermark}</td>
                    <td className="tabular px-4 py-2 text-xs text-muted">{fmt(o.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
