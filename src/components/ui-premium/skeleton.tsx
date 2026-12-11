import { cn } from "@/lib/utils";

/** A solid field that breathes while it loads (no gradient sweep). Give it the size of what it stands for. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block bg-surface-3 animate-shimmer",
        className,
      )}
    />
  );
}
