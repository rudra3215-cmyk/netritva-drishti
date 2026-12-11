import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { notFound } from "next/navigation";
import { z } from "zod";
import { BatteryFull, FileDown, Pencil, Signal, Wifi } from "lucide-react";
import { Button } from "@/components/ui-premium/button";
import { Card, CardHeader } from "@/components/ui-premium/card";
import { BriefStatusBadge } from "@/components/briefs/status-badge";
import { BriefDocument, type BriefPayload } from "@/components/briefs/brief-document";
import { currentUser } from "@/lib/auth/session";
import { ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { briefPayload, briefWithLines, outboxFor, recipientsFor, sourceTitleMap } from "@/lib/briefs/service";
import { watermarkText } from "@/lib/briefs/rules";
import { getCampaignConfig } from "@/lib/campaign";
import { ReaderPicker } from "./reader-picker";

export const dynamic = "force-dynamic";

export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reader?: string }>;
}) {
  const { id } = await params;
  const { reader: readerId } = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();
  const [b, user] = await Promise.all([briefWithLines(id), currentUser()]);
  if (!b || !user) notFound();
  const c = getCampaignConfig(b.campaign_id);
  const [readers, sent] = await Promise.all([recipientsFor(b), outboxFor(b.id)]);
  const reader = readers.find((r) => r.id === readerId) ??
    readers[0] ?? { id: user.id, name: user.name ?? "You", role: user.role as Role };
  const sentCopy = sent.find((o) => o.reader === reader.name);
  const watermark = sentCopy?.watermark ?? watermarkText(reader.name, new Date(), c.timezone);
  const payload: BriefPayload = briefPayload(
    b,
    await sourceTitleMap([...new Set(b.lines.flatMap((l) => l.source_ids))]),
  );
  const fmt = (d: Date) =>
    new Intl.DateTimeFormat("en-IN", {
      timeZone: c.timezone,
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-label text-fg-3">Preview · as the reader sees it</p>
          <h1 className="font-display text-display-sm">{payload.title}</h1>
          <div className="flex items-center gap-2 text-body-sm text-fg-2">
            <BriefStatusBadge status={b.status} /> 7 am brief for {b.brief_date}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" asChild>
            <Link href={`/briefs/${b.id}`}>
              <Pencil /> Open in editor
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <a href={`/api/briefs/${b.id}/pdf`} download>
              <FileDown /> Export PDF
            </a>
          </Button>
        </div>
      </header>

      {!["approved", "sent"].includes(b.status) && (
        <p role="note" className="border border-amber/40 bg-amber/10 p-4 text-body-sm">
          Not approved yet. This is how it will look; it cannot be sent until the point person approves it.
        </p>
      )}

      <div className="grid items-start gap-10 lg:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-4">
          <ReaderPicker
            readers={readers.map((r) => ({ id: r.id, label: `${r.name} (${ROLE_LABELS[r.role].en})` }))}
            value={reader.id}
          />
          {/* Phone mock: a generic chat look, not any app's branding. */}
          <div
            className="dark relative w-[360px] max-w-full animate-float-in bg-black p-[10px] border border-line-strong"
            data-testid="phone-preview"
          >
            <div className="relative overflow-hidden bg-[var(--chat-bg)]">
              {/* Status bar and notch */}
              <div className="relative flex h-9 items-center justify-between bg-[var(--chat-header)] px-7 text-[12px] font-semibold text-fg">
                <span className="tabular-nums">
                  {sentCopy ? fmt(sentCopy.at).split(", ").pop() : "07:00"}
                </span>
                <span
                  className="absolute left-1/2 top-2 h-[22px] w-[96px] -translate-x-1/2 bg-black"
                  aria-hidden
                />
                <span
                  className="flex items-center gap-1 text-fg [&_svg]:size-3.5 [&_svg]:stroke-[2]"
                  aria-hidden
                >
                  <Signal />
                  <Wifi />
                  <BatteryFull />
                </span>
              </div>
              <div className="flex items-center gap-3 bg-[var(--chat-header)] px-4 pb-3 pt-1 text-fg">
                <span className="size-9 shrink-0 overflow-hidden rounded-full">
                  <Logo kind="monogram" width={36} decorative />
                </span>
                <div className="leading-tight">
                  <p className="text-[15px] font-semibold">Netritva Drishti</p>
                  <p className="text-[12px] text-fg-2">Brief for {reader.name}</p>
                </div>
              </div>
              <div
                className="h-[600px] overflow-y-auto bg-[var(--chat-bg)] px-3 py-4 text-fg"
                tabIndex={0}
                role="region"
                aria-label="Chat with the brief"
              >
                <p className="mx-auto mb-3 w-fit bg-[var(--chat-header)] px-2.5 py-1 text-[11px] text-fg-2">
                  Today
                </p>
                <div className="relative ml-auto max-w-[92%] overflow-hidden bg-[var(--chat-bubble)] px-3 pb-1.5 pt-2.5">
                  <BriefDocument payload={payload} watermark={watermark} variant="phone" />
                  <p className="mt-1 text-right text-[11px] text-fg-2">
                    {sentCopy ? fmt(sentCopy.at) : "07:00"} ✓✓
                  </p>
                </div>
              </div>
              <div className="flex justify-center bg-[var(--chat-bg)] pb-2 pt-1" aria-hidden>
                <span className="h-1 w-28 bg-white/40" />
              </div>
            </div>
          </div>
          <p
            className="max-w-[360px] text-center text-label font-normal text-fg-3"
            data-testid="watermark-text"
          >
            {watermark}
          </p>
        </div>

        <Card>
          <CardHeader
            label="Outbox"
            action={
              <span className="text-label font-normal text-fg-3">Prototype: nothing leaves the system</span>
            }
          />
          {sent.length === 0 ? (
            <div className="px-5 pb-5 text-body-sm text-fg-2">
              <p>Not sent yet. Once approved, the 7 am send writes one watermarked copy per reader here:</p>
              <ul className="mt-2 list-disc pl-5">
                {readers.map((r) => (
                  <li key={r.id}>
                    {r.name}{" "}
                    <span className="text-label font-normal text-fg-3">({ROLE_LABELS[r.role].en})</span>
                  </li>
                ))}
                {readers.length === 0 && <li>No readers are assigned to this seat.</li>}
              </ul>
            </div>
          ) : (
            <table className="w-full text-body-sm" aria-label="Outbox">
              <thead className="bg-surface-2 text-left text-label text-fg-3">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Reader</th>
                  <th className="px-5 py-2.5 font-medium">Watermark</th>
                  <th className="px-5 py-2.5 font-medium">Queued</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sent.map((o) => (
                  <tr key={o.id} className="h-11 transition-colors hover:bg-surface-2">
                    <td className="px-5 py-2 font-medium">
                      {o.reader}{" "}
                      <span className="text-label font-normal text-fg-3">
                        {o.role ? ROLE_LABELS[o.role].en : ""}
                      </span>
                    </td>
                    <td className="px-5 py-2 text-label font-normal text-fg-2">{o.watermark}</td>
                    <td className="px-5 py-2 text-label font-normal tabular-nums text-fg-2">{fmt(o.at)}</td>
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
