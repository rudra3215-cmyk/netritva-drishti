import Link from "next/link";
import { Card } from "@/components/ui-premium/card";
import { StatusPill } from "@/components/ui-premium/status-pill";
import { PageHeader, StatRow, StatTile } from "@/components/page-header";
import { Num } from "@/components/ui-premium/num";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/empty-state";
import { currentCampaign } from "@/lib/current-campaign";
import { currentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { issuesWithMessages, messagesForIssue } from "@/lib/queries/content";
import { MessageGrid } from "./message-grid";

export const dynamic = "force-dynamic";

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ issue?: string }> }) {
  const c = await currentCampaign();
  const user = await currentUser();
  const { issue: asked } = await searchParams;
  const list = await issuesWithMessages(c.id);
  const selected = list.find((i) => i.id === asked) ?? list[0];
  const data = selected ? await messagesForIssue(selected.id) : null;
  const [me] = user
    ? await db.select({ languages: users.languages }).from(users).where(eq(users.id, user.id))
    : [];
  const languages = c.languages.map((code) => ({ code, name: c.language_names[code] ?? code }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`Message lab · ${c.state === "UP" ? "Uttar Pradesh" : c.state === "UK" ? "Uttarakhand" : c.state}`}
        title="What we say, in every language"
      >
        <p className="max-w-2xl">
          For each top issue the AI drafts speech points, a WhatsApp text and a 30 second film script in every
          campaign language. A draft in a local language stays marked for native review until someone who
          reads that language checks it.
        </p>
      </PageHeader>
      <StatRow label="Messages at a glance">
        <StatTile label="Issues with drafts">
          <Num value={list.length} />
        </StatTile>
        <StatTile label="Drafts">
          <Num value={list.reduce((n, i) => n + i.drafts, 0)} />
        </StatTile>
        <StatTile label="Checked">
          <Num value={list.reduce((n, i) => n + i.checked, 0)} />
        </StatTile>
        <StatTile label="Need native review">
          <Num value={list.reduce((n, i) => n + i.waiting, 0)} />
        </StatTile>
      </StatRow>

      {list.length === 0 || !selected || !data ? (
        <Card>
          <EmptyState title="No message drafts yet" hint="Drafts appear after tonight's cycle runs." />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <nav aria-label="Issues" className="flex flex-col gap-2">
            {list.map((i) => (
              <Link
                key={i.id}
                href={`/messages?issue=${i.id}`}
                aria-current={i.id === selected.id ? "page" : undefined}
                className={cn(
                  "flex flex-col gap-1 border px-3 py-2.5 transition-colors duration-[var(--dur-1)]",
                  i.id === selected.id
                    ? "border-line-strong bg-surface-2 bar-left [--bar:var(--red)]"
                    : "border-line bg-surface-1 hover:border-line-strong",
                )}
              >
                <span className="text-label text-fg-3">
                  {i.seat_number ? `${i.seat_number} ${i.seat_name}` : "Statewide"}
                </span>
                <span className="text-body-sm font-medium leading-snug text-fg">{i.title}</span>
                <span className="mt-1 flex flex-wrap gap-1">
                  <StatusPill status={i.checked === i.drafts ? "approved" : "draft"}>
                    {i.checked}/{i.drafts} checked
                  </StatusPill>
                  {i.waiting > 0 && <StatusPill status="behind">{i.waiting} need native review</StatusPill>}
                </span>
              </Link>
            ))}
          </nav>
          <MessageGrid
            key={selected.id}
            issue={{
              id: selected.id,
              title: selected.title,
              seat: selected.seat_number ? `${selected.seat_number} ${selected.seat_name}` : "Statewide",
            }}
            languages={languages}
            messages={data.messages}
            sources={data.sources}
            myLanguages={me?.languages ?? []}
            canEdit={!!user && can(user.role, "message.edit")}
            canCheck={!!user && can(user.role, "message.native_check")}
            canMakeFilm={!!user && can(user.role, "film.edit")}
          />
        </div>
      )}
    </div>
  );
}
