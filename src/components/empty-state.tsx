import Link from "next/link";
import { Button } from "@/components/ui-premium/button";

/**
 * The brand's empty state (BRAND_BRIEF.md 4.9): one lowercase line in the
 * title size, a muted caption, at most one button. No icon or illustration.
 */
export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-start gap-2 px-5 py-10">
      <p className="title-voice text-title font-extrabold text-display-fg">{title}</p>
      {hint && <p className="max-w-md text-caption text-fg-2">{hint}</p>}
      {action && (
        <Button asChild size="sm" className="mt-2">
          <Link href={action.href}>{action.label}</Link>
        </Button>
      )}
    </div>
  );
}
