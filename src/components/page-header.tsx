import { cn } from "@/lib/utils";

/** The page top used across the operations screens: eyebrow, title, a line or two, and actions on the right. */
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
    <header className={cn("flex flex-wrap items-end justify-between gap-4 animate-enter", className)}>
      <div className="flex min-w-0 max-w-3xl flex-col gap-2">
        <p className="text-label text-accent">{eyebrow}</p>
        <h1 className="font-display text-display-sm text-fg">{title}</h1>
        {children && <div className="text-body-sm text-fg-2">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** A stat card for server pages: label, big tabular value, optional small line under it. */
export function StatTile({ label, children, hint, tone }: { label: string; children: React.ReactNode; hint?: React.ReactNode; tone?: "amber" | "gold" }) {
  return (
    <div className="flex flex-col gap-2 rounded-card border border-line bg-surface-1 p-5 shadow-highlight">
      <div className="text-label text-fg-3">{label}</div>
      <div className={cn("tabular font-display text-display-sm", tone === "amber" ? "text-amber-fg" : tone === "gold" ? "text-gold-fg" : "text-fg")}>{children}</div>
      {hint && <div className="text-label text-fg-3">{hint}</div>}
    </div>
  );
}

export function StatRow({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <section aria-label={label} className="grid grid-cols-2 gap-3 animate-enter [animation-delay:40ms] lg:grid-cols-4">
      {children}
    </section>
  );
}
