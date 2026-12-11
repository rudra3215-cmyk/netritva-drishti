import { cn } from "@/lib/utils";

/**
 * The page top used across the screens: eyebrow, the title in lowercase with a
 * full stop (the RedRay voice, BRAND_BRIEF.md 3.3; done in CSS so the words
 * themselves are unchanged for screen readers), a line or two, and actions on the right.
 */
export function PageHeader({
  eyebrow,
  title,
  children,
  actions,
  className,
}: {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="flex min-w-0 max-w-3xl flex-col gap-2">
        <p className="text-eyebrow uppercase text-fg-2">{eyebrow}</p>
        <h1 className="title-voice text-[1.75rem] leading-[1.875rem] font-extrabold tracking-[-0.03em] text-display-fg sm:text-headline sm:leading-[2.25rem]">
          {title}
        </h1>
        {children && <div className="text-caption text-fg-2">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** One figure of a stat row: big tabular value, a short caption under it, an optional line under that. */
export function StatTile({
  label,
  children,
  hint,
  tone,
}: {
  label: string;
  children: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "amber" | "gold";
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div
        className={cn(
          "text-stat",
          tone === "amber" ? "text-amber-fg" : tone === "gold" ? "text-gold-fg" : "text-figure",
        )}
      >
        {children}
      </div>
      <div className="text-caption text-fg-2">{label}</div>
      {hint && <div className="text-caption text-fg-3">{hint}</div>}
    </div>
  );
}

/** The RedRay stat row: two to four big figures on one band between hairline rules, 48px apart. */
export function StatRow({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <section
      aria-label={label}
      className="grid grid-cols-2 gap-x-12 gap-y-6 border-y border-line py-6 lg:grid-cols-4"
    >
      {children}
    </section>
  );
}
