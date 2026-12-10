import Link from "next/link";
import { Languages } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  const [me] = user ? await db.select({ languages: users.languages }).from(users).where(eq(users.id, user.id)) : [];
  const languages = c.languages.map((code) => ({ code, name: c.language_names[code] ?? code }));

  return (
    <div className="flex flex-col gap-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Message lab · {c.state}</p>
        <h1 className="text-3xl font-extrabold tracking-tight">What we say, in every language</h1>
        <p className="max-w-2xl text-sm text-muted">
          For each top issue the AI drafts speech points, a WhatsApp text and a 30 second film script in every campaign language. A draft in a local
          language stays marked for native review until someone who reads that language checks it.
        </p>
      </section>

      {list.length === 0 || !selected || !data ? (
        <Card>
          <EmptyState icon={Languages} title="No message drafts yet" hint="Drafts appear after tonight's cycle runs." />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <nav aria-label="Issues" className="flex flex-col gap-1">
            {list.map((i) => (
              <Link
                key={i.id}
                href={`/messages?issue=${i.id}`}
                aria-current={i.id === selected.id ? "page" : undefined}
                className={`rounded-md border px-3 py-2 text-sm ${i.id === selected.id ? "border-brand bg-panel-2" : "border-line hover:bg-panel-2"}`}
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                  {i.seat_number ? `${i.seat_number} ${i.seat_name}` : "Statewide"}
                </span>
                <span className="block font-semibold leading-snug">{i.title}</span>
                <span className="mt-1 flex flex-wrap gap-1">
                  <Badge variant="outline">
                    {i.checked}/{i.drafts} checked
                  </Badge>
                  {i.waiting > 0 && <Badge variant="warn">{i.waiting} need native review</Badge>}
                </span>
              </Link>
            ))}
          </nav>
          <MessageGrid
            key={selected.id}
            issue={{ id: selected.id, title: selected.title, seat: selected.seat_number ? `${selected.seat_number} ${selected.seat_name}` : "Statewide" }}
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
