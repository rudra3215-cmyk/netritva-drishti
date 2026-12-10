import type { LucideIcon } from "lucide-react";

export function EmptyState({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <Icon className="size-6 stroke-[1.75] text-fg-3" aria-hidden />
      <p className="text-body-sm font-medium text-fg">{title}</p>
      {hint && <p className="max-w-sm text-label font-normal text-fg-2">{hint}</p>}
    </div>
  );
}
