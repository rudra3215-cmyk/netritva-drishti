import { Clapperboard, Stamp } from "lucide-react";
import { Card } from "@/components/ui-premium/card";
import { CountUp } from "@/components/ui-premium/stat";
import { EmptyState } from "@/components/empty-state";
import { currentCampaign } from "@/lib/current-campaign";
import { currentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { briefPreviewLines, briefSummaries } from "@/lib/queries/briefs";
import { BRIEF_SECTIONS } from "@/lib/ai/types";
import { ApprovalList } from "./approval-card";
import { FilmCardView } from "../films/film-board";
import { filmBoard } from "@/lib/queries/content";
import { istDate } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage() {
  const c = await currentCampaign();
  const user = await currentUser();
  const canDecide = !!user && can(user.role, "brief.approve");
  const [waiting, approved] = await Promise.all([briefSummaries(c.id, { statuses: ["checked"] }), briefSummaries(c.id, { statuses: ["approved"] })]);
  const canFilm = !!user && can(user.role, "film.approve");
  const today = istDate();
  const filmsWaiting = (await filmBoard(c.id)).filter((f) => f.status === "edited" && !f.approved_at);
  const previews = await briefPreviewLines([...waiting, ...approved].map((b) => b.id));
  const linesFor = (id: string) =>
    previews
      .filter((p) => p.brief_id === id)
      .sort((a, b) => BRIEF_SECTIONS.indexOf(a.section) - BRIEF_SECTIONS.indexOf(b.section) || a.position - b.position)
      .map((p) => ({ section: p.section, text: p.text, sources: p.sources }));

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <header className="flex flex-col gap-2 animate-enter">
        <div className="flex items-center justify-between gap-3">
          <p className="text-label text-fg-3">Approvals · {c.state}</p>
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-surface-1 px-3 text-label text-fg-2" aria-live="polite">
            <span className="font-display text-body-sm font-extrabold tabular-nums text-fg">
              <CountUp value={waiting.length} />
            </span>
            left today
          </span>
        </div>
        <h1 className="font-display text-display-sm">Waiting for you</h1>
        <p className="text-body text-fg-2">
          Every line here was checked by an analyst against its sources. Approve, or send it back with a note. Nothing is sent until it is approved.
        </p>
        {!canDecide && <p className="text-body-sm text-amber-fg">Your role can read this list but only the point person can approve.</p>}
      </header>

      <section aria-label="Briefs waiting for approval" className="flex flex-col gap-4">
        <h2 className="font-sans text-label text-fg-3">Briefs · {waiting.length}</h2>
        {waiting.length === 0 ? (
          <Card>
            <EmptyState icon={Stamp} title="Nothing waiting" hint="Briefs appear here when an analyst sends them for approval." />
          </Card>
        ) : (
          <ApprovalList items={waiting.map((b) => ({ brief: b, lines: linesFor(b.id) }))} canDecide={canDecide} mode="decide" />
        )}
      </section>

      {approved.length > 0 && (
        <section aria-label="Approved, ready to send" className="flex flex-col gap-4">
          <h2 className="font-sans text-label text-fg-3">Approved, ready for the 7 am send · {approved.length}</h2>
          <ApprovalList items={approved.map((b) => ({ brief: b, lines: linesFor(b.id) }))} canDecide={canDecide} mode="send" />
        </section>
      )}

      <section aria-label="Films waiting" className="flex flex-col gap-3">
        <h2 className="font-sans text-label text-fg-3">Films · {filmsWaiting.length}</h2>
        {filmsWaiting.length === 0 ? (
          <Card>
            <EmptyState icon={Clapperboard} title="No films waiting" hint="Edited films appear here before they go to the MCMC." />
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filmsWaiting.map((f) => (
              <FilmCardView key={f.id} f={f} screens={[]} today={today} leadDays={c.mcmc_lead_days} can={{ edit: false, approve: canFilm, mcmc: false, schedule: false }} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
