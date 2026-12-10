import { cn } from "@/lib/utils";

export type Status = "live" | "approved" | "review" | "behind" | "draft";

const LOOK: Record<Status, { dot: string; text: string; word: string }> = {
  live: { dot: "bg-red animate-live", text: "text-fg", word: "Live" },
  approved: { dot: "bg-gold", text: "text-gold-fg", word: "Approved" },
  review: { dot: "bg-blue", text: "text-blue-fg", word: "In review" },
  behind: { dot: "bg-amber", text: "text-amber-fg", word: "Behind" },
  draft: { dot: "bg-fg-3", text: "text-fg-2", word: "Draft" },
};

/**
 * 22px tall, radius 6, a dot and a word: colour is never the only signal.
 * Pass children to say something other than the default word.
 */
export function StatusPill({ status, children, className }: { status: Status; children?: React.ReactNode; className?: string }) {
  const l = LOOK[status];
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-input border border-line bg-surface-2 px-2 text-label",
        l.text,
        className,
      )}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", l.dot)} aria-hidden />
      {children ?? l.word}
    </span>
  );
}
