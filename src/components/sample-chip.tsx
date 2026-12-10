/** Small marker on anything built from sample data. Shown in demo mode only. */
export function SampleChip({ label = "Sample data" }: { label?: string }) {
  if (process.env.DEMO_MODE !== "true") return null;
  return (
    <span
      title="Invented for the demo. Not a real figure."
      className="inline-flex items-center rounded border border-gold/40 px-1 py-px text-[10px] font-semibold uppercase tracking-wider text-gold-fg"
    >
      {label}
    </span>
  );
}
