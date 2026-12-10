/** Small marker on anything built from sample data. Shown in demo mode only. */
export function SampleChip({ label = "Sample data" }: { label?: string }) {
  if (process.env.DEMO_MODE !== "true") return null;
  return (
    <span
      title="Invented for the demo. Not a real figure."
      className="inline-flex h-[18px] shrink-0 items-center whitespace-nowrap rounded-input border border-gold/40 px-1.5 text-[11px] font-semibold text-gold-fg"
    >
      {label}
    </span>
  );
}
