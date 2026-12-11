import { notFound } from "next/navigation";
import { Bot, History, Rss, ScrollText } from "lucide-react";
import { Card, CardHeader } from "@/components/ui-premium/card";
import { StatusPill } from "@/components/ui-premium/status-pill";
import { Table, THead, Th, Td, Tr } from "@/components/ui-premium/table";
import { PageHeader, StatRow, StatTile } from "@/components/page-header";
import { Num } from "@/components/ui-premium/num";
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
  d
    ? new Intl.DateTimeFormat("en-IN", {
        timeZone: tz,
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(d))
    : "·";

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
  const [runs, feeds, audit] = await Promise.all([
    recentRuns(c.id, 12),
    feedsFor(c.id),
    recentAudit(c.id, 20),
  ]);

  const title = (Icon: typeof Bot, text: string) => (
    <h2 className="flex items-center gap-2 font-sans text-label text-fg-3">
      <Icon className="size-4" strokeWidth={1.75} aria-hidden /> {text}
    </h2>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={`Admin · ${c.state}`} title="Tonight's cycle" actions={<RunCycleButton />}>
        <p>
          Reads tonight&apos;s news and field reports, places each item in a seat, sorts it by topic, ranks
          the issues, looks 3 to 5 days ahead and drafts the morning briefs. It stops there: an analyst checks
          every line and the point person approves before anything is sent.
        </p>
        {DEMO_MODE && (
          <p className="mt-1 text-label text-fg-3">
            Demo mode: the news comes from the sample feed file and each step is slowed to a few seconds so
            you can follow it. No AI keys are used.
          </p>
        )}
      </PageHeader>
      <StatRow label="The cycle at a glance">
        <StatTile label="Recent runs">
          <Num value={runs.length} />
        </StatTile>
        <StatTile label="Succeeded">
          <Num value={runs.filter((r) => r.status === "succeeded").length} />
        </StatTile>
        <StatTile label="Failed">
          <Num value={runs.filter((r) => r.status === "failed").length} />
        </StatTile>
        <StatTile label="Feeds">
          <Num value={feeds.length} />
        </StatTile>
      </StatRow>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card className="[animation-delay:40ms]">
          <CardHeader>{title(History, "Progress")}</CardHeader>
          <div className="p-5 pt-3">
            <PipelineProgress initial={runs[0] ?? null} detailed />
          </div>
        </Card>

        <Card data-testid="ai-status" data-provider={ai.provider} className="[animation-delay:80ms]">
          <CardHeader
            action={
              <StatusPill status={ai.provider === "claude" ? "approved" : "draft"}>
                {ai.provider === "claude" ? ai.model : "Sample writer"}
              </StatusPill>
            }
          >
            {title(Bot, "AI writer")}
          </CardHeader>
          <div className="flex flex-col gap-2 p-5 pt-3 text-body-sm text-fg-2">
            <p>{ai.why}</p>
            <p>
              Prompts are plain text files in{" "}
              <code className="bg-surface-3 px-1 py-0.5 font-mono text-label text-fg">
                src/lib/ai/prompts
              </code>
              . Every draft stores the model, the prompt version and a hash of its input, and is labelled AI
              drafted until a person checks it. Cost is an estimate from list prices.
            </p>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <Card className="self-start overflow-hidden">
          <CardHeader>{title(History, "Run history")}</CardHeader>
          {runs.length === 0 ? (
            <EmptyState title="No runs yet" hint="Press Run tonight's cycle, or run pnpm pipeline:run." />
          ) : (
            <div className="mt-2 overflow-x-auto">
              <Table>
                <THead>
                  <tr>
                    <Th>Brief for</Th>
                    <Th>Started</Th>
                    <Th>Took</Th>
                    <Th>By</Th>
                    <Th>AI</Th>
                    <Th>Status</Th>
                  </tr>
                </THead>
                <tbody>
                  {runs.map((r) => (
                    <Tr key={r.id}>
                      <Td className="tabular font-semibold">{r.run_date}</Td>
                      <Td className="tabular whitespace-nowrap text-fg-2">
                        {fmt(r.started_at ?? r.created_at, c.timezone)}
                      </Td>
                      <Td className="tabular text-fg-2">{duration(r.started_at, r.finished_at)}</Td>
                      <Td className="text-fg-2">
                        {r.trigger === "cli" ? "Command line" : (r.started_by ?? "Admin")}
                      </Td>
                      <Td className="text-fg-2">
                        {r.provider}
                        {r.tokens_used > 0 ? ` · ${r.tokens_used.toLocaleString("en-IN")} tokens` : ""}
                        {r.tokens_used > 0 ? (
                          <span data-testid="run-cost"> · about ${r.cost_usd.toFixed(2)}</span>
                        ) : (
                          ""
                        )}
                      </Td>
                      <Td>
                        <StatusPill
                          status={
                            r.status === "succeeded"
                              ? "approved"
                              : r.status === "failed"
                                ? "behind"
                                : "review"
                          }
                        >
                          {r.status}
                        </StatusPill>
                        {r.error && <div className="mt-1 text-label text-accent">{r.error}</div>}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="overflow-hidden">
            <CardHeader action={!canConfig && <StatusPill status="draft">Read only</StatusPill>}>
              {title(Rss, "News feeds")}
            </CardHeader>
            <ul className="mt-2 divide-y divide-line border-t border-line text-body-sm">
              {feeds.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center justify-between gap-3 px-5 py-2.5 transition-colors hover:bg-surface-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-fg">{f.name}</div>
                    <div className="truncate text-label text-fg-3">{f.url}</div>
                  </div>
                  <StatusPill status={f.enabled ? "approved" : "draft"}>
                    {f.enabled ? "On" : "Off"}
                  </StatusPill>
                </li>
              ))}
              {feeds.length === 0 && <li className="px-5 py-3 text-fg-2">No feeds.</li>}
            </ul>
            <p className="border-t border-line px-5 py-3 text-label text-fg-3">
              Public news and the party&apos;s own field reports only. No private groups, no bought data.
            </p>
            {canConfig && (
              <AddFeed
                languages={c.languages.map((code) => ({ code, name: c.language_names[code] ?? code }))}
              />
            )}
          </Card>

          <Card className="overflow-hidden">
            <CardHeader>{title(ScrollText, "Audit log")}</CardHeader>
            <ul className="mt-2 divide-y divide-line border-t border-line text-body-sm">
              {audit.map((a) => (
                <li key={a.id} className="flex items-baseline justify-between gap-3 px-5 py-2.5">
                  <span className="text-fg-2">
                    <span className="font-semibold text-fg">{a.user ?? "System"}</span>{" "}
                    <span className="text-fg-3">({a.role ?? "·"})</span>{" "}
                    <code className="font-mono text-label text-fg">{a.action}</code>
                  </span>
                  <span className="tabular shrink-0 text-label text-fg-3">{fmt(a.at, c.timezone)}</span>
                </li>
              ))}
              {audit.length === 0 && <li className="px-5 py-3 text-fg-2">Nothing recorded yet.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
