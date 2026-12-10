import { notFound } from "next/navigation";
import { Bot, History, Rss, ScrollText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { PipelineProgress } from "@/components/pipeline/pipeline-progress";
import { RunCycleButton } from "@/components/pipeline/run-cycle-button";
import { currentCampaign } from "@/lib/current-campaign";
import { currentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { feedsFor, recentAudit, recentRuns } from "@/lib/queries/pipeline";
import { DEMO_MODE } from "@/lib/env";
import { aiStatus } from "@/lib/ai";
import { AddFeed } from "./add-feed";

export const dynamic = "force-dynamic";

const fmt = (d: Date | string | null, tz: string) =>
  d ? new Intl.DateTimeFormat("en-IN", { timeZone: tz, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(d)) : "·";

function duration(a: string | null, b: string | null) {
  if (!a || !b) return "·";
  const s = Math.round((+new Date(b) - +new Date(a)) / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

export default async function AdminPage() {
  const user = await currentUser();
  if (!user || !can(user.role, "pipeline.run")) notFound();
  const c = await currentCampaign();
  const ai = aiStatus();
  const canConfig = can(user.role, "config.manage");
  const [runs, feeds, audit] = await Promise.all([recentRuns(c.id, 12), feedsFor(c.id), recentAudit(c.id, 20)]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Admin · {c.state}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Tonight&apos;s cycle</h1>
          <p className="max-w-2xl text-sm text-muted">
            Reads tonight&apos;s news and field reports, places each item in a seat, sorts it by topic, ranks the issues, looks 3 to 5 days ahead and drafts
            the morning briefs. It stops there: an analyst checks every line and the point person approves before anything is sent.
          </p>
          {DEMO_MODE && (
            <p className="mt-1 text-xs text-muted">
              Demo mode: the news comes from the sample feed file and each step is slowed to a few seconds so you can follow it. No AI keys are used.
            </p>
          )}
        </div>
        <RunCycleButton />
      </section>

      <Card data-testid="ai-status" data-provider={ai.provider}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="size-4" aria-hidden /> AI writer
            <Badge variant={ai.provider === "claude" ? "gold" : "outline"}>{ai.provider === "claude" ? ai.model : "Sample writer"}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-1 text-sm text-muted">
          <p>{ai.why}</p>
          <p>
            Prompts are plain text files in <code>src/lib/ai/prompts</code>. Every draft stores the model, the prompt version and a hash of its input, and
            is labelled AI drafted until a person checks it. Cost is an estimate from list prices.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <PipelineProgress initial={runs[0] ?? null} detailed />
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-4" aria-hidden /> Run history
            </CardTitle>
          </CardHeader>
          {runs.length === 0 ? (
            <EmptyState icon={History} title="No runs yet" hint="Press Run tonight's cycle, or run pnpm pipeline:run." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-4 py-2">Brief for</th>
                    <th className="px-4 py-2">Started</th>
                    <th className="px-4 py-2">Took</th>
                    <th className="px-4 py-2">By</th>
                    <th className="px-4 py-2">AI</th>
                    <th className="px-4 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {runs.map((r) => (
                    <tr key={r.id}>
                      <td className="tabular px-4 py-2 font-semibold">{r.run_date}</td>
                      <td className="tabular px-4 py-2 text-muted">{fmt(r.started_at ?? r.created_at, c.timezone)}</td>
                      <td className="tabular px-4 py-2 text-muted">{duration(r.started_at, r.finished_at)}</td>
                      <td className="px-4 py-2 text-muted">{r.trigger === "cli" ? "Command line" : (r.started_by ?? "Admin")}</td>
                      <td className="px-4 py-2 text-muted">
                        {r.provider}
                        {r.tokens_used > 0 ? ` · ${r.tokens_used.toLocaleString("en-IN")} tokens` : ""}
                        {r.tokens_used > 0 ? <span data-testid="run-cost"> · about ${r.cost_usd.toFixed(2)}</span> : ""}
                      </td>
                      <td className="px-4 py-2">
                        <Badge variant={r.status === "succeeded" ? "ok" : r.status === "failed" ? "bad" : "warn"}>{r.status}</Badge>
                        {r.error && <div className="mt-1 text-xs text-bad">{r.error}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Rss className="size-4" aria-hidden /> News feeds
              </CardTitle>
              {!canConfig && <Badge variant="outline">Read only</Badge>}
            </CardHeader>
            <ul className="divide-y divide-line text-sm">
              {feeds.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-2">
                  <div className="min-w-0">
                    <div className="font-semibold">{f.name}</div>
                    <div className="truncate text-xs text-muted">{f.url}</div>
                  </div>
                  <Badge variant={f.enabled ? "ok" : "outline"}>{f.enabled ? "On" : "Off"}</Badge>
                </li>
              ))}
              {feeds.length === 0 && <li className="px-4 py-3 text-muted">No feeds.</li>}
            </ul>
            <p className="border-t border-line px-4 py-2 text-xs text-muted">Public news and the party&apos;s own field reports only. No private groups, no bought data.</p>
            {canConfig && <AddFeed languages={c.languages.map((code) => ({ code, name: c.language_names[code] ?? code }))} />}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ScrollText className="size-4" aria-hidden /> Audit log
              </CardTitle>
            </CardHeader>
            <ul className="divide-y divide-line text-sm">
              {audit.map((a) => (
                <li key={a.id} className="flex items-baseline justify-between gap-3 px-4 py-2">
                  <span>
                    <span className="font-semibold">{a.user ?? "System"}</span> <span className="text-muted">({a.role ?? "·"})</span> {a.action}
                  </span>
                  <span className="tabular shrink-0 text-xs text-muted">{fmt(a.at, c.timezone)}</span>
                </li>
              ))}
              {audit.length === 0 && <li className="px-4 py-3 text-muted">Nothing recorded yet.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
