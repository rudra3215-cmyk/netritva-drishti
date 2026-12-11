import type { LucideIcon, LucideProps } from "lucide-react";
import { cn } from "@/lib/utils";

/** Lucide only. 16px in tables and buttons, 20px in headers, stroke 1.75, text-2 unless active. */
export function Icon({
  as: As,
  size = 16,
  active = false,
  className,
  ...p
}: { as: LucideIcon; size?: 16 | 20; active?: boolean } & Omit<LucideProps, "size">) {
  return (
    <As
      size={size}
      strokeWidth={1.75}
      aria-hidden
      className={cn(active ? "text-fg" : "text-fg-2", "shrink-0", className)}
      {...p}
    />
  );
}
