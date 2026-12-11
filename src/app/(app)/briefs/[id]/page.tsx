import { notFound } from "next/navigation";
import { z } from "zod";
import { currentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { briefHistory, briefWithLines, candidateSources, SECTION_LABELS } from "@/lib/briefs/service";
import { BRIEF_SECTIONS } from "@/lib/ai/types";
import { getCampaignConfig } from "@/lib/campaign";
import { BriefEditor, type EditorSource } from "./editor";

export const dynamic = "force-dynamic";

export default async function BriefPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [b, user] = await Promise.all([briefWithLines(id), currentUser()]);
  if (!b || !user) notFound();
  const [cands, history] = await Promise.all([candidateSources(b), briefHistory(b.id)]);
  const c = getCampaignConfig(b.campaign_id);

  const sources: EditorSource[] = cands.map((s) => ({
    id: s.id,
    title: s.title,
    outlet: s.outlet ?? (s.type === "field_report" ? "Field report" : s.type),
    type: s.type,
    language: s.language,
    published_at: s.published_at.toISOString(),
    url: s.is_sample ? null : s.url,
    is_sample: s.is_sample,
    excerpt: s.raw_text.slice(0, 220),
  }));

  return (
    <BriefEditor
      brief={{
        id: b.id,
        date: b.brief_date,
        status: b.status,
        title: b.seat ? `${b.seat.number} ${b.seat.name}` : `Statewide · ${c.state}`,
        seatNumber: b.seat?.number ?? null,
        sentBackNote: b.sent_back_note,
        approver: b.approver,
        approvedAt: b.approved_at?.toISOString() ?? null,
      }}
      sections={BRIEF_SECTIONS.map((s) => ({
        key: s,
        label: SECTION_LABELS[s].en,
        labelHi: SECTION_LABELS[s].hi,
      }))}
      lines={b.lines.map((l) => ({
        id: l.id,
        section: l.section,
        text: l.text,
        language: l.language,
        ai_drafted: l.ai_drafted,
        needs_native_review: l.needs_native_review,
        source_ids: l.source_ids,
        checked_at: l.checked_at?.toISOString() ?? null,
        checker: l.checker,
        history:
          (l.edit_history as { at: string; by: string; action: string; before?: string; after?: string }[]) ??
          [],
      }))}
      sources={sources}
      history={history.map((h) => ({
        id: h.id,
        at: h.at.toISOString(),
        action: h.action,
        user: h.user ?? "System",
        role: h.role,
      }))}
      perms={{
        edit: can(user.role, "brief.edit"),
        check: can(user.role, "brief.check_line"),
        submit: can(user.role, "brief.submit"),
        approve: can(user.role, "brief.approve"),
      }}
      timeZone={c.timezone}
    />
  );
}
