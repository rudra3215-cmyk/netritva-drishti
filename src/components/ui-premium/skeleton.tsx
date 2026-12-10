import { cn } from "@/lib/utils";

/** A shimmer that moves left to right over 1.4s. Give it the size of what it stands for. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "block rounded-input bg-surface-3 bg-[length:200%_100%] animate-shimmer",
        "bg-[linear-gradient(90deg,var(--surface-3)_0%,var(--surface-2)_40%,var(--surface-3)_80%)]",
        className,
      )}
    />
  );
}
