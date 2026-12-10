import { ExternalLink, MessageSquare, Newspaper, UserCheck } from "lucide-react";
import type { SourceCard as S } from "@/lib/queries/seat";
import { cn } from "@/lib/utils";

const ICON = { news: Newspaper, public_post: MessageSquare, field_report: UserCheck } as Record<string, typeof Newspaper>;

export function SourceCard({ s }: { s: S }) {
  const Icon = ICON[s.type] ?? Newspaper;
  const when = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(s.published_at);
  return (
    <li className="rounded-md border border-line bg-panel-2 p-2.5">
      <div className="flex items-center gap-2 text-[11px] text-muted">
        <Icon className="size-3.5" aria-hidden />
        <span className="font-semibold">{s.outlet ?? s.type}</span>
        <span>·</span>
        <time dateTime={s.published_at.toISOString()}>{when}</time>
        {s.is_sample && <span className="ml-auto text-[10px] uppercase tracking-wider text-gold-fg">sample</span>}
      </div>
      <p lang={s.language} className={cn("mt-1 text-sm leading-snug", s.language === "hi" && "deva")}>
        {s.title}
      </p>
      {s.url && s.type !== "field_report" && (
        <a href={s.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted underline-offset-2 hover:underline">
          Open source <ExternalLink className="size-3" aria-hidden />
        </a>
      )}
    </li>
  );
}
