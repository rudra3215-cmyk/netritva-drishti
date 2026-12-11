import { ExternalLink, MessageSquare, Newspaper, UserCheck } from "lucide-react";
import type { SourceCard as S } from "@/lib/queries/seat";
import { cn } from "@/lib/utils";

const ICON = { news: Newspaper, public_post: MessageSquare, field_report: UserCheck } as Record<
  string,
  typeof Newspaper
>;

export function SourceCard({ s }: { s: S }) {
  const Icon = ICON[s.type] ?? Newspaper;
  const when = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(s.published_at);
  return (
    <li className="border border-line bg-surface-2 p-3 transition-colors duration-[var(--dur-1)] hover:border-line-strong">
      <div className="flex items-center gap-2 text-label text-fg-3">
        <Icon className="size-3.5 shrink-0" aria-hidden />
        <span className="min-w-0 truncate font-semibold text-fg-2">{s.outlet ?? s.type}</span>
        <span aria-hidden>·</span>
        <time className="shrink-0 whitespace-nowrap" dateTime={s.published_at.toISOString()}>
          {when}
        </time>
        {s.is_sample && (
          <span className="ml-auto shrink-0 text-[10px] uppercase tracking-wider text-gold-fg">sample</span>
        )}
      </div>
      <p
        lang={s.language}
        className={cn("mt-1 text-body-sm leading-snug text-fg", s.language === "hi" && "deva")}
      >
        {s.title}
      </p>
      {s.url && s.type !== "field_report" && (
        <a
          href={s.url}
          target="_blank"
          rel="noreferrer"
          className="mt-1.5 inline-flex items-center gap-1 text-label text-fg-2 underline-offset-2 hover:text-fg hover:underline"
        >
          Open source <ExternalLink className="size-3" aria-hidden />
        </a>
      )}
    </li>
  );
}
